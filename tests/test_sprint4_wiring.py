from __future__ import annotations

from types import SimpleNamespace

import pytest

from agentcircuit.flags import CustomerIdentity, FlagsmithService
from agentcircuit.store import Store
from failsafe.config import Settings
from scripts.flag_demo import FixtureSDK, offline, trace


@pytest.mark.asyncio
async def test_flag_matrix_drives_the_real_runtime(tmp_path):
    data = await offline(tmp_path / "matrix.db")
    assert [r["variant"] for r in data["support_agent_version"]] == ["v1", "v2"]
    assert [r["patched_prompt"] for r in data["agent_prompt_version"]] == [False, True]
    assert [r["selected_model"] for r in data["agent_model"]] == [
        "fixture-default",
        "fixture-alternative",
    ]
    assert data["autonomous_refunds"][1]["decisions"][-1] == "APPROVAL_REQUIRED"
    assert data["agent_kill_switch"][1]["decisions"][-1] == "KILL_SWITCH_ON"
    assert [r["refund"] for r in data["max_refund_limit"]] == [0, 6000]
    assert data["agent_cost_budget_inr"][1]["decisions"][-1] == "BUDGET_EXCEEDED"
    a, b = data["agent_cost_budget_inr"]
    assert b["llm_calls"] < a["llm_calls"]
    assert data["suspended_capabilities"][1]["decisions"][-1] == "CAPABILITY_SUSPENDED"
    assert data["segments"]["internal"]["exposure_calls"] == 0
    assert [data["segments"][key]["refund"] for key in ("standard", "premium")] == [0, 6000]


@pytest.mark.asyncio
async def test_inflight_suspension_respects_ttl_without_changing_snapshot(tmp_path, monkeypatch):
    clock = [0.0]
    monkeypatch.setattr(
        "agentcircuit.flags.time",
        SimpleNamespace(monotonic=lambda: clock[0]),
    )
    settings = Settings.from_env()
    sdk = FixtureSDK({})
    service = FlagsmithService(settings, sdk)
    store = Store(tmp_path / "inflight.db")
    try:

        async def activate():
            sdk.values["suspended_capabilities"] = "issue_refund"
            clock[0] = 1.99
            assert service.live_safety()[1] == ()
            clock[0] = 2.0

        result = await trace(
            store,
            settings,
            service,
            CustomerIdentity("internal", is_internal=True),
            amount=499,
            before_refund=activate,
        )
        assert result["snapshot"]["suspended_capabilities"] == []
        assert result["decisions"][-1] == "CAPABILITY_SUSPENDED"
        assert result["refund"] == 0 and result["escalated"]
    finally:
        store.close()


@pytest.mark.asyncio
async def test_safety_refresh_failure_prevents_commerce_mutations(tmp_path):
    class BrokenSDK(FixtureSDK):
        def get_environment_flags(self):
            raise TimeoutError

    settings = Settings.from_env()
    store = Store(tmp_path / "fail-closed.db")
    try:
        result = await trace(
            store,
            settings,
            FlagsmithService(settings, BrokenSDK({})),
            CustomerIdentity("internal", is_internal=True),
            amount=499,
        )
        assert result["refund"] == 0 and result["escalated"]
        assert result["decisions"][-1] == "CAPABILITY_SUSPENDED"
    finally:
        store.close()
