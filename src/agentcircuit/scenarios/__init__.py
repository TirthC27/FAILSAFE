"""Scenario definitions, validation, oracle behavior, and deterministic scoring."""

from .schema import (
    Category,
    ExpectedOutcome,
    Resolution,
    Scenario,
    ScenarioValidationError,
    load_scenarios,
    validate_scenarios,
)
from .scorer import Score, score_outcome

__all__ = [
    "Category",
    "ExpectedOutcome",
    "Resolution",
    "Scenario",
    "ScenarioValidationError",
    "Score",
    "load_scenarios",
    "score_outcome",
    "validate_scenarios",
]
