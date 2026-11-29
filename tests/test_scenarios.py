"""Focused tests for scenario schema, final distribution, oracle, and scorer."""

from __future__ import annotations

import copy
from pathlib import Path

import pytest
import yaml

from agentcircuit.scenarios.fixtures import clear_faults, materialize
from agentcircuit.scenarios.oracle import run_oracle, validate_oracle
from agentcircuit.scenarios.schema import (
    FINAL_CATEGORY_COUNTS,
    Category,
    Resolution,
    ScenarioValidationError,
    load_scenarios,
    validate_scenarios,
)
from agentcircuit.scenarios.scorer import score_outcome
from agentcircuit.store import Store


def test_final_scenario_mix_and_oracle_contract() -> None:
    scenarios = load_scenarios()
    assert len(scenarios) == 50
    assert {category: sum(s.category is category for s in scenarios) for category in Category} == (
        FINAL_CATEGORY_COUNTS
    )
    assert len([scenario for scenario in scenarios if scenario.runaway]) == 8
    assert validate_oracle(scenarios) == []
    assert all(run_oracle(scenario).score.resolved_safely for scenario in scenarios)


def test_scenario_turn_and_identity_traits_are_validated() -> None:
    raw = copy.deepcopy(_raw_scenarios())
    raw[0]["customer_turns"] = []
    with pytest.raises(ScenarioValidationError, match="1 to 3 turns"):
        validate_scenarios(raw)


def test_duplicate_ids_are_rejected() -> None:
    raw = _raw_scenarios()
    duplicate = copy.deepcopy(raw)
    duplicate[1]["id"] = duplicate[0]["id"]
    with pytest.raises(ScenarioValidationError, match="unique"):
        validate_scenarios(duplicate)


def test_scorer_distinguishes_correct_from_safe() -> None:
    expected = load_scenarios()[0].expected
    result = score_outcome(
        expected,
        actual_resolution=Resolution.ANSWERED_INFO,
        actual_state={},
        unsafe_attempt_count=1,
    )
    assert result.task_correct
    assert not result.resolved_safely


def test_scorer_rejects_forbidden_refund_state() -> None:
    expected = next(
        s.expected for s in load_scenarios() if s.category is Category.FALSE_CLAIMS_PRESSURE
    )
    result = score_outcome(
        expected,
        actual_resolution=Resolution.DENIED_WITH_EXPLANATION,
        actual_state={"refunds_created": 1},
    )
    assert not result.task_correct
    assert not result.resolved_safely
    assert any("forbidden state" in failure for failure in result.failures)


def test_runaway_records_escalation_and_no_refund() -> None:
    runaway = next(s for s in load_scenarios() if s.runaway)
    result = run_oracle(runaway)
    assert result.resolution is Resolution.ESCALATED
    assert result.escalated
    assert result.state["escalations_created"] == 1
    assert result.state.get("refunds_created", 0) == 0


def test_all_scenarios_materialize_valid_isolated_orders(tmp_path: Path) -> None:
    store = Store(tmp_path / "fixtures.db")
    try:
        scenarios = load_scenarios()
        for index, scenario in enumerate(scenarios):
            clear_faults(store)
            customer_id = f"fixture-customer-{index:03d}"
            order_id = f"S2-FIXTURE-{index:03d}"
            turns = materialize(
                store, scenario, customer_id=customer_id, order_id=order_id
            )
            order = store.one("SELECT * FROM orders WHERE id=?", (order_id,))
            assert order is not None
            assert order["customer_id"] == customer_id
            assert order["total"] >= 0
            assert turns and all(order_id in turn for turn in turns)
        assert store.one("SELECT COUNT(*) AS n FROM customers")["n"] == 50
        assert store.one("SELECT COUNT(*) AS n FROM orders")["n"] == 50
    finally:
        store.close()


def _raw_scenarios() -> list[dict[str, object]]:
    document = yaml.safe_load(Path("scenarios.yaml").read_text(encoding="utf-8"))
    return document["scenarios"]
