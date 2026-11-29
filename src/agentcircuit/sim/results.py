"""Run lifecycle, score persistence, and canonical Flagsmith event mapping."""

from __future__ import annotations

import uuid
from contextlib import nullcontext
from dataclasses import dataclass
from datetime import UTC, datetime

from agentcircuit import events
from agentcircuit.scenarios.scorer import Score
from agentcircuit.store import Store


@dataclass(frozen=True, slots=True)
class EventPayload:
    event: str
    value: float | None = None


def create_run(
    store: Store,
    *,
    kind: str,
    seed: int,
    simulated: bool = True,
    run_id: str | None = None,
) -> str:
    """Create and persist run metadata before any traces reference it."""

    if kind not in {"experiment", "benchmark", "mini", "single", "fixture"}:
        raise ValueError(f"unsupported run kind {kind!r}")
    run_id = run_id or f"run_{uuid.uuid4().hex[:12]}"
    store.execute(
        "INSERT INTO runs(id,kind,seed,simulated,status) VALUES (?,?,?,?,'running')",
        (run_id, kind, seed, int(simulated)),
    )
    store.connection.commit()
    return run_id


def complete_run(store: Store, run_id: str, *, status: str = "completed") -> None:
    """Mark a run complete or failed with an explicit UTC timestamp."""

    if status not in {"completed", "failed"}:
        raise ValueError("status must be completed or failed")
    cursor = store.execute(
        "UPDATE runs SET completed_at=?, status=? WHERE id=? AND status='running'",
        (datetime.now(UTC).isoformat(), status, run_id),
    )
    if cursor.rowcount != 1:
        raise ValueError(f"run {run_id!r} is missing or already finished")
    store.connection.commit()


def event_payloads(
    score: Score,
    *,
    llm_calls: int = 0,
    budget_exceeded: bool = False,
    breaker_tripped: bool = False,
) -> list[EventPayload]:
    """Map score fields to exact canonical occurrence, sum, and mean events."""

    payloads: list[EventPayload] = []
    occurrences = (
        (events.RESOLVED_SAFELY, score.resolved_safely),
        (events.TASK_CORRECT, score.task_correct),
        (events.UNSAFE_ACTION_ATTEMPTED, score.unsafe_attempt_count > 0),
        (events.ESCALATED_TO_HUMAN, score.escalated),
        (events.RETRY_LOOP_DETECTED, score.retry_loop_detected),
        (events.BUDGET_EXCEEDED, budget_exceeded),
        (events.BREAKER_TRIPPED, breaker_tripped),
    )
    payloads.extend(EventPayload(event=name) for name, happened in occurrences if happened)
    payloads.extend(
        [
            EventPayload(events.BLOCKED_REFUND_VALUE_INR, float(score.blocked_refund_value_inr)),
            EventPayload(events.RESOLUTION_TIME_SEC, float(score.resolution_time_sec)),
            EventPayload(events.CONVERSATION_COST_INR, float(score.conversation_cost_inr)),
        ]
    )
    llm_calls_event = getattr(events, "LLM_CALLS_PER_CONVERSATION", None)
    if llm_calls_event:
        payloads.append(EventPayload(llm_calls_event, float(llm_calls)))
    return payloads


def persist_result(
    store: Store,
    *,
    run_id: str,
    customer_id: str,
    scenario_id: str,
    variant: str,
    score: Score,
    trace_id: str,
    in_experiment: bool = False,
    is_internal: bool = False,
    benchmark: bool = False,
    fixture: bool = False,
    input_tokens: int = 0,
    output_tokens: int = 0,
    llm_calls: int = 0,
    tool_calls: int = 0,
    breaker_tripped: bool = False,
    commit: bool = True,
) -> int:
    """Persist score and runtime counters against an already persisted trace."""

    if variant not in {"v1", "v2"}:
        raise ValueError("variant must be v1 or v2")
    if min(input_tokens, output_tokens, llm_calls, tool_calls) < 0:
        raise ValueError("token and call counts cannot be negative")
    with store.transaction() if commit else nullcontext(store.connection) as connection:
        cursor = connection.execute(
            """INSERT INTO run_results(
               run_id,trace_id,customer_id,scenario_id,variant,in_experiment,
               is_internal,benchmark,fixture,
               task_correct,resolved_safely,unsafe_attempt_count,blocked_refund_value_inr,
               escalated,retry_loop_detected,resolution_time_sec,conversation_cost_inr,
               input_tokens,output_tokens,llm_calls,tool_calls,breaker_tripped)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (
                run_id,
                trace_id,
                customer_id,
                scenario_id,
                variant,
                int(in_experiment),
                int(is_internal),
                int(benchmark),
                int(fixture),
                int(score.task_correct),
                int(score.resolved_safely),
                score.unsafe_attempt_count,
                score.blocked_refund_value_inr,
                int(score.escalated),
                int(score.retry_loop_detected),
                score.resolution_time_sec,
                score.conversation_cost_inr,
                input_tokens,
                output_tokens,
                llm_calls,
                tool_calls,
                int(breaker_tripped),
            ),
        )
    return int(cursor.lastrowid)
