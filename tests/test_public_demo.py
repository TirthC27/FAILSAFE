"""Anonymous demo requests cannot reach execution paths."""

from agentcircuit.sim.canary import Business
from dashboard import control_plane, public_demo, workspace


def test_public_demo_denies_mutating_actions(monkeypatch):
    monkeypatch.setenv("FAILSAFE_PUBLIC_DEMO", "1")
    for page, operation in (
        ("playground", "start"),
        ("benchmark", "resume"),
        ("flags", "read_remote"),
        ("flags", "stage_rollout"),
        ("flags", "start_canary"),
        ("supervisor", "analyze"),
    ):
        assert not public_demo.permits(page, {"operation": operation})
    assert public_demo.permits("ledger", {"operation": "verify"})
    assert not workspace.provider_ready()


def test_public_demo_command_handlers_stop_before_execution(monkeypatch):
    monkeypatch.setenv("FAILSAFE_PUBLIC_DEMO", "1")
    monkeypatch.setattr(
        workspace, "scoped_state", lambda *_: (_ for _ in ()).throw(AssertionError("state touched"))
    )
    workspace.perform("playground", Business.ECOMMERCE, {"operation": "start"})
    control_plane.perform("flags", Business.ECOMMERCE, {"operation": "read_remote"})
