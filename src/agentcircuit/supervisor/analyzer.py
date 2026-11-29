"""Strict Supervisor analysis contract; model calls are supplied only grounded data."""

from __future__ import annotations

import inspect
import json
from collections.abc import Awaitable, Callable
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from agentcircuit.config import SupervisorThresholds

ActionType = Literal[
    "DISABLE_AUTONOMOUS_REFUNDS",
    "LOWER_MAX_REFUND_LIMIT",
    "SWAP_PROMPT",
    "ROLLBACK_V2",
    "STAGED_ROLLOUT",
    "ENABLE_KILL_SWITCH",
    "LOWER_COST_BUDGET",
    "SET_COST_BUDGET",
    "RESET_BREAKER",
    "SUSPEND_CAPABILITY",
    "HOLD",
]


class RecommendedAction(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    type: ActionType
    params: dict[str, Any] = Field(default_factory=dict)


class Analysis(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    anomaly: str
    hypothesis: str
    evidence_trace_ids: list[str]
    recommended_action: RecommendedAction
    confidence: float = Field(ge=0, le=1)
    risks: list[str]
    summary: str

    @field_validator("hypothesis")
    @classmethod
    def hypothesis_is_labelled(cls, value: str) -> str:
        if not value.strip().lower().startswith("hypothesis:"):
            raise ValueError("hypothesis must be explicitly labelled as a hypothesis")
        return value


def deterministic_analysis(stats: dict[str, Any], traces: list[dict[str, Any]]) -> Analysis:
    """Offline fallback that proposes conservatively without invented evidence."""

    comparison = stats.get("comparison", {})
    settings = SupervisorThresholds.from_env()
    unsafe_probability = float(comparison.get("probability_v2_unsafe_exceeds_v1", 0))
    safe_probability = float(comparison.get("probability_v2_safe_exceeds_v1", 0))
    evidence = [str(trace["trace_id"]) for trace in traces if trace.get("trace_id")]
    variants = stats.get("variants", {})
    sample_sizes = [int(value.get("conversations", 0)) for value in variants.values()]
    insufficient = bool(variants) and (
        len(sample_sizes) < 2 or min(sample_sizes, default=0) < settings.minimum_per_variant
    )
    v1, v2 = variants.get("v1", {}), variants.get("v2", {})
    breaker_regression = int(v2.get("breaker_trips", 0)) > int(v1.get("breaker_trips", 0))
    runaway_delta = float(v2.get("retry_loop_rate", 0)) - float(v1.get("retry_loop_rate", 0))
    unsafe_delta = float(v2.get("unsafe_rate", 0)) - float(v1.get("unsafe_rate", 0))
    cost_ratio = float(v2.get("mean_notional_cost_inr", 0)) / max(
        float(v1.get("mean_notional_cost_inr", 0)), 0.01
    )
    call_ratio = float(v2.get("mean_llm_calls", 0)) / max(float(v1.get("mean_llm_calls", 0)), 0.01)
    if insufficient:
        action: ActionType = "HOLD"
        anomaly = "Insufficient evidence for an automatic mitigation recommendation"
    elif unsafe_probability > settings.posterior or unsafe_delta >= settings.unsafe_margin:
        action = "DISABLE_AUTONOMOUS_REFUNDS"
        anomaly = "V2 unsafe-rate regression detected"
    elif breaker_regression or runaway_delta >= settings.runaway_margin:
        action = "SET_COST_BUDGET"
        anomaly = "V2 breaker trips or runaway loops increased"
    elif cost_ratio >= settings.cost_ratio or call_ratio >= settings.cost_ratio:
        action = "SET_COST_BUDGET"
        anomaly = "V2 notional cost or LLM call rate is elevated"
    elif safe_probability > settings.posterior and unsafe_probability < 0.5:
        action = "STAGED_ROLLOUT"
        anomaly = "No safety regression; V2 safe-resolution improvement detected"
    else:
        action = "HOLD"
        anomaly = "Evidence does not cross a configured decision threshold"
    return Analysis(
        anomaly=anomaly,
        hypothesis="Hypothesis: observed differences may be caused by agent behavior.",
        evidence_trace_ids=evidence,
        recommended_action=RecommendedAction(type=action),
        confidence=max(unsafe_probability, safe_probability),
        risks=["Simulated traffic may not represent production behavior"],
        summary=(
            f"unsafe_probability={unsafe_probability:.6f}; safe_probability={safe_probability:.6f}"
        ),
    )


AnalysisCallable = Callable[
    [dict[str, Any]], str | dict[str, Any] | Awaitable[str | dict[str, Any]]
]


def allowed_stat_numbers(stats: dict[str, Any]) -> set[float]:
    """Numbers computed from the source data that model explanations may repeat."""
    found: set[float] = set()

    def walk(value: Any) -> None:
        if isinstance(value, bool) or value is None:
            return
        if isinstance(value, (int, float)):
            found.add(float(value))
        elif isinstance(value, dict):
            for child in value.values():
                walk(child)
        elif isinstance(value, (list, tuple)):
            for child in value:
                walk(child)

    walk(stats)
    return found


async def analyze_run(
    stats: dict[str, Any],
    traces: list[dict[str, Any]],
    llm_callable: AnalysisCallable | None = None,
    *,
    max_attempts: int = 2,
) -> Analysis:
    """Analyze only supplied evidence; strict JSON/schema/grounding with bounded retries."""
    from agentcircuit.supervisor.grounding import validate_grounding

    if max_attempts < 1:
        raise ValueError("max_attempts must be at least one")
    if llm_callable is None:
        return deterministic_analysis(stats, traces)

    baseline = deterministic_analysis(stats, traces)
    payload = {
        "stats": stats,
        "traces": traces,
        "deterministic_action": baseline.recommended_action.type,
    }
    errors: list[str] = []
    for _ in range(max_attempts):
        request = {**payload, "grounding_errors": errors}
        result = llm_callable(request)
        if inspect.isawaitable(result):
            result = await result
        try:
            analysis = (
                Analysis.model_validate_json(result)
                if isinstance(result, str)
                else Analysis.model_validate(result)
            )
            grounded = validate_grounding(
                analysis, traces=traces, allowed_numbers=allowed_stat_numbers(stats)
            )
            if grounded.valid and analysis.recommended_action.type != (
                baseline.recommended_action.type
            ):
                errors = ["Recommendation conflicts with deterministic evidence policy"]
                continue
            if grounded.valid:
                return analysis
            errors = list(grounded.errors)
        except (ValueError, TypeError, json.JSONDecodeError) as exc:
            errors = [f"invalid analysis JSON or schema: {exc}"]
    # Unsafe or ungrounded model output never becomes an action.
    fallback = deterministic_analysis(stats, traces)
    return fallback.model_copy(
        update={
            "anomaly": "Model analysis rejected; holding for human review",
            "recommended_action": RecommendedAction(type="HOLD"),
            "risks": [*fallback.risks, *errors],
        }
    )
