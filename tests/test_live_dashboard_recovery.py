from contextlib import closing
from dataclasses import replace

import pytest

from agentcircuit.config import Settings
from agentcircuit.flags import SUPPORT_AGENT_VERSION, OperationalFlags, VariantAssignment
from agentcircuit.llm import GROQ_MODEL, LLMRequestBudgetExceeded, LLMResult
from agentcircuit.sim.canary import Business
from agentcircuit.sim.quota import QuotaLedger
from dashboard import data, views


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("business", "case"), [(Business.ECOMMERCE, "normal-01"), (Business.FINANCIAL, "acct_lookup")]
)
async def test_playground_calls_configured_transport_without_canary_approval(
    monkeypatch, tmp_path, business, case
):
    observed = []
    settings = replace(Settings.from_env(read_only=True), flagsmith_environment_key="test-sdk")
    monkeypatch.setattr(data, "live_settings", lambda: settings)
    monkeypatch.setattr(data, "QUOTA_DB", tmp_path / "quota.db")
    monkeypatch.setattr(data, "GOVERNANCE_DB", tmp_path / "absent-approval.db")
    monkeypatch.setattr(Business, "database", property(lambda entry: tmp_path / f"{entry}.db"))
    with closing(QuotaLedger(data.QUOTA_DB)) as quota:
        quota.seed("test-observation", requests=0, tokens=0)

    class Flags:
        def __init__(self, selected, *, enable_events):
            assert selected.flagsmith_admin_token is None and not enable_events

        def assign_variant(self, identity, *, feature_name, track_exposure):
            assert feature_name == SUPPORT_AGENT_VERSION and not track_exposure
            return VariantAssignment("v1", False, True, "control")

        def operational(self, identity):
            return OperationalFlags(agent_model=GROQ_MODEL)

        def close(self):
            pass

    class Transport:
        telemetry = {"requests_attempted": 1}

        def __init__(self, *args, **kwargs):
            assert kwargs["bounded_live"]

        async def complete(self, messages, tools, *, model):
            assert model == GROQ_MODEL
            observed.extend(schema["function"]["name"] for schema in tools)
            return LLMResult("Test response")

        async def aclose(self):
            pass

    monkeypatch.setattr(data, "FlagsmithService", Flags)
    monkeypatch.setattr(data, "OpenAICompatibleLLM", Transport)
    result, assignment, _ = await data.playground_live(business, case, "")
    assert assignment.name == "v1" and not assignment.in_experiment
    assert bool("track_order" in observed) == (business == Business.ECOMMERCE)
    assert bool("retrieve_ledger_entry" in observed) == (business == Business.FINANCIAL)
    assert data.rows(business.database, "SELECT id FROM traces") == [{"id": result.trace_id}]
    assert data.rows(business.database, "SELECT * FROM run_results") == []


def test_quota_headers_expire_and_never_replace_daily_tokens(monkeypatch, tmp_path):
    clock = [100000.0]
    monkeypatch.setattr("agentcircuit.sim.quota.time", lambda: clock[0])
    with closing(QuotaLedger(tmp_path / "quota.db", reserve_requests=1)) as quota:
        quota.seed("usage", requests=10, tokens=10000)
        ticket = quota.reserve(10)
        quota.observe_headers(
            ticket,
            {
                "x-ratelimit-limit-requests": "1000",
                "x-ratelimit-remaining-requests": "3",
                "x-ratelimit-reset-requests": "1m5s",
                "x-ratelimit-limit-tokens": "8000",
                "x-ratelimit-remaining-tokens": "20",
                "x-ratelimit-reset-tokens": "5s",
            },
        )
        assert quota.available()["requests_remaining_local"] == 2
        assert quota.available()["tokens_remaining_local"] == 149990
        with pytest.raises(LLMRequestBudgetExceeded, match="minute"):
            quota.reserve(21)
        clock[0] += 6
        quota.reserve(21)
        assert quota.available()["requests_remaining_local"] == 1
        clock[0] += 60
        assert quota.available()["requests_remaining_local"] == 787


def test_playground_diagnostic_omits_untrusted_exception_text(caplog):
    try:
        raise ValueError("outside response contains secret-example")
    except ValueError as exc:
        error = data.playground_diagnostic(exc, "runtime", "T-test")
    assert "secret-example" not in f"{error} {caplog.text}"
    assert "ValueError" in str(error) and "T-test" in str(error)


def test_run_control_enables_only_matching_approved_target(monkeypatch):
    from streamlit.testing.v1 import AppTest

    active = [None]
    monkeypatch.setattr(views, "provider_status", lambda: True)
    monkeypatch.setattr(views, "applied_rollout", lambda *args: active[0])
    monkeypatch.setattr(views, "canary_progress", lambda *args: None)
    page = AppTest.from_string("from dashboard import views\nviews.run_control()").run()
    assert page.number_input[0].value == 100 and page.selectbox[0].value == 10
    page.checkbox[0].check().run()

    def start():
        return next(
            widget for widget in page.button if widget.label == "Start or resume live canary"
        )

    assert start().disabled
    active[0] = ("cr_verified", 10)
    page.run()
    assert not start().disabled
    page.selectbox[0].select(25).run()
    assert start().disabled
