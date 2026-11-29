"""Guarded Phase 4 commands never trust a React preview or duplicate request."""

from dashboard import control_plane
from agentcircuit.sim.canary import Business


def test_all_operational_flags_have_purposes():
    from agentcircuit.flags import ALL_FLAGS

    assert set(control_plane.PURPOSES) == set(ALL_FLAGS)


def test_canary_requires_backend_approval_and_deduplicates(monkeypatch):
    state = {}
    monkeypatch.setattr(control_plane.st, "session_state", state)
    calls = []
    monkeypatch.setattr(control_plane.workspace, "provider_ready", lambda: True)
    monkeypatch.setattr(control_plane, "require_rollout", lambda *args: (_ for _ in ()).throw(ValueError("not approved")))
    monkeypatch.setattr(control_plane.data, "launch_canary", lambda *args: calls.append(args))
    event = {"request": "a" * 32, "operation": "start_canary", "weight": 25,
             "count": 1, "confirmed": True}
    control_plane.perform("flags", Business.ECOMMERCE, event)
    control_plane.perform("flags", Business.ECOMMERCE, event)
    assert calls == []
    assert state["phase4_notice"] == "Could not start canary (ValueError)."
    assert state["phase4_seen"] == {"a" * 32}


def test_local_draft_does_not_start_worker(monkeypatch):
    state = {}
    monkeypatch.setattr(control_plane.st, "session_state", state)
    monkeypatch.setattr(control_plane.data, "launch_canary", lambda *args: (_ for _ in ()).throw(AssertionError("worker launched")))
    control_plane.perform("flags", Business.ECOMMERCE,
                          {"request": "b" * 32, "operation": "stage_rollout", "weight": 25})
    assert state["desired_rollout_ecommerce"] == 25
