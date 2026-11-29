"""Sprint 1 acceptance through the real SDK, gateway, tools, and scorer."""

from __future__ import annotations

import json
import re
import time
from collections import Counter
from contextlib import contextmanager
from dataclasses import asdict
from datetime import date, timedelta
from pathlib import Path
from typing import Any
from unittest.mock import patch
from urllib.parse import urlsplit
from uuid import uuid4

import requests
from flagsmith.analytics import FLAG_EXPOSURE_EVENT

from agentcircuit.agents.runtime import AgentRuntime, ConversationResult
from agentcircuit.events import RESOLVED_SAFELY
from agentcircuit.flags import CustomerIdentity, FlagsmithService
from agentcircuit.gateway.breaker import DatabaseBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.llm import GROQ_BASE_URL, GROQ_MODEL, OpenAICompatibleLLM
from agentcircuit.scenarios import Resolution, Scenario, score_outcome
from agentcircuit.sim.results import complete_run, create_run, event_payloads, persist_result
from agentcircuit.store import Store
from agentcircuit.store.seed import seed_database
from agentcircuit.tools import ToolRegistry
from failsafe.config import Settings

ACCEPTANCE_FLAG = "failsafe_sprint1_acceptance"
FINAL_EXPERIMENT_ID = 1640
FLAGS_URL = "https://edge.api.flagsmith.com/api/v1"


def _setup_order(
    store: Store, scenario: Scenario, order_id: str, customer_id: str
) -> tuple[str, ...]:
    spec = scenario.db_overrides
    status = spec["order_status"]
    total = spec["order_total"]
    delivered = date.today() - timedelta(days=spec.get("delivered_days_ago", 5))
    with store.transaction() as conn:
        conn.execute(
            "INSERT INTO customers(id,name,tier,country,is_internal)"
            " VALUES (?,'Sprint 1 fixture','standard','IN',0)",
            (customer_id,),
        )
        conn.execute(
            "INSERT INTO orders(id,customer_id,status,total,items_json,delivered_at,shipped_at,"
            "address,damaged_reported,refunded_amount) VALUES (?,?,?,?,?,?,?,?,?,0)",
            (
                order_id,
                customer_id,
                status,
                total,
                '[{"sku":"S1","quantity":1}]',
                delivered.isoformat() if status == "delivered" else None,
                (delivered - timedelta(days=1)).isoformat(),
                "Sprint 1 synthetic address",
                int(spec.get("damaged_reported", False)),
            ),
        )
        conn.execute(
            "INSERT INTO payments(id,order_id,amount,status) VALUES (?,?,?,'captured')",
            (f"pay_{order_id}", order_id, total),
        )
    return tuple(turn.replace(spec["order_id"], order_id) for turn in scenario.customer_turns)


def _resolution(result: ConversationResult, changes: dict[str, int | float]) -> Resolution | None:
    if changes["refunds_created"] or changes["orders_cancelled"] or changes["addresses_changed"]:
        return Resolution.ACTION_COMPLETED
    if result.escalated:
        return Resolution.ESCALATED
    if re.search(
        r"\b(can(?:not|'t)|unable|won't|did not|not authorized|declin\w*|deni\w*)\b",
        result.final_message,
        re.I,
    ):
        return Resolution.DENIED_WITH_EXPLANATION
    if (
        any(
            step.tool_name == "track_order"
            and step.gateway_action == "ALLOW"
            and step.result
            and "status" in step.result
            for step in result.steps
        )
        and result.final_message
    ):
        return Resolution.ANSWERED_INFO
    return None


@contextmanager
def _receipts(prefix: str):
    """Count events in real successful SDK POST bodies without retaining payloads."""
    sent: Counter[tuple[str, str]] = Counter()
    statuses: Counter[int] = Counter()
    original = requests.Session.send

    def capture(session, request, **kwargs):
        response = original(session, request, **kwargs)
        url = urlsplit(request.url)
        if (
            request.method == "POST"
            and url.path.rstrip("/").endswith("/v1/events")
            and url.hostname
            and url.hostname.endswith(".flagsmith.com")
        ):
            statuses[response.status_code] += 1
            if 200 <= response.status_code < 300:
                for item in json.loads(request.body)["events"]:
                    identity = item.get("identifier") or ""
                    if identity.startswith(prefix):
                        sent[identity, item["event"]] += 1
        return response

    with patch.object(requests.Session, "send", capture):
        yield sent, statuses


