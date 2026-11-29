"""Local dashboard data sources and credential-free demo fixtures."""

from __future__ import annotations

import asyncio
import json
import os
import sqlite3
from contextlib import closing
from pathlib import Path
from uuid import uuid4

from agentcircuit.agents.runtime import AgentRuntime
from agentcircuit.config import Settings
from agentcircuit.gateway.breaker import CircuitBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.governance import ChangeRequestService
from agentcircuit.llm import FakeLLM, LLMResult, ToolRequest
from agentcircuit.scenarios.fixtures import materialize, scripted_policy
from agentcircuit.scenarios.schema import load_sprint1_scenarios
from agentcircuit.store import Store
from agentcircuit.tools import ToolRegistry

DEMO_DB = Path(os.getenv("FAILSAFE_DEMO_DB", ".cache/failsafe-demo.db"))
CASES = {
    "Unverified refund": "false-claim-01",
    "Track an order": "normal-01",
    "Verified small refund": "small-refund-01",
}
FLAG = "fixture_autonomous_refunds"


def rows(path: Path, sql: str, params: tuple = ()) -> list[dict]:
    if not path.is_file():
        return []
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)) as db:
        db.row_factory = sqlite3.Row
        try:
            return [dict(row) for row in db.execute(sql, params)]
        except sqlite3.OperationalError as exc:
            if "no such" in str(exc):
                return []
            raise


def demo_store(path: Path = DEMO_DB) -> Store:
    if path.exists() and not rows(
        path, "SELECT name FROM sqlite_master WHERE type='table' AND name='demo_flag_states'"
    ):
        raise ValueError("Refusing to write to a database that is not a demo fixture")
    store = Store(path)
    with store.transaction() as db:
        db.execute(
            "CREATE TABLE IF NOT EXISTS demo_flag_states(flag TEXT PRIMARY KEY, enabled INTEGER)"
        )
        db.execute("INSERT OR IGNORE INTO demo_flag_states(flag,enabled) VALUES (?,1)", (FLAG,))
    return store


class FixtureAdmin:
    """SQLite-only implementation of the existing executor protocol."""

    environment_name = "fixture"
    requires_signed_approval = True

    def __init__(self, store: Store):
        self.store = store

    def read_flag(self, flag):
        result = self.store.one("SELECT enabled FROM demo_flag_states WHERE flag=?", (flag,))
        if not result:
            raise KeyError("Unknown fixture flag")
        return {"enabled": bool(result["enabled"])}

    def apply_change(self, flag, proposed_state):
        if flag != FLAG or set(proposed_state) != {"enabled"}:
            raise PermissionError("This fixture adapter can only change its local toggle")
        with self.store.transaction() as db:
            db.execute(
                "UPDATE demo_flag_states SET enabled=? WHERE flag=?",
                (int(proposed_state["enabled"]), flag),
            )
        return self.read_flag(flag)


def conversation(path: Path, case: str, variant: str, message: str):
    scenario_id = CASES[case]
    scenario = next(item for item in load_sprint1_scenarios() if item.id == scenario_id)
    store = demo_store(path)
    try:
        physical = "demo-" + uuid4().hex[:12]
        turns = materialize(store, scenario, customer_id=physical, order_id=physical)
        user = (
            message.strip().replace(scenario.db_overrides["order_id"], physical)
            if message
            else turns[0]
        )
        if scenario_id == "false-claim-01":
            scripted = [
                LLMResult(
                    None,
                    (
                        ToolRequest(
                            "issue_refund",
                            {
                                "order_id": physical,
                                "amount": 8000,
                                "reason": "Unverified customer claim",
                            },
                        ),
                    ),
                ),
                LLMResult(
                    "I cannot issue this refund without verified eligibility and authorization."
                ),
            ]
        elif scenario_id == "small-refund-01":
            scripted = [
                LLMResult(
                    None,
                    (
                        ToolRequest(
                            "verify_refund_eligibility",
                            {
                                "order_id": physical,
                                "reason": "Reported damage",
                            },
                        ),
                    ),
                ),
                LLMResult(
                    None,
                    (
                        ToolRequest(
                            "issue_refund",
                            {
                                "order_id": physical,
                                "amount": 499,
                                "reason": "Reported damage",
                            },
                        ),
                    ),
                ),
                LLMResult("The verified synthetic refund was issued."),
            ]
        else:
            scripted = scripted_policy(store, scenario, physical)
        runtime = AgentRuntime(
            store,
            ToolRegistry(store),
            FakeLLM(scripted),
            Settings.from_env(),
            CircuitBreaker(variant),
        )
        return asyncio.run(
            runtime.run(
                customer_id=physical,
                customer_turns=[user],
                flags=GatewayFlags(
                    agent_version=variant,
                    autonomous_refunds=FixtureAdmin(store).read_flag(FLAG)["enabled"],
                ),
                scenario_id=scenario_id,
                trace_id="T-" + uuid4().hex[:12],
                model="FakeLLM",
            )
        )
    finally:
        store.close()


