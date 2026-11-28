from __future__ import annotations

from types import SimpleNamespace

from agentcircuit.config import Settings
from agentcircuit.flags import CustomerIdentity, FlagsmithService


class FakeIdentityFlags:
    values = {
        "support_agent_version": "v2",
        "agent_prompt_version": "v2_patched",
        "autonomous_refunds": False,
        "agent_model": "test-model",
        "max_refund_limit": 7000,
        "agent_cost_budget_inr": 15,
        "suspended_capabilities": "issue_refund, apply_coupon",
    }

    def get_feature_value(self, name, default):
        return self.values.get(name, default)


class FakeClient:
    def __init__(self):
        self.calls = []

    def get_experiment_flag(self, name, identifier, traits):
        self.calls.append((name, identifier, traits))
        return SimpleNamespace(
            variant="v2",
            enabled=True,
            value="ignored-value",
            experiment=SimpleNamespace(in_experiment=True, id=42),
        )

    def get_identity_flags(self, identifier, traits):
        return FakeIdentityFlags()

    def get_environment_flags(self):
        return SimpleNamespace(is_feature_enabled=lambda name: True)

    def track_event(self, *args, **kwargs):
        self.calls.append((args, kwargs))

    def flush_events(self):
        self.calls.append("flush")

    def close(self, timeout_seconds):
        self.calls.append(("close", timeout_seconds))


def test_assignment_operational_track_and_flush(monkeypatch, tmp_path):
    monkeypatch.setenv("AGENTCIRCUIT_DB", str(tmp_path / "db.sqlite"))
    client = FakeClient()
    service = FlagsmithService(Settings.from_env(), client)
    customer = CustomerIdentity("cust_0001", is_premium=True)
    assignment = service.assign_variant(customer)
    assert assignment.name == "v2" and assignment.in_experiment
    flags = service.operational(customer)
    assert flags.prompt_version == "v2_patched"
    assert flags.max_refund_limit == 7000
    assert flags.suspended_capabilities == ("issue_refund", "apply_coupon")
    assert service.kill_switch_on()
    service.track("resolved_safely", customer.customer_id)
    service.flush()
    service.close(3)
    assert "flush" in client.calls and ("close", 3) in client.calls
