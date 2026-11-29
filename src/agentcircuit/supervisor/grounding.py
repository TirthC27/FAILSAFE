"""Reject Supervisor output containing unknown traces or unsupported numbers."""

from __future__ import annotations

import re
from dataclasses import dataclass
from math import isclose
from typing import Any

from agentcircuit.supervisor.analyzer import Analysis


@dataclass(frozen=True, slots=True)
class GroundingResult:
    valid: bool
    errors: tuple[str, ...]


def validate_grounding(
    analysis: Analysis,
    *,
    traces: list[dict[str, Any]],
    allowed_numbers: set[float],
) -> GroundingResult:
    errors: list[str] = []
    variants = {str(trace["trace_id"]): trace.get("variant") for trace in traces}
    text = " ".join((analysis.anomaly, analysis.hypothesis, analysis.summary, *analysis.risks))
    cited = set(re.findall(r"\bT-[\w-]+", text, re.I))
    unknown = sorted((set(analysis.evidence_trace_ids) | cited) - variants.keys())
    if unknown:
        errors.append(f"unknown evidence trace ids: {', '.join(unknown)}")
    for variant, trace_id in re.findall(r"\b(v[12])\s+(?:trace\s+)?(T-[\w-]+)", text, re.I):
        if trace_id in variants and variants[trace_id] != variant.lower():
            errors.append(f"Trace {trace_id} is assigned to a different variant")
    summary = re.sub(r"\bT-[\w-]+", "", analysis.summary, flags=re.I)
    quoted_numbers = {
        float(value.replace(",", "")) / (100 if pct else 1)
        for value, pct in re.findall(
            r"(?<![\w.])([+-]?\d[\d,]*(?:\.\d+)?(?:[eE][+-]?\d+)?)(%?)", summary
        )
    }
    unsupported = sorted(
        n for n in quoted_numbers if not any(isclose(n, a, abs_tol=1e-6) for a in allowed_numbers)
    )
    if unsupported:
        errors.append(f"summary contains unsupported numbers: {unsupported}")
    return GroundingResult(not errors, tuple(errors))