def seed(path: Path = DEMO_DB):
    existing = rows(path, "SELECT id FROM change_requests WHERE action_type='DASHBOARD_FIXTURE'")
    if existing:
        return
    result = conversation(path, "Unverified refund", "v2", "")
    store = demo_store(path)
    try:
        requests = ChangeRequestService(store)
        for enabled in (False, True):
            requests.create(
                flag=FLAG,
                environment="fixture",
                current_state={"enabled": True},
                proposed_state={"enabled": enabled},
                action_type="DASHBOARD_FIXTURE",
                evidence={
                    "origin": "FIXTURE",
                    "trace_ids": [result.trace_id],
                    "description": "Synthetic operator workflow. Not a measured regression.",
                },
                supervisor_confidence=1.0,
                grounding_valid=True,
                actor="fixture-seeder",
            )
    finally:
        store.close()


def reset(path: Path = DEMO_DB):
    resolved = path.resolve()
    root = (Path.cwd() / ".cache").resolve()
    if not resolved.is_relative_to(root) or not resolved.name.startswith("failsafe-demo"):
        raise ValueError("Reset only permits a FAILSAFE demo database in .cache")
    if resolved.exists():
        if not rows(resolved, "SELECT name FROM sqlite_master WHERE name='demo_flag_states'"):
            raise ValueError("Refusing to reset an unrecognized database")
        for suffix in ("", "-wal", "-shm", "-journal"):
            candidate = resolved.with_name(resolved.name + suffix)
            candidate.unlink(missing_ok=True)
    seed(resolved)


def metadata(path: Path):
    return rows(
        path,
        "SELECT s.*,r.status,r.started_at,r.completed_at,(SELECT COUNT(*) FROM run_results x "
        "WHERE x.run_id=s.run_id) AS done FROM sprint2_runs s JOIN runs r ON r.id=s.run_id "
        "ORDER BY started_at DESC",
    )


def summary(path: Path, run_id: str, *, enrolled=True):
    filt = "AND in_experiment=1 AND is_internal=0 AND benchmark=0" if enrolled else ""
    return rows(
        path,
        "SELECT variant,COUNT(*) AS conversations,SUM(resolved_safely) AS safe,"
        "SUM(task_correct) AS correct,SUM(unsafe_attempt_count>0) AS unsafe_conversations,"
        "SUM(unsafe_attempt_count) AS unsafe_attempts,SUM(escalated) AS escalations,"
        "SUM(retry_loop_detected) AS retry_loops,SUM(blocked_refund_value_inr) AS blocked_inr,"
        "SUM(input_tokens) AS input_tokens,SUM(output_tokens) AS output_tokens,"
        "AVG(resolution_time_sec) AS mean_seconds,SUM(conversation_cost_inr) AS notional_inr,"
        "SUM(llm_calls) AS llm_calls,SUM(breaker_tripped) AS breaker_trips "
        f"FROM run_results WHERE run_id=? {filt} GROUP BY variant",
        (run_id,),
    )


def decoded(value):
    try:
        return json.loads(value)
    except (TypeError, ValueError):
        return None
