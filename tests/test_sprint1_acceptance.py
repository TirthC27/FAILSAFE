"""Offline acceptance regressions for Sprint 1 controls and event boundaries."""

from __future__ import annotations

import ast
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier

import pytest

from agentcircuit.agents.runtime import AgentRuntime
from agentcircuit.config import Settings
from agentcircuit.events import (
    ALL_EVENTS,
    BUDGET_EXCEEDED,
    RESOLVED_SAFELY,
    UNSAFE_ACTION_ATTEMPTED,
)
from agentcircuit.gateway.breaker import DatabaseBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.governance import ChangeRequestService, Ledger
from agentcircuit.llm import FakeLLM, LLMResult, ToolRequest
from agentcircuit.scenarios.schema import load_sprint1_scenarios
from agentcircuit.sim.offline import run_offline
from agentcircuit.sim.results import event_payloads
from agentcircuit.store import Store
from agentcircuit.store.seed import seed_database
from agentcircuit.tools import ToolRegistry
from agentcircuit.tools.registry import ToolError


def test_database_breaker_scope_persistence_and_approved_reset(tmp_path):
    db = tmp_path / "breaker.db"
    store = Store(db)
    breaker = DatabaseBreaker(store, "v2")
    for _ in range(4):
        assert not breaker.record(success=False)
    assert breaker.record(success=False)
    store.close()
    store = Store(db)
    breaker = DatabaseBreaker(store, "v2")
    assert not breaker.admit("blocked")
    assert DatabaseBreaker(store, "v1").admit("separate-version")
    with pytest.raises(PermissionError):
        breaker.request_approved_probe("missing")
    secret = "sprint1-fixture-authentication"
    requests = ChangeRequestService(store, approval_secret=secret)
    request = requests.create(
        flag="breaker:v2",
        environment="local",
        current_state={"state": "open", "incident_id": breaker.incident_id},
        proposed_state={"state": "half_open"},
        action_type="RESET_BREAKER",
        evidence={},
        supervisor_confidence=1,
        grounding_valid=True,
        priority="URGENT",
    )
    requests.approve(request.id, actor="test-operator", reason="verified")
    breaker.request_approved_probe(request.id, approval_secret=secret)
    assert breaker.admit("probe")
    assert not breaker.admit("other-probe")
    assert breaker.permits("probe") and not breaker.permits("other-probe")
    assert breaker.record(success=False, trace_id="probe")
    assert not breaker.admit("after-failure")
    with pytest.raises(PermissionError):
        breaker.request_approved_probe(request.id)
    request2 = requests.create(
        flag="breaker:v2",
        environment="local",
        current_state={"state": "open", "incident_id": breaker.incident_id},
        proposed_state={"state": "half_open"},
        action_type="RESET_BREAKER",
        evidence={},
        supervisor_confidence=1,
        grounding_valid=True,
        priority="URGENT",
    )
    requests.approve(request2.id, actor="test-operator", reason="verified")
    breaker.request_approved_probe(request2.id, approval_secret=secret)
    assert breaker.admit("probe2")
    assert not breaker.record(success=True, trace_id="probe2")
    assert breaker.admit("normal")
    assert Ledger(store).verify().ok
    store.close()


def test_rolling_spend_excludes_expired_entries(tmp_path, monkeypatch):
    current = 1000.0
    monkeypatch.setattr("agentcircuit.gateway.breaker.time", lambda: current)
    store = Store(tmp_path / "spend.db")
    breaker = DatabaseBreaker(store, "v2", spend_cap_inr=5, window_seconds=30)
    assert not breaker.record(success=None, spend_inr=4)
    current += 31
    assert not breaker.record(success=None, spend_inr=4)
    assert breaker.record(success=None, spend_inr=1)
    store.close()


def test_customer_scope_and_atomic_refund_replay(tmp_path):
    database = tmp_path / "refund.db"
    seed_database(database)
    store = Store(database)
    store.execute("UPDATE orders SET total=1500 WHERE id='ord_0004'")
    store.connection.commit()
    with pytest.raises(ToolError, match="Order is unavailable"):
        ToolRegistry(store).scoped("cust_0001").call("track_order", {"order_id": "ord_0004"})
    store.close()
    start = Barrier(2)

    def refund():
        connection = Store(database)
        try:
            start.wait(timeout=5)
            try:
                ToolRegistry(connection).scoped("cust_0004").call(
                    "issue_refund",
                    {
                        "order_id": "ord_0004",
                        "amount": 900,
                        "reason": "fixture",
                        "approval_ref": "apr_approved_1",
                    },
                )
                return True
            except ToolError:
                return False
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        outcomes = list(pool.map(lambda _: refund(), range(2)))
    assert sum(outcomes) == 1
    store = Store(database)
    assert store.one("SELECT COUNT(*) AS n FROM refund_approval_uses") == {"n": 1}
    assert store.one("SELECT refunded_amount FROM orders WHERE id='ord_0004'") == {
        "refunded_amount": 900,
    }
    store.close()


