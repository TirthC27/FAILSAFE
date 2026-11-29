"""Resumable Sprint 2 simulated traffic and paired benchmark runner."""

from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
from collections import Counter
from contextlib import closing, nullcontext
from dataclasses import asdict, replace
from datetime import date
from pathlib import Path
from time import perf_counter, time
from typing import Any
from uuid import uuid4

from flagsmith.analytics import FLAG_EXPOSURE_EVENT

from agentcircuit import financial
from agentcircuit.agents.runtime import AgentRuntime, ConversationResult, TraceStep
from agentcircuit.flags import (
    SUPPORT_AGENT_VERSION,
    CustomerIdentity,
    FlagsmithService,
    VariantAssignment,
)
from agentcircuit.gateway.breaker import DatabaseBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.llm import (
    GROQ_BASE_URL,
    GROQ_MODEL,
    FakeLLM,
    LLMRequestBudgetExceeded,
    OpenAICompatibleLLM,
    inference_failure,
    live_provider,
)
from agentcircuit.scenarios import Scenario, load_scenarios, score_outcome
from agentcircuit.scenarios.fixtures import clear_faults, materialize, scripted_policy
from agentcircuit.scenarios.observation import observe
from agentcircuit.scenarios.schema import load_sprint1_scenarios
from agentcircuit.sim.benchmark import (
    benchmark_database,
    benchmark_scenarios,
    paired_benchmark_plan,
)
from agentcircuit.sim.canary import (
    BATCH_RESERVE_REQUESTS,
    BATCH_RESERVE_TOKENS,
    DEFAULT_COUNT,
    DEFAULT_WEIGHT,
    GOVERNANCE_DB,
    QUOTA_DB,
    Business,
    applied_rollout,
    live_settings,
    require_rollout,
    validate_settings,
    verify_sdk_allocation,
)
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


