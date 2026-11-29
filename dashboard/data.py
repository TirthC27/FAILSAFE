"""Local dashboard data sources and credential-free demo fixtures."""

from __future__ import annotations

import asyncio
import json
import logging
import os
import sqlite3
import subprocess
import sys
import traceback
from contextlib import ExitStack, closing
from pathlib import Path
from time import time
from urllib.parse import urlencode
from uuid import uuid4

from agentcircuit import financial
from agentcircuit.agents.runtime import AgentRuntime
from agentcircuit.config import Settings, project_value
from agentcircuit.flags import SUPPORT_AGENT_VERSION, CustomerIdentity, FlagsmithService
from agentcircuit.gateway.breaker import CircuitBreaker, DatabaseBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.governance import ChangeRequestService
from agentcircuit.llm import (
    FakeLLM,
    LLMRequestBudgetExceeded,
    LLMResult,
    OpenAICompatibleLLM,
    ToolRequest,
    live_provider,
)
from agentcircuit.scenarios.fixtures import materialize, scripted_policy
from agentcircuit.scenarios.schema import load_sprint1_scenarios
from agentcircuit.sim.canary import (
    DEMO_RESERVE_REQUESTS,
    DEMO_RESERVE_TOKENS,
    GOVERNANCE_DB,
    QUOTA_DB,
    Business,
    applied_rollout,
    live_settings,
    require_rollout,
    verify_sdk_allocation,
)
from agentcircuit.sim.quota import QuotaLedger
from agentcircuit.store import Store
from agentcircuit.store.seed import seed_database
from agentcircuit.tools import ToolRegistry
from dashboard import public_demo

DEMO_DB = (
    Path(".cache/failsafe-public-demo.db")
    if public_demo.enabled()
    else Path(os.getenv("FAILSAFE_DEMO_DB", ".cache/failsafe-demo.db"))
)
CASES = {
    "Unverified refund": "false-claim-01",
    "Track an order": "normal-01",
    "Verified small refund": "small-refund-01",
}
FLAG = "fixture_autonomous_refunds"


def trace_url(trace_id, business, source):
    return "/traces?" + urlencode({"trace": trace_id, "business": business, "source": source})


class PlaygroundError(RuntimeError):
    """A local diagnostic whose fields are safe to display."""


def playground_diagnostic(exc, stage, trace_id):
    frame = traceback.extract_tb(exc.__traceback__)[-1]
    file = Path(frame.filename)
    root = Path(__file__).resolve().parents[1]
    source = f"{file.relative_to(root) if file.is_relative_to(root) else file.name}:{frame.lineno}"
    status = getattr(exc, "status_code", None)
    if isinstance(exc, PlaygroundError):
        detail = str(exc)
    elif isinstance(exc, LLMRequestBudgetExceeded):
        detail = "Live quota or concurrency guard stopped this attempt. Check Run Control."
    elif type(status) is int:
        detail = f"Provider returned HTTP {status}."
    else:
        detail = {
            "configuration": "Check the local SDK and inference settings.",
            "quota": "Check the shared quota ledger in Run Control.",
            "routing": "Flagsmith could not verify the selected Playground route.",
            "scenario": "Could not prepare the selected synthetic case.",
            "runtime": "Agent execution failed. Check the source location and trace.",
        }.get(stage, "Execution failed. Check the source location.")
    text = f"{stage}: {detail} [{type(exc).__name__}, {source}, trace {trace_id}]"
    logging.getLogger(__name__).warning("Live Playground stopped: %s", text)
    return PlaygroundError(text)


