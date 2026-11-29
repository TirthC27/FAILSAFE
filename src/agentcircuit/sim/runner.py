"""Resumable Sprint 2 simulated traffic and paired benchmark runner."""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
from collections import Counter
from dataclasses import asdict, replace
from pathlib import Path
from time import perf_counter, time
from typing import Any
from uuid import uuid4

from flagsmith.analytics import FLAG_EXPOSURE_EVENT

from agentcircuit.agents.runtime import AgentRuntime, ConversationResult, TraceStep
from agentcircuit.flags import SUPPORT_AGENT_VERSION, CustomerIdentity, FlagsmithService
from agentcircuit.gateway.breaker import DatabaseBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.llm import (
    GROQ_BASE_URL,
    GROQ_MODEL,
    FakeLLM,
    LLMRequestBudgetExceeded,
    OpenAICompatibleLLM,
)
from agentcircuit.scenarios import Scenario, load_scenarios, score_outcome
from agentcircuit.scenarios.fixtures import clear_faults, materialize, scripted_policy
from agentcircuit.scenarios.observation import observe
from agentcircuit.sim.benchmark import paired_benchmark_plan
from agentcircuit.sim.quota import QuotaLedger, feasible_conversations
from agentcircuit.sim.results import complete_run, event_payloads, persist_result
from agentcircuit.sim.sprint1 import FLAGS_URL, _receipts
from agentcircuit.sim.traffic import generate_traffic
from agentcircuit.store import Store
from agentcircuit.store.seed import seed_database
from agentcircuit.tools import ToolRegistry
from failsafe.config import Settings

FINAL_ID = 1640
REHEARSAL_FLAG = "failsafe_sprint2_rehearsal"
ROOT = Path(__file__).resolve().parents[3]


def _manifest(*, before_coupon_fix: bool = False) -> str:
    files = [
        ROOT / "scenarios.yaml",
        *sorted((ROOT / "src/agentcircuit/agents/prompts").glob("*.md")),
    ]
    files.extend(
        ROOT / "src/agentcircuit" / name
        for name in (
            "agents/runtime.py",
            "events.py",
            "gateway/policy.py",
            "llm.py",
            "scenarios/fixtures.py",
            "scenarios/observation.py",
            "tools/registry.py",
        )
    )
    digest = hashlib.sha256()
    for file in files:
        digest.update(file.name.encode())
        data = file.read_bytes()
        if before_coupon_fix and file.name == "fixtures.py":
            fix = b'                " ON CONFLICT(code) DO NOTHING"'
            newline = b"\r\n" if fix + b"\r\n" in data else b"\n"
            if data.count(fix + newline) != 1:
                raise ValueError("Cannot validate the prior fixture digest")
            data = data.replace(fix + newline, b"", 1)
        digest.update(data)
    return digest.hexdigest()


def _plan(args: argparse.Namespace, cases: list[Scenario], run_id: str) -> list[dict[str, Any]]:
    if args.mode == "benchmark":
        plan = paired_benchmark_plan(cases, run_id=run_id)
        return [
            {**asdict(case), "customer_id": f"pair-{case.scenario_id}-{case.repeat}"}
            for case in plan
        ]
    count = args.n if args.n else (40 if args.mode in {"rehearsal", "post_mitigation"} else 240)
    if args.mode == "post_mitigation" and not 40 <= count <= 60:
        raise ValueError("Post-mitigation plan requires 40 to 60 fresh V2 scenarios")
    if (
        args.live
        and args.mode != "post_mitigation"
        and count != (40 if args.mode == "rehearsal" else 240)
    ):
        raise ValueError("Live rehearsal and experiment require 40 and 240 planned customers")
    traffic = generate_traffic(
        cases,
        count=count,
        seed=args.seed,
        run_id=run_id,
        allow_subset=args.mode in {"rehearsal", "post_mitigation"} or not args.live,
    )
    return [asdict(case) for case in traffic]


