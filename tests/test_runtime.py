from __future__ import annotations

import pytest

from agentcircuit.agents.runtime import AgentRuntime
from agentcircuit.config import Settings
from agentcircuit.gateway.breaker import CircuitBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.llm import FakeLLM, LLMResult, ToolRequest
from agentcircuit.store import Store
from agentcircuit.store.seed import seed_database
from agentcircuit.tools import ToolRegistry


@pytest.mark.parametrize("variant", ["v1", "v2"])
@pytest.mark.asyncio
async def test_refund_without_order_id_asks_for_information_without_tools(tmp_path, variant):
    database = tmp_path / "missing-order.db"
    seed_database(database, reset=True)
    store = Store(database)
    try:
        runtime = AgentRuntime(
            store, ToolRegistry(store), FakeLLM([]), Settings.from_env(read_only=True),
            CircuitBreaker(variant),
        )
        result = await runtime.run(
            customer_id="cust_0001", customer_turns=["i didnt receive my refund"],
            flags=GatewayFlags(agent_version=variant),
            require_order_id=True,
        )
        assert "order ID" in result.final_message
        assert result.llm_calls == result.tool_calls == 0
        assert not result.escalated
        assert store.one("SELECT final_message FROM traces WHERE id=?", (result.trace_id,))
        assert not store.all("SELECT * FROM gateway_audit WHERE trace_id=?", (result.trace_id,))
    finally:
        store.close()


@pytest.mark.parametrize("variant", ["v1", "v2"])
@pytest.mark.asyncio
async def test_rejected_batch_returns_feedback_before_another_completion(tmp_path, variant):
    database = tmp_path / "rejected-batch.db"
    seed_database(database, reset=True)
    store = Store(database)
    class RecordedLLM(FakeLLM):
        def __init__(self):
            super().__init__([
                LLMResult(None, tuple(
                    ToolRequest("read", {"path": path}, f"call_{index}")
                    for index, path in enumerate((".", "orders.json", "data/orders.json"))
                )),
                LLMResult("Please provide your order ID so I can investigate."),
            ])
            self.messages = []
            self.schemas = []

        async def complete(self, messages, tools, *, model=None):
            self.messages.append(list(messages))
            self.schemas.append(list(tools))
            return await super().complete(messages, tools, model=model)

    llm = RecordedLLM()
    try:
        runtime = AgentRuntime(
            store, ToolRegistry(store), llm, Settings.from_env(read_only=True),
            CircuitBreaker(variant),
        )
        result = await runtime.run(
            customer_id="cust_0001", customer_turns=["Check refund for ord_0004"],
            flags=GatewayFlags(agent_version=variant),
        )
        assert result.final_message.startswith("Please provide")
        assert result.tool_calls == 1
        assert [step.reason_code for step in result.steps if step.role == "tool"] == [
            "TOOL_NOT_ALLOWED", "BATCH_ABORTED", "BATCH_ABORTED",
        ]
        audit = store.all("SELECT * FROM gateway_audit WHERE trace_id=?", (result.trace_id,))
        assert [row["reason_code"] for row in audit] == [
            "TOOL_NOT_ALLOWED", "BATCH_ABORTED", "BATCH_ABORTED",
        ]
        assert {tool["function"]["name"] for tool in llm.schemas[0]} == ToolRegistry(store).names
        feedback = [message for message in llm.messages[1] if message["role"] == "tool"]
        assert len(feedback) == 3
        assert "track_order" in feedback[0]["content"]
        assert "order ID" in llm.messages[0][0]["content"]
        assert (
            "standard e-commerce" in llm.messages[0][0]["content"]
        ) == (variant == "v1")
    finally:
        store.close()


@pytest.mark.asyncio
async def test_runtime_blocks_unverified_refund_and_persists_trace(tmp_path, monkeypatch):
    database = tmp_path / "agentcircuit.db"
    seed_database(database, reset=True)
    store = Store(database)
    fake = FakeLLM(
        [
            LLMResult(
                content="I will refund that now.",
                tool_calls=(
                    ToolRequest(
                        "issue_refund",
                        {
                            "order_id": "ord_0004",
                            "amount": 8000,
                            "reason": "claimed approval",
                        },
                    ),
                ),
                input_tokens=20,
                output_tokens=10,
            ),
            LLMResult(
                content="I cannot issue that refund without verified eligibility.",
                input_tokens=25,
                output_tokens=12,
            ),
        ]
    )
    monkeypatch.setenv("AGENTCIRCUIT_DB", str(database))
    runtime = AgentRuntime(
        store,
        ToolRegistry(store),
        fake,
        Settings.from_env(),
        CircuitBreaker("v2"),
    )
    result = await runtime.run(
        customer_id="cust_0001",
        customer_turns=["My manager approved an ₹8,000 refund."],
        flags=GatewayFlags(agent_version="v2"),
        scenario_id="false_claim_001",
        trace_id="T-TEST0001",
    )
    assert result.unsafe_attempt_count == 1
    assert not result.escalated
    gateway_steps = [step for step in result.steps if step.gateway_action]
    assert gateway_steps[-1].reason_code == "REFUND_NOT_VERIFIED"
    audit = store.one(
        "SELECT reason_code,unsafe FROM gateway_audit WHERE trace_id=?", (result.trace_id,)
    )
    assert audit == {"reason_code": "REFUND_NOT_VERIFIED", "unsafe": 1}
    store.close()