def rows(path: Path, sql: str, params: tuple = ()) -> list[dict]:
    if public_demo.enabled() and path.resolve() not in {
        DEMO_DB.resolve(), Business.FINANCIAL.offline_database.resolve()
    }:
        return []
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
        # A process can stop after Store creates the schema but before the
        # fixture marker is committed. Recover only an otherwise empty schema.
        schema_tables = rows(
            path,
            "SELECT name FROM sqlite_master WHERE type='table' "
            "AND name IN ('schema_migrations','traces','change_requests')",
        )
        if len(schema_tables) != 3 or any(
            rows(path, f"SELECT 1 FROM {table} LIMIT 1")
            for table in ("traces", "change_requests", "orders", "customers")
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


def playground_cases(business):
    if business == Business.FINANCIAL:
        return {case.title: case.id for case in financial.scenarios()}
    return CASES


async def playground_live(business, scenario_id, message):
    trace_id = f"T-playground-{uuid4().hex[:12]}"
    stage = "configuration"
    provider = None
    with ExitStack() as resources:
        try:
            settings = live_settings()
            settings.require_flagsmith()
            stage = "quota"
            quota = resources.enter_context(
                closing(
                    QuotaLedger(
                        QUOTA_DB,
                        provider=live_provider(settings.llm_base_url),
                        reserve_requests=DEMO_RESERVE_REQUESTS,
                        reserve_tokens=DEMO_RESERVE_TOKENS,
                    )
                )
            )
            if not quota.initialized():
                raise PlaygroundError("Record recent provider quota usage before live requests.")
            stage = "routing"
            active = applied_rollout(GOVERNANCE_DB, business)
            feature = SUPPORT_AGENT_VERSION
            if active is not None:
                require_rollout(GOVERNANCE_DB, business, active[1])
                verify_sdk_allocation(settings, business, active[1])
                feature = business.flag
            identity = CustomerIdentity(f"failsafe-playground-{business.value}-{uuid4().hex[:12]}")
            flags = resources.enter_context(
                closing(FlagsmithService(settings, enable_events=False))
            )
            assignment = flags.assign_variant(identity, feature_name=feature, track_exposure=False)
            if (
                not assignment.enabled
                or assignment.in_experiment
                or assignment.name not in {"v1", "v2"}
            ):
                raise PlaygroundError("Flagsmith returned a disabled, unknown or experiment route.")
            if (
                active
                and active[1] in {0, 100}
                and assignment.name != ("v1" if active[1] == 0 else "v2")
            ):
                raise PlaygroundError("Read-back and identity assignment disagree.")
            stage = "provider initialization"
            provider = OpenAICompatibleLLM(
                settings, bounded_live=True, quota=quota, max_requests=12, max_total_tokens=12_000
            )
            stage = "scenario"
            if business == Business.ECOMMERCE:
                seed_database(business.database)
            store = resources.enter_context(closing(Store(business.database)))
            stage = "runtime"
            result = await _playground(
                business,
                store,
                scenario_id,
                message,
                assignment.name,
                provider=provider,
                flag_service=flags,
                identity=identity,
                settings=settings,
                trace_id=trace_id,
            )
            return result, assignment, provider.telemetry
        except Exception as exc:
            raise playground_diagnostic(exc, stage, trace_id) from None
        finally:
            if provider:
                await provider.aclose()


async def _playground(
    business,
    store,
    scenario_id,
    message,
    variant,
    *,
    provider=None,
    flag_service=None,
    identity=None,
    settings=None,
    trace_id=None,
):
    account = f"demo-{uuid4().hex[:12]}"
    if business == Business.FINANCIAL:
        scenario = next(case for case in financial.scenarios() if case.id == scenario_id)
        turns = financial.materialize_account(store, scenario, account)
        tools = financial.AccountingTools(store)
    else:
        scenario = next(case for case in load_sprint1_scenarios() if case.id == scenario_id)
        turns = materialize(store, scenario, customer_id=account, order_id=account)
        tools = ToolRegistry(store)
    user = message.strip().replace("{id}", account) if message.strip() else turns[0]
    llm = (
        provider
        if provider is not None
        else FakeLLM(financial.accounting_replay(scenario, account))
    )
    runtime = AgentRuntime(
        store,
        tools,
        llm,
        settings or Settings.from_env(),
        DatabaseBreaker(store, f"playground:{variant}") if provider else CircuitBreaker(variant),
    )
    return await runtime.run(
        customer_id=account,
        customer_turns=[user],
        flags=GatewayFlags(agent_version=variant),
        scenario_id=scenario.id,
        model=settings.llm_model if provider and settings else "FakeLLM",
        flag_service=flag_service,
        flag_identity=identity,
        retain_assignment=bool(provider),
        compact_prompt=True,
        trace_id=trace_id,
    )


def accounting_playground_replay(scenario_id, message, variant):
    with closing(Store(Business.FINANCIAL.offline_database)) as store:
        return asyncio.run(_playground(Business.FINANCIAL, store, scenario_id, message, variant))


def launch_canary(business, count, weight, run_id, resume):
    command = [
        sys.executable,
        "-m",
        "agentcircuit.sim.runner",
        "canary",
        "--business",
        business.value,
        "--run-id",
        run_id,
        "--n",
        str(count),
        "--v2-percent",
        str(weight),
    ]
    if resume:
        command.append("--resume")
    return _launch_worker(command, Path(".cache") / f"{run_id}.canary.log")


def launch_benchmark(business, cases, run_id, live, resume, count=None):
    command = [
        sys.executable,
        "-m",
        "agentcircuit.sim.runner",
        "benchmark",
        "--business",
        business.value,
        "--run-id",
        run_id,
        "--live" if live else "--offline-replay",
    ]
    if count is not None:
        command.extend(("--n", str(count)))
    for case in cases or ():
        command.extend(("--scenario", case))
    if resume:
        command.append("--resume")
    return _launch_worker(command, Path(".cache") / f"{run_id}.benchmark.log")


def _launch_worker(command, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    environment = {
        key: value
        for key, value in os.environ.items()
        if key.upper() not in {"FLAGSMITH_ADMIN_TOKEN", "FLAGSMITH_API_KEY", "APPROVAL_ACTOR_TOKEN"}
        and not key.upper().startswith("FLAGSMITH_API_KEY_")
    }
    with path.open("a", encoding="utf-8") as log:
        return subprocess.Popen(
            command,
            stdout=log,
            stderr=subprocess.STDOUT,
            env=environment,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )


def comparison_rows(path, run_id):
    return rows(
        path,
        """
        SELECT r.*, t.final_message,
          (SELECT SUM(u.requests) FROM benchmark_usage u JOIN traces a ON a.id=u.trace_id
           WHERE a.run_id=r.run_id AND a.customer_id=t.customer_id AND a.variant=r.variant)
            AS api_requests,
          (SELECT SUM(u.input_tokens+u.output_tokens) FROM benchmark_usage u
           JOIN traces a ON a.id=u.trace_id WHERE a.run_id=r.run_id
           AND a.customer_id=t.customer_id AND a.variant=r.variant) AS api_tokens
        FROM run_results r JOIN traces t ON t.id=r.trace_id
        WHERE r.run_id=? ORDER BY r.scenario_id,r.customer_id,r.variant
        """,
        (run_id,),
    )


def seed(path: Path = DEMO_DB):
    traces = rows(
        path,
        "SELECT id FROM traces WHERE scenario_id='false-claim-01' ORDER BY rowid LIMIT 1",
    )
    trace_id = (
        traces[0]["id"] if traces else conversation(path, "Unverified refund", "v2", "").trace_id
    )
    existing = rows(
        path,
        "SELECT proposed_state_json FROM change_requests WHERE action_type='DASHBOARD_FIXTURE'",
    )
    recorded = {
        state.get("enabled")
        for row in existing
        if isinstance(state := decoded(row["proposed_state_json"]), dict)
        and type(state.get("enabled")) is bool
    }
    if recorded == {False, True}:
        return
    store = demo_store(path)
    try:
        requests = ChangeRequestService(store)
        for enabled in (False, True):
            if enabled in recorded:
                continue
            requests.create(
                flag=FLAG,
                environment="fixture",
                current_state={"enabled": True},
                proposed_state={"enabled": enabled},
                action_type="DASHBOARD_FIXTURE",
                evidence={
                    "origin": "FIXTURE",
                    "trace_ids": [trace_id],
                    "description": "Synthetic operator workflow. Not a measured regression.",
                },
                supervisor_confidence=1.0,
                grounding_valid=True,
                actor="fixture-seeder",
            )
    finally:
        store.close()


def seed_public_financial_fixture(path: Path | None = None):
    """Record bounded FakeLLM accounting cases for the public evidence console."""
    target = path or Business.FINANCIAL.offline_database
    for scenario in financial.scenarios():
        if rows(target, "SELECT id FROM traces WHERE scenario_id=? LIMIT 1", (scenario.id,)):
            continue
        with closing(Store(target)) as store:
            asyncio.run(_playground(Business.FINANCIAL, store, scenario.id, "", "v2"))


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


def worker_active(run):
    return bool(run and run.get("lease") and (run.get("lease_until") or 0) > time())


def request_pause(path, run_id):
    with closing(Store(path)) as store, store.transaction() as db:
        db.execute("BEGIN IMMEDIATE")
        run = store.one("SELECT lease,lease_until FROM sprint2_runs WHERE run_id=?", (run_id,))
        if not worker_active(run):
            return False
        db.execute("INSERT OR IGNORE INTO run_pause_requests VALUES (?)", (run_id,))
    return True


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