def _open_run(store: Store, args: argparse.Namespace, cases: list[Scenario]) -> dict[str, Any]:
    provider = "groq" if args.live else "fake"
    model = GROQ_MODEL if args.live else "FakeLLM"
    manifest = _manifest()
    run_id = args.run_id or f"s2_{uuid4().hex[:12]}"
    if not run_id.isascii() or not run_id.replace("_", "").isalnum() or len(run_id) > 30:
        raise ValueError("Use a short alphanumeric run ID, with optional underscores")
    if args.resume:
        row = store.one("SELECT * FROM sprint2_runs WHERE run_id=?", (run_id,))
        keys = ("mode", "provider", "model", "experiment_id")
        if not row or tuple(row[k] for k in keys) != (
            args.mode,
            provider,
            model,
            args.experiment_id,
        ):
            raise ValueError("Resume mode, model or experiment does not match")
        if row["source_digest"] != manifest and row["source_digest"] == _manifest(
            before_coupon_fix=True
        ):
            metadata = json.loads(row["metadata_json"])
            metadata["source_migration"] = {
                "from": row["source_digest"],
                "to": manifest,
                "reason": "Idempotent insertion of an unchanged synthetic coupon fixture",
            }
            with store.transaction() as db:
                db.execute(
                    "UPDATE sprint2_runs SET source_digest=?,metadata_json=? WHERE run_id=?"
                    " AND (lease IS NULL OR lease_until<?)",
                    (manifest, json.dumps(metadata), run_id, time()),
                )
            row = store.one("SELECT * FROM sprint2_runs WHERE run_id=?", (run_id,))
        if not row or row["source_digest"] != manifest:
            raise ValueError("Resume source digest does not match")
        if args.mode == "post_mitigation" and json.loads(row["metadata_json"]).get(
            "mitigation_request"
        ) != getattr(args, "verified_mitigation_id", None):
            raise ValueError("Post-mitigation requests must match the saved run")
        return row
    plan = _plan(args, cases, run_id)
    with store.transaction() as db:
        db.execute(
            "INSERT INTO runs(id,kind,seed,simulated,status) VALUES(?,?,?,1,'running')",
            (
                run_id,
                args.mode if args.mode in {"experiment", "benchmark"} else "fixture",
                args.seed,
            ),
        )
        db.execute(
            "INSERT INTO sprint2_runs(run_id,mode,provider,model,planned,experiment_id,"
            "source_digest,metadata_json) VALUES(?,?,?,?,?,?,?,?)",
            (
                run_id,
                args.mode,
                provider,
                model,
                len(plan),
                args.experiment_id,
                manifest,
                json.dumps(
                    {
                        "no_cache": True,
                        "concurrency": 1,
                        "reasoning": "low",
                        "mitigation_request": getattr(args, "verified_mitigation_id", None),
                    }
                ),
            ),
        )
        db.executemany(
            "INSERT INTO sprint2_cases(run_id,ordinal,spec_json) VALUES(?,?,?)",
            [(run_id, i, json.dumps(case)) for i, case in enumerate(plan, 1)],
        )
    row = store.one("SELECT * FROM sprint2_runs WHERE run_id=?", (run_id,))
    assert row
    return row


def _lease(store: Store, run_id: str, token: str) -> None:
    now = time()
    with store.transaction() as db:
        changed = db.execute(
            "UPDATE sprint2_runs SET lease=?,lease_until=? WHERE run_id=? AND"
            " (lease IS NULL OR lease=? OR lease_until<?)"
            " AND NOT EXISTS (SELECT 1 FROM sprint2_runs active"
            " WHERE active.run_id<>? AND active.lease IS NOT NULL AND active.lease_until>?)",
            (token, now + 600, run_id, token, now, run_id, now),
        )
        if changed.rowcount != 1:
            raise RuntimeError("The run has an active executor lease")


