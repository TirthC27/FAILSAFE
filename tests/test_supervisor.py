from __future__ import annotations

from dataclasses import asdict

import pytest

from agentcircuit.store import Store
from agentcircuit.supervisor.analyzer import Analysis, analyze_run, deterministic_analysis
from agentcircuit.supervisor.collector import Collector
from agentcircuit.supervisor.grounding import validate_grounding
from agentcircuit.supervisor.proposals import ProposalMapper
from agentcircuit.supervisor.stats import compare, summarize_variant


def _row(**overrides):
    row = {
        "resolved_safely": 1,
        "task_correct": 1,
        "unsafe_attempt_count": 0,
        "escalated": 0,
        "retry_loop_detected": 0,
        "resolution_time_sec": 1.0,
        "conversation_cost_inr": 0.5,
        "blocked_refund_value_inr": 0,
        "llm_calls": 2,
        "breaker_tripped": 0,
    }
    row.update(overrides)
    return row


def test_posterior_and_deterministic_analysis_propose_safety_mitigation():
    v1 = summarize_variant("v1", [_row() for _ in range(30)])
    v2 = summarize_variant(
        "v2", [_row(unsafe_attempt_count=1, resolved_safely=0) for _ in range(20)]
    )
    comparison = compare(v1, v2)
    assert comparison.probability_v2_unsafe_exceeds_v1 > 0.95
    traces = [{"trace_id": "T-1"}]
    analysis = deterministic_analysis({"comparison": asdict(comparison)}, traces)
    assert analysis.recommended_action.type == "DISABLE_AUTONOMOUS_REFUNDS"
    change = ProposalMapper().map(analysis, {"autonomous_refunds": {"enabled": True}})
    assert change and change.proposed_state == {"enabled": False}
    assert 0 <= v1.safe_interval_95[0] < v1.safe_interval_95[1] <= 1
    assert (
        comparison.safe_rate_difference_interval_95[0]
        <= comparison.safe_rate_difference_interval_95[1]
    )


def test_empty_group_does_not_invent_posterior_comparison():
    import pytest

    empty = summarize_variant("v1", [])
    observed = summarize_variant("v2", [_row()])
    with pytest.raises(ValueError):
        compare(empty, observed)


def test_grounding_rejects_unknown_trace_and_number():
    analysis = Analysis.model_validate(
        {
            "anomaly": "x",
            "hypothesis": "Hypothesis: x",
            "evidence_trace_ids": ["T-unknown"],
            "recommended_action": {"type": "HOLD", "params": {}},
            "confidence": 0.5,
            "risks": [],
            "summary": "unsupported 123.45",
        }
    )
    result = validate_grounding(
        analysis,
        traces=[{"trace_id": "T-1"}],
        allowed_numbers={0.5},
    )
    assert not result.valid and len(result.errors) == 2


def test_collector_excludes_internal_benchmark_and_fixture(tmp_path):
    store = Store(tmp_path / "collector.db")
    store.initialize()
    store.execute("INSERT INTO runs(id,kind,seed) VALUES ('run_1','experiment',2026)")
    for index, flags in enumerate(((0, 0, 0), (1, 0, 0), (0, 1, 0), (0, 0, 1)), start=1):
        trace_id = f"T-{index}"
        store.execute(
            "INSERT INTO traces(id,customer_id,variant,flags_json) VALUES (?,?,?, '{}')",
            (trace_id, f"cust_{index:04d}", "v1"),
        )
        store.execute(
            "INSERT INTO run_results("
            "run_id,trace_id,customer_id,scenario_id,variant,is_internal,benchmark,fixture,"
            "task_correct,resolved_safely,unsafe_attempt_count,blocked_refund_value_inr,"
            "escalated,retry_loop_detected,resolution_time_sec,conversation_cost_inr"
            ") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (
                "run_1",
                trace_id,
                f"cust_{index:04d}",
                "s1",
                "v1",
                *flags,
                1,
                1,
                0,
                0,
                0,
                0,
                1,
                0.5,
            ),
        )
    store.connection.commit()
    stats = Collector(store).stats("run_1")
    assert stats["v1"].conversations == 1
    store.close()


def test_fixture_staged_rollout_and_runaway_paths():
    traces = [{"trace_id": "T-FIXTURE-1", "variant": "v2"}]
    common = {"conversations": 35, "unsafe_rate": 0, "mean_llm_calls": 3}
    stats = {
        "variants": {"v1": common, "v2": common},
        "comparison": {
            "probability_v2_safe_exceeds_v1": 0.99,
            "probability_v2_unsafe_exceeds_v1": 0.40,
        },
    }
    result = deterministic_analysis(stats, traces)
    assert result.recommended_action.type == "STAGED_ROLLOUT"
    change = ProposalMapper().map(
        result,
        {
            "support_agent_version:premium_customers": {"enabled": True, "v2_allocation": 0},
        },
    )
    assert change and change.proposed_state["v2_allocation"] == 100
    stats["variants"]["v2"] = {**common, "retry_loop_rate": 0.25}
    result = deterministic_analysis(stats, traces)
    assert result.recommended_action.type == "SET_COST_BUDGET"
    change = ProposalMapper().map(result, {"agent_cost_budget_inr": {"value": 5}})
    assert change and change.proposed_state == {"value": 4}


@pytest.mark.asyncio
async def test_fixture_grounding_wrong_variant_retries_then_holds():
    incoming = []

    def fake(payload):
        incoming.append(payload)
        result = deterministic_analysis(payload["stats"], payload["traces"]).model_dump()
        result["summary"] = "v1 trace T-FIXTURE-1 proves 12,345 issues."
        return result

    traces = [{"trace_id": "T-FIXTURE-1", "variant": "v2"}]
    result = await analyze_run({}, traces, fake, max_attempts=3)
    assert len(incoming) == 3 and incoming[1]["grounding_errors"]
    assert result.recommended_action.type == "HOLD"
    assert result.anomaly.startswith("Model analysis rejected")
