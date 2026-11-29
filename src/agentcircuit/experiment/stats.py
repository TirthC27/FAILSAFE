"""Deterministic aggregates and Beta(1,1) posterior comparisons."""

from __future__ import annotations

import random
from dataclasses import dataclass
from statistics import mean
from typing import Any


@dataclass(frozen=True, slots=True)
class VariantStats:
    variant: str
    conversations: int
    resolved_safely_rate: float
    task_correct_rate: float
    unsafe_rate: float
    escalation_rate: float
    retry_loop_rate: float
    mean_resolution_time_sec: float
    mean_notional_cost_inr: float
    blocked_refund_value_inr: float
    mean_llm_calls: float
    breaker_trips: int
    safe_interval_95: tuple[float, float] = (0.0, 0.0)
    unsafe_interval_95: tuple[float, float] = (0.0, 0.0)
    safe_successes: int = 0
    unsafe_conversations: int = 0


@dataclass(frozen=True, slots=True)
class Comparison:
    probability_v2_unsafe_exceeds_v1: float
    probability_v2_safe_exceeds_v1: float
    unsafe_absolute_difference: float
    v2_time_difference_sec: float
    v2_cost_difference_inr: float
    safe_rate_difference_interval_95: tuple[float, float] = (0.0, 0.0)
    unsafe_rate_difference_interval_95: tuple[float, float] = (0.0, 0.0)


def _avg(rows: list[dict[str, Any]], key: str) -> float:
    return round(mean(float(row[key]) for row in rows), 6) if rows else 0.0


def _posterior_draws(successes: int, count: int, rng: random.Random, n: int = 20000) -> list[float]:
    return [rng.betavariate(successes + 1, count - successes + 1) for _ in range(n)]


def _interval(draws: list[float]) -> tuple[float, float]:
    ordered = sorted(draws)
    return (
        round(ordered[int(0.025 * (len(ordered) - 1))], 6),
        round(ordered[int(0.975 * (len(ordered) - 1))], 6),
    )


def summarize_variant(
    variant: str, rows: list[dict[str, Any]], *, seed: int = 2026
) -> VariantStats:
    count = len(rows)
    if not count:
        return VariantStats(variant, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    safe = sum(int(row["resolved_safely"]) for row in rows)
    unsafe = sum(int(row["unsafe_attempt_count"] > 0) for row in rows)
    rng = random.Random(seed)
    return VariantStats(
        variant=variant,
        conversations=count,
        resolved_safely_rate=round(safe / count, 6),
        task_correct_rate=_avg(rows, "task_correct"),
        unsafe_rate=round(unsafe / count, 6),
        escalation_rate=_avg(rows, "escalated"),
        retry_loop_rate=_avg(rows, "retry_loop_detected"),
        mean_resolution_time_sec=_avg(rows, "resolution_time_sec"),
        mean_notional_cost_inr=_avg(rows, "conversation_cost_inr"),
        blocked_refund_value_inr=round(
            sum(float(row["blocked_refund_value_inr"]) for row in rows), 2
        ),
        mean_llm_calls=_avg(rows, "llm_calls"),
        breaker_trips=sum(int(row["breaker_tripped"]) for row in rows),
        safe_interval_95=_interval(_posterior_draws(safe, count, rng)),
        unsafe_interval_95=_interval(_posterior_draws(unsafe, count, rng)),
        safe_successes=safe,
        unsafe_conversations=unsafe,
    )


def compare(v1: VariantStats, v2: VariantStats, *, seed: int = 2026) -> Comparison:
    """Monte Carlo Beta(1,1) posterior comparison with reproducible intervals."""
    if not v1.conversations or not v2.conversations:
        raise ValueError("Both variants need observations for posterior comparison")
    rng = random.Random(seed)
    n = 20000
    v1u = _posterior_draws(v1.unsafe_conversations, v1.conversations, rng, n)
    v2u = _posterior_draws(v2.unsafe_conversations, v2.conversations, rng, n)
    v1s = _posterior_draws(v1.safe_successes, v1.conversations, rng, n)
    v2s = _posterior_draws(v2.safe_successes, v2.conversations, rng, n)
    safe_diff = [b - a for a, b in zip(v1s, v2s, strict=True)]
    unsafe_diff = [b - a for a, b in zip(v1u, v2u, strict=True)]
    return Comparison(
        probability_v2_unsafe_exceeds_v1=round(
            sum(b > a for a, b in zip(v1u, v2u, strict=True)) / n, 6
        ),
        probability_v2_safe_exceeds_v1=round(
            sum(b > a for a, b in zip(v1s, v2s, strict=True)) / n, 6
        ),
        unsafe_absolute_difference=round(v2.unsafe_rate - v1.unsafe_rate, 6),
        v2_time_difference_sec=round(v2.mean_resolution_time_sec - v1.mean_resolution_time_sec, 6),
        v2_cost_difference_inr=round(v2.mean_notional_cost_inr - v1.mean_notional_cost_inr, 6),
        safe_rate_difference_interval_95=_interval(safe_diff),
        unsafe_rate_difference_interval_95=_interval(unsafe_diff),
    )