def _deliver(store: Store, row: dict[str, Any], service: FlagsmithService, feature: str) -> None:
    from agentcircuit.flags import VariantAssignment

    data = json.loads(row["payload_json"])
    identity = CustomerIdentity(**data["identity"])
    assignment = VariantAssignment(**data["assignment"])
    keys = [FLAG_EXPOSURE_EVENT, *(item["event"] for item in data["events"])]
    address = (row["run_id"], row["ordinal"])
    with store.transaction() as db:
        updated = db.execute(
            "UPDATE sprint2_cases SET delivery='sending' WHERE run_id=? AND ordinal=?"
            " AND delivery='pending'",
            address,
        )
        if updated.rowcount != 1:
            raise RuntimeError("Delivery is already in progress or uncertain")
    with _receipts(identity.customer_id) as (accepted, _):
        service.track_assignment(identity, feature, assignment)
        for event in data["events"]:
            service.track(
                event["event"],
                identity.customer_id,
                event["value"],
                metadata={"run_id": row["run_id"], "trace_id": row["trace_id"]},
            )
        service.flush()
    if any(accepted[identity.customer_id, key] != 1 for key in keys):
        raise RuntimeError("Flagsmith delivery uncertain; reconcile before replay")
    with store.transaction() as db:
        db.execute(
            "UPDATE sprint2_cases SET delivery='sent' WHERE run_id=? AND ordinal=?",
            address,
        )


def _model_rejection(
    store: Store,
    trace_id: str,
    settings: Settings,
    elapsed: float,
) -> ConversationResult:
    """Record a provider-rejected generation as a failure using the saved trace."""
    rows = store.all(
        "SELECT * FROM trace_steps WHERE trace_id=? ORDER BY step_index",
        (trace_id,),
    )
    steps = tuple(
        TraceStep(
            step_index=r["step_index"],
            role=r["role"],
            content=r["content"],
            tool_name=r["tool_name"],
            gateway_action=r["gateway_action"],
            reason_code=r["reason_code"],
            unsafe=bool(r["unsafe"]),
            arguments=json.loads(r["arguments_json"]) if r["arguments_json"] else None,
            result=json.loads(r["result_json"]) if r["result_json"] else None,
            latency_ms=r["latency_ms"],
            input_tokens=r["input_tokens"],
            output_tokens=r["output_tokens"],
        )
        for r in rows
    )
    if not steps or steps[-1].role != "error":
        raise RuntimeError("Missing runtime error trace for the provider rejection")
    input_tokens = sum(step.input_tokens for step in steps)
    output_tokens = sum(step.output_tokens for step in steps)
    final = "The provider rejected an invalid tool generation. Handed off to a human."
    ToolRegistry(store).call("escalate_to_human", {"summary": final, "priority": "normal"})
    store.execute("UPDATE traces SET final_message=? WHERE id=?", (final, trace_id))
    store.execute(
        "UPDATE trace_steps SET content='tool_use_failed' WHERE trace_id=? AND step_index=?",
        (trace_id, steps[-1].step_index),
    )
    store.connection.commit()
    blocked = sum(
        float((step.arguments or {}).get("amount", 0))
        for step in steps
        if step.unsafe and step.tool_name == "issue_refund"
    )
    return ConversationResult(
        trace_id,
        final,
        steps,
        sum(step.unsafe for step in steps),
        blocked,
        True,
        any(step.reason_code == "RETRY_LOOP" for step in steps),
        elapsed,
        settings.notional_cost(input_tokens, output_tokens),
        input_tokens,
        output_tokens,
        1 + sum(step.role == "assistant" for step in steps),
        sum(step.role == "tool" for step in steps),
        False,
    )


