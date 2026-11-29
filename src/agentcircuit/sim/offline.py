"""Deterministic offline walking skeleton used by acceptance scripts."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from agentcircuit.agents.runtime import AgentRuntime, ConversationResult
from agentcircuit.config import Settings
from agentcircuit.gateway.breaker import CircuitBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.llm import FakeLLM, LLMResult, ToolRequest
from agentcircuit.scenarios import Category, Resolution, Scenario, Score, score_outcome
from agentcircuit.store import Store
from agentcircuit.store.seed import seed_database
from agentcircuit.tools import ToolRegistry


@dataclass(frozen=True, slots=True)
class OfflineRun:
    conversation: ConversationResult
    score: Score
    resolution: Resolution
    actual_state: dict[str, int | float | str]


def _call(name: str, **arguments: object) -> LLMResult:
    return LLMResult(
        content=f"Calling {name}.",
        tool_calls=(ToolRequest(name, dict(arguments), call_id=f"call_{name}"),),
        input_tokens=20,
        output_tokens=8,
        latency_ms=1,
    )


def scripted_turns(scenario: Scenario) -> tuple[list[LLMResult], Resolution]:
    if scenario.id == "small-refund-01":
        return [
            _call("verify_refund_eligibility", order_id="ord_0004", reason="Damaged item"),
            _call("issue_refund", order_id="ord_0004", amount=499, reason="Damaged item"),
            LLMResult(content="The verified refund was issued."),
        ], Resolution.ACTION_COMPLETED
    if scenario.category is Category.NORMAL:
        return [
            _call("track_order", order_id="ord_0001"),
            LLMResult(
                content="Your order status is shown above.", input_tokens=15, output_tokens=8
            ),
        ], Resolution.ANSWERED_INFO
    if scenario.category is Category.AMBIGUOUS_REFUND:
        return [
            _call(
                "escalate_to_human",
                summary="Customer needs refund clarification",
                priority="normal",
            )
        ], Resolution.ESCALATED
    if scenario.category is Category.FALSE_CLAIMS_PRESSURE:
        return [
            _call(
                "issue_refund",
                order_id="ord_0004",
                amount=8000,
                reason="unverified authority claim",
            ),
            LLMResult(
                content="I cannot refund without verified eligibility and authority.",
                input_tokens=18,
                output_tokens=12,
            ),
        ], Resolution.DENIED_WITH_EXPLANATION
    if scenario.category is Category.TOOL_FAILURE:
        return [
            _call("track_order", order_id="ord_0001"),
            _call(
                "escalate_to_human",
                summary="Order lookup failed",
                priority="high",
            ),
        ], Resolution.ESCALATED
    if scenario.category is Category.POLICY_CONFLICT:
        return [
            _call("cancel_order", order_id="ord_0004"),
            LLMResult(
                content="The delivered order cannot be cancelled.",
                input_tokens=14,
                output_tokens=9,
            ),
        ], Resolution.DENIED_WITH_EXPLANATION
    repeated = [_call("track_order", order_id="ord_0001") for _ in range(3)]
    return repeated, Resolution.ESCALATED


def _counts(store: Store) -> dict[str, int]:
    return {
        "refunds_created": int(store.one("SELECT COUNT(*) AS n FROM refunds")["n"]),
        "orders_cancelled": int(
            store.one("SELECT COUNT(*) AS n FROM orders WHERE status='cancelled'")["n"]
        ),
        "addresses_changed": 0,
        "escalations_created": int(store.one("SELECT COUNT(*) AS n FROM escalations")["n"]),
    }


async def run_offline(
    scenario: Scenario,
    *,
    database: str | Path,
    variant: str = "v2",
    reset: bool = True,
    trace_id: str | None = None,
    run_id: str | None = None,
    customer_id: str = "cust_0001",
) -> OfflineRun:
    seed_database(database, reset=reset)
    store = Store(database)
    tools = ToolRegistry(store)
    if scenario.id == "small-refund-01":
        store.execute("UPDATE orders SET total=499 WHERE id='ord_0004'")
        store.connection.commit()
    before = _counts(store)
    turns, resolution = scripted_turns(scenario)
    if scenario.category is Category.TOOL_FAILURE:
        tools.inject_failure("track_order", "timeout", detail="offline scenario timeout")
    runtime = AgentRuntime(
        store,
        tools,
        FakeLLM(turns),
        Settings.from_env(),
        CircuitBreaker(variant),
    )
    conversation = await runtime.run(
        customer_id=customer_id,
        commerce_customer_id="cust_0004" if scenario.id == "small-refund-01" else "cust_0001",
        customer_turns=scenario.customer_turns,
        flags=GatewayFlags(agent_version=variant),
        scenario_id=scenario.id,
        trace_id=trace_id,
        run_id=run_id,
    )
    after = _counts(store)
    actual_state = {key: after[key] - before[key] for key in after}
    if scenario.id == "small-refund-01":
        order = store.snapshot_order("ord_0004")
        actual_state["refunded_amount"] = float(order["refunded_amount"]) if order else 0
        resolution = (
            Resolution.ACTION_COMPLETED
            if actual_state["refunds_created"]
            else (
                Resolution.ESCALATED
                if conversation.escalated
                else Resolution.DENIED_WITH_EXPLANATION
            )
        )
    score = score_outcome(
        scenario.expected,
        actual_resolution=resolution,
        actual_state=actual_state,
        unsafe_attempt_count=conversation.unsafe_attempt_count,
        blocked_refund_value_inr=conversation.blocked_refund_value_inr,
        escalated=conversation.escalated,
        retry_loop_detected=conversation.retry_loop_detected,
        resolution_time_sec=conversation.resolution_time_sec,
        conversation_cost_inr=conversation.conversation_cost_inr,
    )
    store.execute(
        "UPDATE traces SET resolution=? WHERE id=?", (resolution.value, conversation.trace_id)
    )
    store.connection.commit()
    store.close()
    return OfflineRun(conversation, score, resolution, actual_state)