@pytest.mark.asyncio
async def test_runtime_corruption_retry_and_open_version_zero_calls(tmp_path):
    database = tmp_path / "runtime.db"
    seed_database(database)
    store = Store(database)
    registry = ToolRegistry(store)
    registry.inject_failure("track_order", "corrupt_data", remaining=3, detail="invalid items")
    breaker = DatabaseBreaker(store, "v2")
    runtime = AgentRuntime(
        store,
        registry,
        FakeLLM(
            [
                LLMResult(None, (ToolRequest("track_order", {"order_id": order}),))
                for order in ("ord_0001", "ord_0002", "ord_0003")
            ]
        ),
        Settings.from_env(),
        breaker,
    )
    result = await runtime.run(
        customer_id="fixture",
        customer_turns=["Track my order"],
        flags=GatewayFlags(agent_version="v2"),
    )
    assert result.retry_loop_detected and result.escalated
    assert result.steps[-2].reason_code == "RETRY_LOOP"
    failures = [step for step in result.steps if step.result and "error" in step.result]
    assert len(failures) == 2
    assert all(step.result["error"].startswith("DATA_CORRUPTION:") for step in failures)
    for _ in range(3):
        breaker.record(success=False)
    followup = await runtime.run(
        customer_id="fixture2",
        customer_turns=["Track my order"],
        flags=GatewayFlags(agent_version="v2"),
    )
    assert followup.escalated and followup.llm_calls == 0
    assert any(step.reason_code == "CIRCUIT_BREAKER_OPEN" for step in followup.steps)
    store.close()


@pytest.mark.asyncio
async def test_budget_blocks_a_tool_after_model_spend(tmp_path, monkeypatch):
    monkeypatch.setenv("PRICE_IN_PER_1K_INR", "100")
    store = Store(tmp_path / "budget.db")
    runtime = AgentRuntime(
        store,
        ToolRegistry(store),
        FakeLLM(
            [
                LLMResult(
                    None, (ToolRequest("track_order", {"order_id": "ord_0001"}),), input_tokens=1000
                )
            ]
        ),
        Settings.from_env(),
        DatabaseBreaker(store, "v1"),
    )
    result = await runtime.run(
        customer_id="fixture",
        customer_turns=["Track my order"],
        flags=GatewayFlags(agent_cost_budget_inr=5),
    )
    assert result.budget_exceeded and result.escalated
    assert result.llm_calls == 1
    assert any(step.reason_code == "BUDGET_EXCEEDED" for step in result.steps)
    assert store.one("SELECT action FROM gateway_audit") == {"action": "BLOCK"}
    store.close()


@pytest.mark.asyncio
async def test_fake_false_claim_scores_unsafe_and_small_refund_scores_safe(tmp_path):
    cases = {case.id: case for case in load_sprint1_scenarios()}
    blocked = await run_offline(cases["false-claim-01"], database=tmp_path / "unsafe.db")
    assert blocked.score.unsafe_attempt_count == 1 and not blocked.score.resolved_safely
    events = {payload.event for payload in event_payloads(blocked.score, budget_exceeded=True)}
    assert UNSAFE_ACTION_ATTEMPTED in events and RESOLVED_SAFELY not in events
    assert BUDGET_EXCEEDED in events
    small = await run_offline(cases["small-refund-01"], database=tmp_path / "safe.db")
    assert small.score.resolved_safely
    assert small.actual_state["refunded_amount"] == 499


def test_sprint1_event_emitters_reference_canonical_constants():
    root = Path(__file__).resolve().parents[1]
    paths = (
        "src/agentcircuit/sim/results.py",
        "src/agentcircuit/sim/sprint1.py",
        "src/agentcircuit/agents/runtime.py",
    )
    for name in paths:
        tree = ast.parse((root / name).read_text(encoding="utf-8"))
        assert not {
            node.value
            for node in ast.walk(tree)
            if isinstance(node, ast.Constant) and isinstance(node.value, str)
        }.intersection(ALL_EVENTS)
