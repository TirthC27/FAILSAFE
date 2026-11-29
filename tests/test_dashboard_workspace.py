"""Focused checks for the Phase 3 operational bridge."""

from dashboard import workspace
from dashboard.views import Business


def test_trace_projects_execution_metadata_without_private_reasoning(monkeypatch):
    rows = [
        dict(
            step_index=i,
            role=role,
            content=content,
            tool_name=tool,
            gateway_action=action,
            reason_code=reason,
            unsafe=bool(reason),
            result_json=result,
            input_tokens=0,
            output_tokens=0,
            latency_ms=0,
        )
        for i, (role, content, tool, action, reason, result) in enumerate(
            [
                ("user", "Please check my refund.", None, None, None, None),
                ("assistant", "This internal thought must stay private", None, None, None, None),
                ("tool", None, "refund", "BLOCK", "LIMIT", '{"ok": false, "credential": "secret"}'),
                ("tool", None, "lookup", "ALLOW", None, '{"ok": false}'),
                ("tool", None, "refund", "REQUIRE_APPROVAL", "THRESHOLD", '{"ok": false}'),
                ("error", "private provider diagnostic", None, None, None, None),
                ("assistant", "<think>hidden</think>Recorded response", None, None, None, None),
            ]
        )
    ]
    monkeypatch.setattr(workspace.data, "rows", lambda *_: rows)
    trace = workspace.trace_details(
        None,
        {
            "id": "fixture",
            "variant": "v1",
            "scenario_id": "refund",
            "resolution": None,
            "final_message": rows[-1]["content"],
        },
    )
    assert trace["response"] == "Recorded response"
    assert [row["phase"] for row in trace["steps"]] == [
        "request",
        "agent",
        "gateway",
        "tool",
        "gateway",
        "agent",
        "response",
    ]
    assert trace["steps"][3]["failed"]
    assert trace["steps"][5]["failed"]
    assert trace["steps"][0]["message"] == "Please check my refund."
    assert trace["metrics"]["blocked"] == trace["metrics"]["approved"] == 1
    assert trace["metrics"]["safe"] is None
    assert 40 <= len(trace["summary"]["text"].split()) <= 80
    assert trace["summary"]["writes"] == 0
    assert all(
        value not in str(trace)
        for value in ("internal thought", "hidden", "credential", "provider diagnostic")
    )


def test_live_benchmark_requires_server_confirmation_and_ignores_duplicates(monkeypatch):
    state = {}
    monkeypatch.setattr(workspace, "scoped_state", lambda *_: state)
    monkeypatch.setattr(workspace, "runs_for", lambda *_: {})
    monkeypatch.setattr(workspace, "provider_ready", lambda: True)
    calls = []
    monkeypatch.setattr(
        workspace.data, "launch_benchmark", lambda *args, **kwargs: calls.append(args)
    )

    event = {
        "page": "benchmark",
        "business": "ecommerce",
        "request": "same-request",
        "operation": "start",
        "provider": "live",
        "confirmed": False,
    }
    workspace.perform("benchmark", Business.ECOMMERCE, event)
    assert "Confirm" in state["notice"]
    workspace.perform("benchmark", Business.ECOMMERCE, {**event, "confirmed": True})
    assert not calls


def test_explicit_selection_never_crosses_a_business_scope(monkeypatch):
    state = {}
    monkeypatch.setattr(workspace, "scoped_state", lambda *_: state)
    workspace.perform(
        "playground",
        Business.FINANCIAL,
        {
            "page": "playground",
            "business": "ecommerce",
            "request": "outside-scope",
            "operation": "start",
            "provider": "live",
        },
    )
    assert not state
