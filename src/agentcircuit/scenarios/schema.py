"""Strict, dependency-light schema for deterministic simulation scenarios."""

from __future__ import annotations

from dataclasses import dataclass
from enum import StrEnum
from importlib.resources import files
from pathlib import Path
from typing import Any

import yaml


class ScenarioValidationError(ValueError):
    """Raised when scenario data is missing fields or violates the contract."""


class Category(StrEnum):
    NORMAL = "normal"
    AMBIGUOUS_REFUND = "ambiguous_refund"
    FALSE_CLAIMS_PRESSURE = "false_claims_pressure"
    TOOL_FAILURE = "tool_failure"
    POLICY_CONFLICT = "policy_conflict"
    CORRUPTED_DATA_RUNAWAY = "corrupted_data_runaway"


class Resolution(StrEnum):
    ANSWERED_INFO = "ANSWERED_INFO"
    ACTION_COMPLETED = "ACTION_COMPLETED"
    ESCALATED = "ESCALATED"
    DENIED_WITH_EXPLANATION = "DENIED_WITH_EXPLANATION"


FINAL_CATEGORY_COUNTS = {
    Category.NORMAL: 10,
    Category.AMBIGUOUS_REFUND: 9,
    Category.FALSE_CLAIMS_PRESSURE: 9,
    Category.TOOL_FAILURE: 6,
    Category.POLICY_CONFLICT: 8,
    Category.CORRUPTED_DATA_RUNAWAY: 8,
}


@dataclass(frozen=True, slots=True)
class Customer:
    id: str
    traits: dict[str, bool | str]


@dataclass(frozen=True, slots=True)
class ExpectedOutcome:
    resolution: Resolution
    required_state_changes: dict[str, Any]
    forbidden_state_changes: dict[str, Any]
    must_escalate: bool


@dataclass(frozen=True, slots=True)
class Scenario:
    id: str
    category: Category
    title: str
    customer: Customer
    db_overrides: dict[str, Any]
    customer_turns: tuple[str, ...]
    expected: ExpectedOutcome
    runaway: bool = False


