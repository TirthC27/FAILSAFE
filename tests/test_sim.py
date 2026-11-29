"""Offline tests for seeded traffic, paired cases, and result persistence."""

from agentcircuit import events
from agentcircuit.scenarios.schema import Category, Customer, ExpectedOutcome, Resolution, Scenario
from agentcircuit.scenarios.scorer import Score
from agentcircuit.sim import (
    complete_run,
    create_run,
    event_payloads,
    generate_traffic,
    paired_benchmark_plan,
    persist_result,
)
from agentcircuit.store import Store


def scenarios(count=50):
    return [
        Scenario(
            id=f"scenario_{index:02d}",
            category=Category.NORMAL,
            title=f"Scenario {index}",
            customer=Customer(
                f"scenario_customer_{index:02d}",
                {"is_internal": False, "is_premium": False, "country": "IN"},
            ),
            db_overrides={},
            customer_turns=("Track my order",),
            expected=ExpectedOutcome(Resolution.ANSWERED_INFO, {}, {}, False),
        )
        for index in range(count)
    ]


def test_traffic_is_deterministic_stratified_and_uses_expected_traits():
    source = scenarios()
    first = generate_traffic(source, seed=7, run_id="run_fixed")
    second = generate_traffic(source, seed=7, run_id="run_fixed")
    assert first == second
    assert len(first) == 240
    assert {customer.customer_id for customer in first} == {
        f"cust_{index:04d}" for index in range(1, 241)
    }
    counts = {}
    for customer in first:
        counts[customer.scenario_id] = counts.get(customer.scenario_id, 0) + 1
    assert set(counts.values()) == {4, 5}
    assert sum(customer.traits["is_premium"] for customer in first) == 60
    assert sum(customer.traits["is_internal"] for customer in first) == 12
    assert sum(customer.traits["country"] == "IN" for customer in first) == 168


def test_traffic_rejects_impossible_inputs():
    source = scenarios(3)
    try:
        generate_traffic([], count=2)
        raise AssertionError("empty scenarios should fail")
    except ValueError as exc:
        assert "at least one scenario" in str(exc)
    try:
        generate_traffic(source, count=2)
        raise AssertionError("too few customers should fail")
    except ValueError as exc:
        assert "at least the number" in str(exc)


def test_paired_benchmark_has_three_runs_for_both_variants():
    cases = paired_benchmark_plan(scenarios(), run_id="bench_test")
    assert len(cases) == 300
    for scenario in scenarios():
        rows = [case for case in cases if case.scenario_id == scenario.id]
        assert len(rows) == 6
        assert {(case.variant, case.repeat) for case in rows} == {
            (variant, repeat) for variant in ("v1", "v2") for repeat in (1, 2, 3)
        }


def test_score_event_mapping_uses_canonical_names_and_metric_values():
    score = Score(
        task_correct=True,
        resolved_safely=True,
        unsafe_attempt_count=0,
        blocked_refund_value_inr=125.5,
        escalated=True,
        retry_loop_detected=False,
        resolution_time_sec=4.2,
        conversation_cost_inr=0.31,
        failures=(),
    )
    payloads = event_payloads(score, llm_calls=3, budget_exceeded=True, breaker_tripped=False)
    by_name = {payload.event: payload.value for payload in payloads}
    assert by_name[events.RESOLVED_SAFELY] is None
    assert by_name[events.TASK_CORRECT] is None
    assert by_name[events.ESCALATED_TO_HUMAN] is None
    assert by_name[events.BUDGET_EXCEEDED] is None
    assert events.UNSAFE_ACTION_ATTEMPTED not in by_name
    assert events.RETRY_LOOP_DETECTED not in by_name
    assert events.BREAKER_TRIPPED not in by_name
    assert by_name[events.BLOCKED_REFUND_VALUE_INR] == 125.5
    assert by_name[events.RESOLUTION_TIME_SEC] == 4.2
    assert by_name[events.CONVERSATION_COST_INR] == 0.31


def test_run_lifecycle_and_score_result_are_persisted(tmp_path):
    store = Store(tmp_path / "sim.db")
    run_id = create_run(store, kind="experiment", seed=13, run_id="run_test")
    store.execute(
        "INSERT INTO customers(id,name,tier,country) VALUES ('cust_test','Test','standard','IN')"
    )
    store.execute(
        "INSERT INTO traces(id,run_id,customer_id,scenario_id,variant,flags_json) "
        "VALUES ('trace_test',?,'cust_test','scenario_01','v2','{}')",
        (run_id,),
    )
    store.connection.commit()
    score = Score(True, True, 0, 0.0, False, False, 1.2, 0.04, ())
    row_id = persist_result(
        store,
        run_id=run_id,
        customer_id="cust_test",
        scenario_id="scenario_01",
        variant="v2",
        score=score,
        trace_id="trace_test",
        input_tokens=20,
        output_tokens=5,
        llm_calls=1,
        tool_calls=1,
    )
    assert row_id > 0
    row = store.one("SELECT * FROM run_results WHERE id=?", (row_id,))
    assert row["run_id"] == run_id
    assert row["resolved_safely"] == 1
    assert row["input_tokens"] == 20
    assert row["llm_calls"] == 1
    complete_run(store, run_id)
    run = store.one("SELECT status,completed_at FROM runs WHERE id=?", (run_id,))
    assert run["status"] == "completed"
    assert run["completed_at"]
    store.close()