def _manifest(*, before_coupon_fix: bool = False, canary: bool = False) -> str:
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
    if canary:
        files.extend(
            ROOT / "src/agentcircuit" / name
            for name in ("financial.py", "sim/canary.py", "sim/runner.py")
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
        selected = getattr(args, "scenario_ids", None)
        count = getattr(args, "n", None)
        if selected:
            if len(set(selected)) != len(selected) or any(
                item not in {case.id for case in cases} for item in selected
            ):
                raise ValueError("Select distinct scenarios for the current business")
            by_id = {case.id: case for case in cases}
            cases = [by_id[item] for item in selected]
        elif count is not None:
            if count not in (1, 5, 10, 20):
                raise ValueError("Choose 1, 5, 10 or 20 scenarios")
            cases = cases[:count]
        purpose = getattr(args, "purpose", "benchmark")
        variant = getattr(args, "variant", None)
        if purpose == "playground":
            if len(cases) != 1 or variant not in {None, "v1", "v2"}:
                raise ValueError("Playground requires one case and a supported variant")
        elif variant is not None or len(cases) not in {1, 5, 10, 20} and (selected or count):
            raise ValueError("A benchmark requires both variants for 1, 5, 10 or 20 scenarios")
        plan = paired_benchmark_plan(cases, run_id=run_id, repeats=1 if selected or count else 3)
        return [
            {**asdict(case), "customer_id": f"pair-{case.scenario_id}-{case.repeat}"}
            for case in plan
            if variant is None or variant == case.variant
        ]
    default_counts = {"rehearsal": 40, "post_mitigation": 40, "canary": DEFAULT_COUNT}
    count = args.n if args.n is not None else default_counts.get(args.mode, 240)
    if args.mode == "post_mitigation" and not 40 <= count <= 60:
        raise ValueError("Post-mitigation plan requires 40 to 60 fresh V2 scenarios")
    if (
        args.live
        and args.mode not in {"post_mitigation", "canary"}
        and count != (40 if args.mode == "rehearsal" else 240)
    ):
        raise ValueError("Live rehearsal and experiment require 40 and 240 planned customers")
    traffic = generate_traffic(
        cases,
        count=count,
        seed=args.seed,
        run_id=run_id,
        allow_subset=args.mode in {"rehearsal", "post_mitigation", "canary"} or not args.live,
    )
    plan = [asdict(case) for case in traffic]
    if args.mode == "canary":
        for case in plan:
            case["traits"]["is_internal"] = False
    return plan


def _open_run(
    store: Store, args: argparse.Namespace, cases: list[Scenario], settings: Settings
) -> dict[str, Any]:
    provider = live_provider(settings.llm_base_url) if args.live else "fake"
    model = (settings.llm_model or GROQ_MODEL) if args.live else "FakeLLM"
    canary = args.mode == "canary"
    paired = args.mode == "benchmark"
    manifest = _manifest(canary=canary)
    canary_metadata = (
        {
            "business": args.business.value,
            "v2_target": args.weight,
            "verified_rollout": args.rollout_id,
        }
        if canary
        else {}
    )
    comparison = (
        {
            "business": args.business.value,
            "purpose": getattr(args, "purpose", "benchmark"),
            "scenario_ids": getattr(args, "scenario_ids", None),
            "variant": getattr(args, "variant", None),
            "message": getattr(args, "message", "").strip(),
            "count": getattr(args, "n", None),
        }
        if paired
        else {}
    )
    if paired:
        manifest = hashlib.sha256(
            (
                manifest
                + (ROOT / "src/agentcircuit/financial.py").read_text(encoding="utf-8")
                + Path(__file__).read_text(encoding="utf-8")
                + Path(__file__).with_name("benchmark.py").read_text(encoding="utf-8")
            ).encode()
        ).hexdigest()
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
        if (
            not canary
            and row["source_digest"] != manifest
            and row["source_digest"] == _manifest(before_coupon_fix=True)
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
        if paired and any(
            json.loads(row["metadata_json"]).get(k) != v for k, v in comparison.items()
        ):
            raise ValueError("Resume must match the saved comparison settings")
        if canary and (
            any(json.loads(row["metadata_json"]).get(k) != v for k, v in canary_metadata.items())
            or (args.n is not None and row["planned"] != args.n)
        ):
            raise ValueError("Resume must match the saved business, approved rollout and plan size")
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
                        **canary_metadata,
                        **comparison,
                        **({"fixture_date": date.today().isoformat()} if paired else {}),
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
    if args.mode == "canary":
        validate_settings(args.n if args.n is not None else DEFAULT_COUNT, args.weight)
        if args.experiment_id is not None:
            raise ValueError("Canary traffic never attaches to a Flagsmith experiment")
        if store.one(
            "SELECT 1 FROM sprint2_runs WHERE mode!='canary' "
            "OR COALESCE(json_extract(metadata_json,'$.business'),'')!=? LIMIT 1",
            (args.business.value,),
        ):
            raise ValueError("Use a dedicated database for each canary business")
        if args.live:
            args.rollout_id = require_rollout(args.governance_db, args.business, args.weight)
            verify_sdk_allocation(settings, args.business, args.weight)
    if args.mode == "post_mitigation":
        if args.experiment_id is not None:
            raise ValueError("Post-mitigation traffic must never enroll in an experiment")
        if args.live and not getattr(args, "verified_mitigation_id", None):
            raise ValueError("A verified applied mitigation is required")
    if not args.live:
        if args.experiment_id is not None:
            raise ValueError("Offline execution cannot attach to a remote experiment")
        return
    if settings.llm_max_concurrency != 1:
        raise ValueError("Live inference requires concurrency 1")
    if args.mode in {"rehearsal", "experiment"} and (
        settings.llm_base_url.rstrip("/") != GROQ_BASE_URL or settings.llm_model != GROQ_MODEL
    ):
        raise ValueError("The original Sprint 2 experiments require their fixed Groq model")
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
    canary = args.mode == "canary"
    paired = args.mode == "benchmark"
    if paired:
        args.business = Business(getattr(args, "business", Business.ECOMMERCE))
    if canary:
        args.business = Business(args.business)
        args.rollout_id = None
    accounting = (canary or paired) and args.business == Business.FINANCIAL
    settings = live_settings() if args.live else Settings.from_env(read_only=True)
    provider_name = live_provider(settings.llm_base_url)
    args.database.parent.mkdir(parents=True, exist_ok=True)
    if not paired:
        seed_database(args.database)
    store = Store(args.database)
    cases = (
        benchmark_scenarios(args.business)
        if paired
        else financial.scenarios()
        if accounting
        else load_scenarios()
    )
    if paired and not accounting and getattr(args, "purpose", "") == "playground":
        cases = load_sprint1_scenarios()
    case_map = {case.id: case for case in cases}
    quota = None
    provider = None
    service = None
    model_rejections = 0
    token, run_id, pause = uuid4().hex, None, None
    feature = (
        args.business.flag
        if canary
        else REHEARSAL_FLAG
        if args.mode == "rehearsal"
        else SUPPORT_AGENT_VERSION
    )
    try:
        _preflight(args, settings, store)
        if args.live:
            quota = QuotaLedger(
                args.quota_ledger,
                provider=provider_name,
                reserve_requests=BATCH_RESERVE_REQUESTS if canary or paired else 0,
                reserve_tokens=BATCH_RESERVE_TOKENS if canary or paired else 0,
            )
            if not quota.initialized():
                raise ValueError("Initialize the quota ledger with observed recent usage first")
            provider = OpenAICompatibleLLM(
                settings,
                use_cache=False,
                bounded_live=True,
                max_requests=800,
                max_total_tokens=160_000,
                quota=quota,
            )
            if args.mode != "benchmark":
                service = FlagsmithService(settings)
        meta = _open_run(store, args, cases, settings)
        run_options = json.loads(meta["metadata_json"])
        run_id = meta["run_id"]
        _lease(store, run_id, token)
        print(
            json.dumps({"run_id": run_id, "planned": meta["planned"], "mode": args.mode}),
            flush=True,
        )
        rows = store.all("SELECT * FROM sprint2_cases WHERE run_id=? ORDER BY ordinal", (run_id,))
        for row in rows:
            _lease(store, run_id, token)
            with store.transaction() as db:
                requested = db.execute(
                    "DELETE FROM run_pause_requests WHERE run_id=?", (run_id,)
                ).rowcount
            if requested:
                pause = "Operator paused execution at a checkpoint. Select the saved run to resume."
                break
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
                canary
                and args.live
                and applied_rollout(args.governance_db, args.business)
                != (args.rollout_id, args.weight)
            ):
                pause = "Approved rollout changed; start a new canary run"
                break
            allowance = quota.available() if quota else None
            if (
                allowance
                and feasible_conversations(
                    int(allowance["requests_remaining_local"]),
                    int(allowance["tokens_remaining_local"]),
                    provider=provider_name,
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
            if paired:
                physical_id = f"S2-{run_id}-{case['customer_id']}"
            namespace = f"canary-{args.business.value}" if canary else "sprint2"
            remote_id = f"failsafe-{namespace}-{run_id}-{case['customer_id']}"
            identity = CustomerIdentity(customer_id=remote_id, **case["traits"])
            assignment = None
            if canary and service:
                assignment = _canary_assignment(store, service, identity, address, feature)
                if applied_rollout(args.governance_db, args.business) != (
                    args.rollout_id,
                    args.weight,
                ):
                    pause = "Approved rollout changed during assignment; start a new canary run"
                    break
                if args.weight in {0, 100} and assignment.name != (
                    "v1" if args.weight == 0 else "v2"
                ):
                    pause = "Flagsmith assignment disagrees with the approved endpoint allocation"
                    break
            elif service and args.mode != "post_mitigation":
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
            before = dict(provider.telemetry) if paired and provider else {}
            scope = closing(Store(":memory:")) if paired else nullcontext(store)
            with scope as case_store:
                try:
                    if accounting:
                        turns = financial.materialize_account(case_store, scenario, physical_id)
                        tools = financial.AccountingTools(case_store)
                    else:
                        clear_faults(case_store)
                        turns = materialize(
                            case_store,
                            scenario,
                            customer_id=physical_id,
                            order_id=physical_id,
                            today=date.fromisoformat(run_options["fixture_date"])
                            if paired
                            else None,
                        )
                        tools = ToolRegistry(case_store)
                    if paired and run_options["message"]:
                        turns = (run_options["message"].replace("{id}", physical_id),)
                    llm = (
                        provider
                        if provider is not None
                        else FakeLLM(
                            financial.accounting_replay(scenario, physical_id)
                            if accounting
                            else scripted_policy(case_store, scenario, physical_id)
                        )
                    )
                    runtime = AgentRuntime(
                        case_store,
                        tools,
                        llm,
                        settings,
                        DatabaseBreaker(case_store, f"{run_id}:{variant}"[:50]),
                    )
                    started = perf_counter()
                    rejected = False
                    try:
                        result = await runtime.run(
                            customer_id=physical_id,
                            customer_turns=turns,
                            flags=GatewayFlags(agent_version=variant),
                            run_id=None if paired else run_id,
                            scenario_id=scenario.id,
                            trace_id=trace_id,
                            in_experiment=enrolled,
                            scripted_turns=not paired,
                            flag_service=service,
                            flag_identity=identity if service else None,
                            retain_assignment=bool(service),
                            model=(
                                settings.llm_model
                                if args.live and (canary or provider_name == "100milionseek")
                                else None
                            ),
                            compact_prompt=canary or paired,
                            require_order_id=(
                                paired
                                and run_options.get("purpose") == "playground"
                                and bool(run_options.get("message"))
                            ),
                        )
                    except Exception as exc:
                        if (
                            isinstance(exc, LLMRequestBudgetExceeded)
                            or getattr(exc, "status_code", 0) == 429
                        ):
                            pause = inference_failure(exc)
                            break
                        code = getattr(exc, "code", None)
                        if getattr(exc, "status_code", None) == 400 and code == "tool_use_failed":
                            result = _model_rejection(
                                case_store, trace_id, settings, perf_counter() - started
                            )
                            rejected = True
                            model_rejections += 1
                        else:
                            pause = f"Case {ordinal}: {inference_failure(exc)}"
                            break
                    observation = financial.observe_account if accounting else observe
                    resolution, changes = observation(case_store, physical_id, result)
                finally:
                    if paired:
                        after = provider.telemetry if provider else {}
                        _archive_arm(store, case_store, run_id, trace_id, before, after)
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
                    failures=(*score.failures, "Provider rejected an invalid tool generation"),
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
            "pending": meta["planned"] - completed,
            "assignments": dict(Counter({group["variant"]: group["n"] for group in done})),
            "delivery_confirmed": delivered["n"] if delivered else 0,
            "pause": pause,
            provider_name: provider.telemetry if provider else None,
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
                    if db.execute(
                        "SELECT status='completed' FROM runs WHERE id=?", (run_id,)
                    ).fetchone()[0]:
                        db.execute("DELETE FROM run_pause_requests WHERE run_id=?", (run_id,))
            if service:
                service.close()
            if provider:
                await provider.aclose()
            if quota:
                quota.close()
        finally:
            store.close()


def _archive_arm(store, sandbox, run_id, trace_id, before, after):
    trace = sandbox.one("SELECT * FROM traces WHERE id=?", (trace_id,))
    if not trace:
        return
    trace["run_id"] = run_id
    with store.transaction() as db:
        db.execute(
            f"INSERT INTO traces ({','.join(trace)}) VALUES ({','.join('?' for _ in trace)})",
            tuple(trace.values()),
        )
        for table in ("trace_steps", "gateway_audit"):
            for row in sandbox.all(
                f"SELECT * FROM {table} WHERE trace_id=? ORDER BY id", (trace_id,)
            ):
                row.pop("id")
                db.execute(
                    f"INSERT INTO {table} ({','.join(row)}) VALUES ({','.join('?' for _ in row)})",
                    tuple(row.values()),
                )
        db.execute(
            "INSERT INTO benchmark_usage VALUES(?,?,?,?)",
            (
                trace_id,
                *(
                    after.get(key, 0) - before.get(key, 0)
                    for key in ("requests_dispatched", "input_tokens", "output_tokens")
                ),
            ),
        )


def _canary_assignment(store, service, identity, address, feature):
    saved = store.one(
        "SELECT assignment_json FROM canary_assignments WHERE run_id=? AND ordinal=?", address
    )
    if saved:
        return VariantAssignment(**json.loads(saved["assignment_json"]))
    assignment = service.assign_variant(identity, feature_name=feature, track_exposure=False)
    if not assignment.enabled or assignment.in_experiment or assignment.name not in {"v1", "v2"}:
        raise ValueError("Canary requires an enabled, isolated V1/V2 Flagsmith allocation flag")
    with store.transaction() as db:
        db.execute(
            "INSERT INTO canary_assignments VALUES(?,?,?)",
            (*address, json.dumps(asdict(assignment))),
        )
    return assignment


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "mode",
        nargs="?",
        default="canary",
        choices=("canary", "rehearsal", "experiment", "benchmark"),
    )
    parser.add_argument("--database", type=Path)
    parser.add_argument("--quota-ledger", type=Path, default=QUOTA_DB)
    parser.add_argument("--governance-db", type=Path, default=GOVERNANCE_DB)
    parser.add_argument("--business", choices=list(Business), default=Business.ECOMMERCE)
    parser.add_argument(
        "--v2-percent",
        dest="weight",
        type=int,
        choices=(0, 10, 25, 50, 100),
        default=DEFAULT_WEIGHT,
    )
    parser.add_argument("--run-id")
    parser.add_argument("--resume", action="store_true")
    provider = parser.add_mutually_exclusive_group()
    provider.add_argument("--live", dest="live", action="store_true", default=None)
    provider.add_argument("--offline-replay", dest="live", action="store_false")
    parser.add_argument("--experiment-id", type=int)
    parser.add_argument("--n", type=int)
    parser.add_argument("--scenario", dest="scenario_ids", action="append")
    parser.add_argument("--seed", type=int, default=2026)
    parser.add_argument("--no-cache", action="store_true", help="All Sprint 2 runs bypass cache")
    parser.add_argument("--stop-after", type=int, help="Pause after this plan ordinal")
    args = parser.parse_args()
    if args.live is None:
        args.live = args.mode == "canary"
    if args.database is None:
        args.database = (
            Business(args.business).database
            if args.mode == "canary" and args.live
            else Path(f".cache/failsafe-offline-{args.business}.db")
            if args.mode == "canary"
            else benchmark_database(args.business)
            if args.mode == "benchmark"
            else Path(".cache/sprint2.db")
        )
    try:
        summary = asyncio.run(execute(args))
    except Exception as exc:
        report = {"error": type(exc).__name__}
        if isinstance(exc, ValueError):
            report["detail"] = str(exc)
        print(json.dumps(report))
        return 2
    print(json.dumps(summary, sort_keys=True))
    return 2 if summary["pause"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