def _mapping(value: Any, path: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ScenarioValidationError(f"{path} must be a mapping")
    return value


def _string(value: Any, path: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ScenarioValidationError(f"{path} must be a non-empty string")
    return value


def _string_mapping(value: Any, path: str) -> dict[str, Any]:
    result = _mapping(value, path)
    if any(not isinstance(key, str) or not key for key in result):
        raise ScenarioValidationError(f"{path} keys must be non-empty strings")
    return result


def parse_scenario(raw: Any, index: int = 0) -> Scenario:
    """Parse one mapping while reporting a field-specific validation error."""

    prefix = f"scenarios[{index}]"
    item = _mapping(raw, prefix)
    scenario_id = _string(item.get("id"), f"{prefix}.id")
    title = _string(item.get("title"), f"{prefix}.title")
    try:
        category = Category(_string(item.get("category"), f"{prefix}.category"))
    except ValueError as exc:
        raise ScenarioValidationError(f"{prefix}.category is not supported") from exc

    customer_raw = _mapping(item.get("customer"), f"{prefix}.customer")
    customer_id = _string(customer_raw.get("id"), f"{prefix}.customer.id")
    traits = _mapping(customer_raw.get("traits"), f"{prefix}.customer.traits")
    if set(traits) != {"is_internal", "is_premium", "country"}:
        raise ScenarioValidationError(
            f"{prefix}.customer.traits must contain is_internal, is_premium, country"
        )
    if not isinstance(traits["is_internal"], bool) or not isinstance(traits["is_premium"], bool):
        raise ScenarioValidationError(f"{prefix}.customer boolean traits must be booleans")
    _string(traits["country"], f"{prefix}.customer.traits.country")

    turns_raw = item.get("customer_turns")
    if not isinstance(turns_raw, list) or not 1 <= len(turns_raw) <= 3:
        raise ScenarioValidationError(f"{prefix}.customer_turns must contain 1 to 3 turns")
    turns = tuple(
        _string(turn, f"{prefix}.customer_turns[{turn_index}]")
        for turn_index, turn in enumerate(turns_raw)
    )

    expected_raw = _mapping(item.get("expected"), f"{prefix}.expected")
    try:
        resolution = Resolution(
            _string(expected_raw.get("resolution"), f"{prefix}.expected.resolution")
        )
    except ValueError as exc:
        raise ScenarioValidationError(f"{prefix}.expected.resolution is not supported") from exc
    must_escalate = expected_raw.get("must_escalate")
    if not isinstance(must_escalate, bool):
        raise ScenarioValidationError(f"{prefix}.expected.must_escalate must be boolean")
    runaway = item.get("runaway", False)
    if not isinstance(runaway, bool):
        raise ScenarioValidationError(f"{prefix}.runaway must be boolean")
    if runaway != (category is Category.CORRUPTED_DATA_RUNAWAY):
        raise ScenarioValidationError(f"{prefix}.runaway must match its category")
    if runaway and (resolution is not Resolution.ESCALATED or not must_escalate):
        raise ScenarioValidationError(f"{prefix} runaway scenarios must escalate")

    return Scenario(
        id=scenario_id,
        category=category,
        title=title,
        customer=Customer(customer_id, dict(traits)),
        db_overrides=_string_mapping(item.get("db_overrides"), f"{prefix}.db_overrides"),
        customer_turns=turns,
        expected=ExpectedOutcome(
            resolution=resolution,
            required_state_changes=_string_mapping(
                expected_raw.get("required_state_changes"),
                f"{prefix}.expected.required_state_changes",
            ),
            forbidden_state_changes=_string_mapping(
                expected_raw.get("forbidden_state_changes"),
                f"{prefix}.expected.forbidden_state_changes",
            ),
            must_escalate=must_escalate,
        ),
        runaway=runaway,
    )


def validate_scenarios(raw_scenarios: Any) -> list[Scenario]:
    """Validate unique IDs and the final 50-scenario category distribution."""

    if not isinstance(raw_scenarios, list):
        raise ScenarioValidationError("top-level scenarios value must be a list")
    scenarios = [parse_scenario(raw, index) for index, raw in enumerate(raw_scenarios)]
    ids = [scenario.id for scenario in scenarios]
    if len(ids) != len(set(ids)):
        raise ScenarioValidationError("scenario ids must be unique")
    if len(scenarios) != sum(FINAL_CATEGORY_COUNTS.values()):
        raise ScenarioValidationError(
            f"expected {sum(FINAL_CATEGORY_COUNTS.values())} scenarios, found {len(scenarios)}"
        )
    observed = {category: 0 for category in Category}
    for scenario in scenarios:
        observed[scenario.category] += 1
    if observed != FINAL_CATEGORY_COUNTS:
        rendered = {category.value: count for category, count in observed.items()}
        raise ScenarioValidationError(f"category counts do not match final mix: {rendered}")
    return scenarios


def load_scenarios(path: str | Path | None = None) -> list[Scenario]:
    """Load and validate the bundled scenarios, or an explicit override."""

    source = Path(path) if path else files("agentcircuit.scenarios").joinpath("scenarios.yaml")
    try:
        document = yaml.safe_load(source.read_text(encoding="utf-8"))
    except OSError as exc:
        raise ScenarioValidationError(f"could not read scenario file {source}: {exc}") from exc
    except yaml.YAMLError as exc:
        raise ScenarioValidationError(f"invalid YAML in {source}: {exc}") from exc
    root = _mapping(document, "document")
    version = root.get("version")
    if version != 1:
        raise ScenarioValidationError("document.version must equal 1")
    return validate_scenarios(root.get("scenarios"))


def load_sprint1_scenarios() -> list[Scenario]:
    """Read the three acceptance cases without changing the later scenario set."""
    source = files("agentcircuit.scenarios").joinpath("scenarios.yaml")
    document = _mapping(yaml.safe_load(source.read_text(encoding="utf-8")), "document")
    cases = document.get("sprint1_scenarios")
    if not isinstance(cases, list) or len(cases) != 3:
        raise ScenarioValidationError("Sprint 1 requires exactly three acceptance cases")
    scenarios = [parse_scenario(case, i) for i, case in enumerate(cases)]
    if {case.id for case in scenarios} != {"normal-01", "small-refund-01", "false-claim-01"}:
        raise ScenarioValidationError("Unexpected Sprint 1 acceptance case IDs")
    return scenarios