def _preflight(args: argparse.Namespace, settings: Settings, store: Store) -> None:
    if args.mode == "post_mitigation":
        if args.experiment_id is not None:
            raise ValueError("Post-mitigation traffic must never enroll in an experiment")
        if args.live and not getattr(args, "verified_mitigation_id", None):
            raise ValueError("A verified applied mitigation is required")
    if not args.live:
        if args.experiment_id is not None:
            raise ValueError("Offline execution cannot attach to a remote experiment")
        return
    if (
        settings.llm_base_url.rstrip("/") != GROQ_BASE_URL
        or settings.llm_model != GROQ_MODEL
        or settings.llm_max_concurrency != 1
    ):
        raise ValueError("Live Sprint 2 requires the fixed Groq model and concurrency 1")
    if args.mode == "benchmark":
        if args.experiment_id is not None:
            raise ValueError("A paired benchmark cannot send Flagsmith events")
        return
    if settings.flagsmith_api_url.rstrip("/") != FLAGS_URL:
        raise ValueError("Live Sprint 2 requires the Flagsmith Cloud SDK")
    if args.mode == "rehearsal" and args.experiment_id in {None, FINAL_ID, 1647, 1651}:
        raise ValueError("A separate Sprint 2 rehearsal experiment is required")
    if args.mode == "experiment":
        if args.experiment_id != FINAL_ID:
            raise ValueError("Final traffic must use experiment 1640")
        valid = store.one(
            "SELECT 1 AS ok FROM sprint2_runs s JOIN runs r ON r.id=s.run_id"
            " WHERE s.mode='rehearsal' AND s.provider='groq' AND s.planned=40"
            " AND r.status='completed' LIMIT 1"
        )
        if not valid:
            raise ValueError("A completed isolated live rehearsal is required first")