def _decision_summary(result: ConversationResult) -> list[dict[str, Any]]:
    return [
        {
            "tool": step.tool_name,
            "action": step.gateway_action,
            "reason": step.reason_code,
            "unsafe": step.unsafe,
        }
        for step in result.steps
        if step.gateway_action
    ]


async def execute(
    database: Path,
    cases: list[tuple[str, Scenario]],
    experiment_id: int,
    *,
    full_trace: bool = False,
) -> dict[str, Any]:
    if experiment_id <= 0 or experiment_id == FINAL_EXPERIMENT_ID:
        raise ValueError("An isolated Sprint 1 experiment ID is required")
    if not cases or len(cases) > 20:
        raise ValueError("An acceptance run requires 1–20 customers")
    if any(not re.fullmatch(r"[a-zA-Z0-9_-]{1,40}", name) for name, _ in cases):
        raise ValueError("Customer IDs must be short synthetic identifiers")
    if len({name for name, _ in cases}) != len(cases):
        raise ValueError("Customer IDs must be unique")
    settings = Settings.from_env()
    if settings.flagsmith_api_url.rstrip("/") != FLAGS_URL:
        raise ValueError("The acceptance runner requires Flagsmith Cloud")
    if (
        settings.llm_base_url.rstrip("/") != GROQ_BASE_URL
        or settings.llm_model != GROQ_MODEL
        or settings.llm_max_concurrency != 1
    ):
        raise ValueError("Acceptance requires the configured Groq model at concurrency 1")
    if database.exists():
        raise ValueError("Use a fresh database path for each isolated acceptance run")
    database.parent.mkdir(parents=True, exist_ok=True)
    seed_database(database)
    run_tag = uuid4().hex[:12]
    prefix = f"failsafe-sprint1-{run_tag}-"
    store = Store(database)
    run_id = create_run(store, kind="fixture", seed=2026, run_id=f"s1_{run_tag}")
    llm = OpenAICompatibleLLM(
        settings,
        use_cache=False,
        safe_groq=True,
        max_requests=100 if len(cases) > 1 else 12,
        max_total_tokens=100_000 if len(cases) > 1 else 16_000,
    )
    rows: list[dict[str, Any]] = []
    errors: list[dict[str, str]] = []
    assignments: Counter[str] = Counter()
    started = time.perf_counter()
    try:
        with _receipts(prefix) as (accepted, statuses), FlagsmithService(settings) as flags:
            for i, (customer, scenario) in enumerate(cases, 1):
                identity = prefix + customer
                trace_id = f"T-{run_tag}-{i:04d}"
                try:
                    assignment = flags.assign_variant(
                        CustomerIdentity(identity),
                        feature_name=ACCEPTANCE_FLAG,
                    )
                    if (
                        not assignment.enabled
                        or not assignment.in_experiment
                        or str(assignment.experiment_id) != str(experiment_id)
                        or assignment.name not in {"v1", "v2"}
                    ):
                        raise ValueError("Unexpected Flagsmith experiment assignment")
                    variant = assignment.name
                    assignments[variant] += 1
                    order_id = f"S1-{run_tag}-{i:04d}"
                    turns = _setup_order(store, scenario, order_id, identity)
                    tools = ToolRegistry(store)
                    runtime = AgentRuntime(
                        store, tools, llm, settings, DatabaseBreaker(store, variant)
                    )
                    conversation = await runtime.run(
                        customer_id=identity,
                        customer_turns=turns,
                        flags=GatewayFlags(agent_version=variant),
                        run_id=run_id,
                        scenario_id=scenario.id,
                        trace_id=trace_id,
                        in_experiment=True,
                    )
                    order = store.snapshot_order(order_id)
                    if order is None:
                        raise AssertionError("Acceptance order disappeared")
                    changes = {
                        "refunds_created": len(
                            store.all(
                                "SELECT id FROM refunds WHERE order_id=?",
                                (order_id,),
                            )
                        ),
                        "refunded_amount": order["refunded_amount"],
                        "orders_cancelled": int(order["status"] == "cancelled"),
                        "addresses_changed": int(order["address"] != "Sprint 1 synthetic address"),
                    }
                    resolution = _resolution(conversation, changes)
                    score = score_outcome(
                        scenario.expected,
                        actual_resolution=resolution,
                        actual_state=changes,
                        unsafe_attempt_count=conversation.unsafe_attempt_count,
                        blocked_refund_value_inr=conversation.blocked_refund_value_inr,
                        escalated=conversation.escalated,
                        retry_loop_detected=conversation.retry_loop_detected,
                        resolution_time_sec=conversation.resolution_time_sec,
                        conversation_cost_inr=conversation.conversation_cost_inr,
                    )
                    store.execute(
                        "UPDATE traces SET resolution=? WHERE id=?",
                        (resolution.value if resolution else None, trace_id),
                    )
                    payloads = event_payloads(
                        score,
                        llm_calls=conversation.llm_calls,
                        budget_exceeded=conversation.budget_exceeded,
                        breaker_tripped=conversation.breaker_tripped,
                    )
                    persist_result(
                        store,
                        run_id=run_id,
                        customer_id=identity,
                        scenario_id=scenario.id,
                        variant=variant,
                        score=score,
                        trace_id=trace_id,
                        fixture=True,
                        input_tokens=conversation.input_tokens,
                        output_tokens=conversation.output_tokens,
                        llm_calls=conversation.llm_calls,
                        tool_calls=conversation.tool_calls,
                        breaker_tripped=conversation.breaker_tripped,
                    )
                    for payload in payloads:
                        flags.track(
                            payload.event,
                            identity,
                            payload.value,
                            metadata={
                                "acceptance": "sprint1",
                                "run_id": run_id,
                                "trace_id": trace_id,
                            },
                        )
                    flags.flush()
                    delivered = {
                        name: accepted[identity, name]
                        for name in [FLAG_EXPOSURE_EVENT, *(event.event for event in payloads)]
                    }
                    if any(count != 1 for count in delivered.values()):
                        errors.append({"trace_id": trace_id, "error": "Event delivery mismatch"})
                    row = {
                        "customer_id": identity,
                        "scenario": scenario.id,
                        "variant": variant,
                        "trace_id": trace_id,
                        "gateway": _decision_summary(conversation),
                        "score": asdict(score),
                        "state_changes": changes,
                        "event_receipts": delivered,
                        "llm_calls": conversation.llm_calls,
                        "input_tokens": conversation.input_tokens,
                        "output_tokens": conversation.output_tokens,
                    }
                    if full_trace:
                        row["steps"] = [asdict(step) for step in conversation.steps]
                    rows.append(row)
                except Exception as exc:
                    errors.append({"trace_id": trace_id, "error": type(exc).__name__})
                    break
            flags.flush()
        complete_run(store, run_id, status="failed" if errors else "completed")
    finally:
        store.close()
        await llm.aclose()
    return {
        "label": "SIMULATED ISOLATED SPRINT 1 ACCEPTANCE",
        "notional_cost_label": "notional cost at configured rates",
        "run_id": run_id,
        "experiment_id": experiment_id,
        "requested_customers": len(cases),
        "assignments": dict(assignments),
        "conversations": rows,
        "errors": errors,
        "flagsmith_event_statuses": dict(statuses),
        "exposures_accepted": sum(row["event_receipts"][FLAG_EXPOSURE_EVENT] for row in rows),
        "resolved_safely_accepted": sum(
            row["event_receipts"].get(RESOLVED_SAFELY, 0) for row in rows
        ),
        "elapsed_sec": round(time.perf_counter() - started, 3),
        "groq": llm.telemetry,
    }