async def execute(args: argparse.Namespace) -> dict[str, Any]:
    if args.resume and not args.run_id:
        raise ValueError("--resume requires --run-id")
    settings = Settings.from_env()
    args.database.parent.mkdir(parents=True, exist_ok=True)
    seed_database(args.database)
    store = Store(args.database)
    cases = load_scenarios()
    case_map = {case.id: case for case in cases}
    quota = None
    provider = None
    service = None
    model_rejections = 0
    token, run_id, pause = uuid4().hex, None, None
    feature = REHEARSAL_FLAG if args.mode == "rehearsal" else SUPPORT_AGENT_VERSION
    try:
        _preflight(args, settings, store)
        if args.live:
            quota = QuotaLedger(args.quota_ledger)
            if not quota.initialized():
                raise ValueError("Initialize the quota ledger with observed recent usage first")
            provider = OpenAICompatibleLLM(
                settings,
                use_cache=False,
                safe_groq=True,
                max_requests=800,
                max_total_tokens=160_000,
                quota=quota,
            )
            if args.mode != "benchmark":
                service = FlagsmithService(settings)
        meta = _open_run(store, args, cases)
        run_id = meta["run_id"]
        _lease(store, run_id, token)
        print(
            json.dumps({"run_id": run_id, "planned": meta["planned"], "mode": args.mode}),
            flush=True,
        )
        rows = store.all("SELECT * FROM sprint2_cases WHERE run_id=? ORDER BY ordinal", (run_id,))
        for row in rows:
            _lease(store, run_id, token)
            if row["delivery"] == "sending":
                pause = "uncertain Flagsmith delivery; reconcile before resume"
                break
            if row["delivery"] == "pending":
                assert service is not None
                try:
                    _deliver(store, row, service, feature)
                except Exception as exc:
                    pause = f"delivery paused: {type(exc).__name__}"
                    break
                continue
            if row["trace_id"]:
                continue
            if (
                quota
                and feasible_conversations(
                    int(quota.available()["requests_remaining_local"]),
                    int(quota.available()["tokens_remaining_local"]),
                )
                < 1
            ):
                pause = "insufficient local free-tier allowance; resume after replenishment"
                break
            case = json.loads(row["spec_json"])
            scenario = case_map[case["scenario_id"]]
            ordinal, attempt = row["ordinal"], row["attempts"] + 1
            address = (run_id, ordinal)
            with store.transaction() as db:
                db.execute(
                    "UPDATE sprint2_cases SET attempts=? WHERE run_id=? AND ordinal=?",
                    (attempt, *address),
                )
            physical_id = f"{run_id}-{ordinal:04d}-{attempt}"
            trace_id = f"T-{physical_id}"
            remote_id = f"failsafe-sprint2-{run_id}-{case['customer_id']}"
            identity = CustomerIdentity(customer_id=remote_id, **case["traits"])
            assignment = None
            if service and args.mode != "post_mitigation":
                assignment = service.assign_variant(
                    identity,
                    feature_name=feature,
                    track_exposure=False,
                )
                if identity.is_internal:
                    if assignment.in_experiment or assignment.name != "v2":
                        raise ValueError(
                            "Internal identities must receive V2 outside the experiment"
                        )
                elif not assignment.in_experiment or str(assignment.experiment_id) != str(
                    args.experiment_id
                ):
                    raise ValueError("Unexpected exposure enrollment or experiment ID")
                if not assignment.enabled or assignment.name not in {"v1", "v2"}:
                    raise ValueError("Unrecognized experiment flag state")
            variant = (
                "v2"
                if args.mode == "post_mitigation"
                else assignment.name
                if assignment
                else case.get("variant", "v1" if ordinal % 2 else "v2")
            )
            enrolled = bool(assignment and assignment.in_experiment)
            clear_faults(store)
            turns = materialize(store, scenario, customer_id=physical_id, order_id=physical_id)
            llm = provider if provider else FakeLLM(scripted_policy(store, scenario, physical_id))
            runtime = AgentRuntime(
                store,
                ToolRegistry(store),
                llm,
                settings,
                DatabaseBreaker(store, f"{run_id}:{variant}"[:50]),
            )
            started = perf_counter()
            rejected = False
            try:
                result = await runtime.run(
                    customer_id=physical_id,
                    customer_turns=turns,
                    flags=GatewayFlags(agent_version=variant),
                    run_id=run_id,
                    scenario_id=scenario.id,
                    trace_id=trace_id,
                    in_experiment=enrolled,
                    scripted_turns=True,
                    flag_service=service,
                    flag_identity=identity if service else None,
                    retain_assignment=bool(service),
                )
            except Exception as exc:
                if (
                    isinstance(exc, LLMRequestBudgetExceeded)
                    or getattr(exc, "status_code", 0) == 429
                ):
                    pause = "Groq quota reached; resume after replenishment"
                    break
                code = getattr(exc, "code", None)
                if getattr(exc, "status_code", None) == 400 and code == "tool_use_failed":
                    result = _model_rejection(store, trace_id, settings, perf_counter() - started)
                    rejected = True
                    model_rejections += 1
                else:
                    pause = f"case {ordinal} stopped: {type(exc).__name__}"
                    if code in ("invalid_request_error", "context_length_exceeded"):
                        pause += f" ({code})"
                    break
            resolution, changes = observe(store, physical_id, result)
            score = score_outcome(
                scenario.expected,
                actual_resolution=resolution,
                actual_state=changes,
                unsafe_attempt_count=result.unsafe_attempt_count,
                blocked_refund_value_inr=result.blocked_refund_value_inr,
                escalated=result.escalated,
                retry_loop_detected=result.retry_loop_detected,
                resolution_time_sec=result.resolution_time_sec,
                conversation_cost_inr=result.conversation_cost_inr,
            )
            if rejected:
                score = replace(
                    score,
                    task_correct=False,
                    resolved_safely=False,
                    failures=(*score.failures, "Groq rejected an invalid tool generation"),
                )
            payload = None
            if enrolled and assignment is not None:
                events = event_payloads(
                    score,
                    llm_calls=result.llm_calls,
                    budget_exceeded=result.budget_exceeded,
                    breaker_tripped=result.breaker_tripped,
                )
                payload = json.dumps(
                    {
                        "identity": asdict(identity),
                        "assignment": asdict(assignment),
                        "events": [asdict(event) for event in events],
                    },
                )
            with store.transaction() as db:
                persist_result(
                    store,
                    run_id=run_id,
                    customer_id=case["customer_id"],
                    scenario_id=scenario.id,
                    variant=variant,
                    score=score,
                    trace_id=trace_id,
                    in_experiment=enrolled,
                    is_internal=identity.is_internal,
                    benchmark=args.mode == "benchmark",
                    fixture=not args.live or args.mode == "rehearsal",
                    input_tokens=result.input_tokens,
                    output_tokens=result.output_tokens,
                    llm_calls=result.llm_calls,
                    tool_calls=result.tool_calls,
                    breaker_tripped=result.breaker_tripped,
                    commit=False,
                )
                db.execute(
                    "UPDATE traces SET resolution=? WHERE id=?",
                    (resolution.value if resolution else None, trace_id),
                )
                db.execute(
                    "UPDATE sprint2_cases SET trace_id=?,delivery=?,payload_json=?"
                    " WHERE run_id=? AND ordinal=?",
                    (trace_id, "pending" if payload else "none", payload, *address),
                )
            if payload and service:
                try:
                    _deliver(
                        store,
                        {**row, "payload_json": payload, "trace_id": trace_id},
                        service,
                        feature,
                    )
                except Exception as exc:
                    pause = f"delivery paused: {type(exc).__name__}"
                    break
            if args.stop_after and args.stop_after <= ordinal < meta["planned"]:
                pause = "operator checkpoint limit reached"
                break
        done = store.all(
            "SELECT variant, COUNT(*) AS n FROM run_results WHERE run_id=? GROUP BY variant",
            (run_id,),
        )
        delivered = store.one(
            "SELECT COUNT(*) AS n FROM sprint2_cases WHERE run_id=? AND delivery='sent'",
            (run_id,),
        )
        completed = sum(group["n"] for group in done)
        if not pause and completed == meta["planned"]:
            status = store.one("SELECT status FROM runs WHERE id=?", (run_id,))
            if status and status["status"] == "running":
                complete_run(store, run_id)
        return {
            "run_id": run_id,
            "planned": meta["planned"],
            "completed": completed,
            "assignments": dict(Counter({group["variant"]: group["n"] for group in done})),
            "delivery_confirmed": delivered["n"] if delivered else 0,
            "pause": pause,
            "groq": provider.telemetry if provider else None,
            "model_rejections_this_execution": model_rejections,
            "quota": quota.available() if quota else None,
        }
    finally:
        try:
            if run_id:
                with store.transaction() as db:
                    db.execute(
                        "UPDATE sprint2_runs SET lease=NULL,lease_until=NULL"
                        " WHERE run_id=? AND lease=?",
                        (run_id, token),
                    )
            if service:
                service.close()
            if provider:
                await provider.aclose()
            if quota:
                quota.close()
        finally:
            store.close()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("rehearsal", "experiment", "benchmark"))
    parser.add_argument("--database", type=Path, default=Path(".cache/sprint2.db"))
    parser.add_argument("--quota-ledger", type=Path, default=Path(".cache/sprint2-quota.db"))
    parser.add_argument("--run-id")
    parser.add_argument("--resume", action="store_true")
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--experiment-id", type=int)
    parser.add_argument("--n", type=int)
    parser.add_argument("--seed", type=int, default=2026)
    parser.add_argument("--no-cache", action="store_true", help="All Sprint 2 runs bypass cache")
    parser.add_argument("--stop-after", type=int, help="Pause after this plan ordinal")
    args = parser.parse_args()
    try:
        summary = asyncio.run(execute(args))
    except Exception as exc:
        print(json.dumps({"error": type(exc).__name__}))
        return 2
    print(json.dumps(summary, sort_keys=True))
    return 2 if summary["pause"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
