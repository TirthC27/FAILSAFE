from argparse import Namespace
from contextlib import closing
from dataclasses import replace

import pytest

from agentcircuit.config import Settings
from agentcircuit.llm import GROQ_BASE_URL, GROQ_MODEL, HMS_BASE_URL, LLMResult, ToolRequest
from agentcircuit.sim import runner
from agentcircuit.sim.benchmark import benchmark_scenarios
from agentcircuit.sim.canary import Business
from agentcircuit.sim.quota import QuotaLedger
from dashboard import data, views


@pytest.mark.asyncio
async def test_playground_custom_refund_without_id_asks_for_it_in_both_arms(tmp_path):
    database = tmp_path / "playground.db"
    report = await runner.execute(
        Namespace(
            mode="benchmark", purpose="playground", business=Business.ECOMMERCE,
            live=False, database=database, quota_ledger=tmp_path / "quota.db",
            experiment_id=None, n=None, scenario_ids=["false-claim-01"],
            variant=None, message="i didnt receive my refund", run_id="play_missing_id",
            resume=False, seed=2026, stop_after=None,
        )
    )
    assert report["completed"] == 2
    records = data.rows(
        database,
        "SELECT variant,final_message FROM traces ORDER BY variant",
    )
    assert [row["variant"] for row in records] == ["v1", "v2"]
    assert all("order ID" in row["final_message"] for row in records)
    assert data.rows(database, "SELECT * FROM gateway_audit") == []


@pytest.mark.asyncio
async def test_groq_pair_same_input_independent_state_and_resume(tmp_path, monkeypatch):
    business = Business.FINANCIAL
    database = tmp_path / "pair.db"
    quota = tmp_path / "quota.db"
    with closing(QuotaLedger(quota)) as ledger:
        ledger.seed("operator observation", requests=0, tokens=0)
    calls = []
    observations = []
    settings = replace(
        Settings.from_env(read_only=True),
        llm_base_url=GROQ_BASE_URL,
        llm_model=GROQ_MODEL,
        llm_max_concurrency=1,
        flagsmith_api_url="https://edge.api.flagsmith.com/api/v1/",
    )
    monkeypatch.setattr(runner, "live_settings", lambda: settings)

    def forbidden_flags(*args, **kwargs):
        pytest.fail("A paired run must not create a Flagsmith client")

    monkeypatch.setattr(runner, "FlagsmithService", forbidden_flags)

    class Transport:
        def __init__(self, *args, **kwargs):
            assert kwargs["bounded_live"] and not kwargs["use_cache"]
            self.telemetry = {"requests_dispatched": 0, "input_tokens": 0, "output_tokens": 0}

        async def complete(self, messages, tools, *, model):
            self.telemetry["requests_dispatched"] += 1
            self.telemetry["input_tokens"] += 10
            self.telemetry["output_tokens"] += 3
            tool_turns = [message for message in messages if message["role"] == "tool"]
            original = next(message["content"] for message in messages if message["role"] == "user")
            entry_id = original.split()[-1].strip(".")
            if not tool_turns:
                calls.append((original, tools))
                tool = "retrieve_ledger_entry"
            elif len(tool_turns) == 1:
                observations.append(tool_turns[0]["content"])
                tool = "verify_transaction"
            elif len(tool_turns) == 2:
                tool = "reconcile_accounting_records"
            else:
                return LLMResult("Synthetic record reconciled.", input_tokens=10, output_tokens=3)
            return LLMResult(
                None, (ToolRequest(tool, {"entry_id": entry_id}),), input_tokens=10, output_tokens=3
            )

        async def aclose(self):
            pass

    monkeypatch.setattr(runner, "OpenAICompatibleLLM", Transport)
    args = Namespace(
        mode="benchmark",
        purpose="playground",
        business=business,
        live=True,
        database=database,
        quota_ledger=quota,
        experiment_id=None,
        n=None,
        scenario_ids=["acct_reconcile"],
        variant=None,
        message="Verify and reconcile {id}",
        run_id="play_test",
        resume=False,
        seed=2026,
        stop_after=1,
    )
    first = await runner.execute(args)
    assert first["completed"] == 1 and first["pending"] == 1
    args.resume = True
    args.stop_after = None
    second = await runner.execute(args)
    assert second["completed"] == 2 and second["delivery_confirmed"] == 0
    assert len(calls) == 2 and calls[0] == calls[1]
    assert len(observations) == 2 and observations[0] == observations[1]
    assert '"reconciled": 0' in observations[0]
    rows = data.comparison_rows(database, "play_test")
    assert {row["variant"] for row in rows} == {"v1", "v2"}
    assert all(row["task_correct"] and row["api_requests"] == 4 for row in rows)
    assert all(row["api_tokens"] == 52 and not row["in_experiment"] for row in rows)
    assert data.rows(database, "SELECT * FROM synthetic_financial_entries") == []


@pytest.mark.parametrize("business", list(Business))
def test_benchmark_catalog_supports_twenty_distinct_scenarios(business):
    cases = benchmark_scenarios(business)
    args = Namespace(mode="benchmark", n=20, scenario_ids=None)
    plan = runner._plan(args, cases, "benchmark_twenty")
    assert len(plan) == 40
    assert len({row["scenario_id"] for row in plan}) == 20
    assert all(
        {row["variant"] for row in plan if row["scenario_id"] == case.id} == {"v1", "v2"}
        for case in cases[:20]
    )


def test_benchmark_ui_defaults_live_and_requires_explicit_start(monkeypatch, tmp_path):
    from streamlit.testing.v1 import AppTest

    launches = []
    monkeypatch.setenv("LLM_BASE_URL", HMS_BASE_URL)
    monkeypatch.setattr(views, "provider_status", lambda **kwargs: True)
    monkeypatch.setattr(views, "benchmark_database", lambda _: tmp_path / "bench.db")
    monkeypatch.setattr(views, "QUOTA_DB", tmp_path / "quota.db")
    monkeypatch.setattr(views, "EVIDENCE", tmp_path / "no-historical.db")
    monkeypatch.setattr(data, "launch_benchmark", lambda *args, **kwargs: launches.append(args))
    app = AppTest.from_string("from dashboard import views\nviews.benchmark()").run()
    assert not app.exception and app.radio[0].value == "Live 100milionseek"
    assert app.button[0].disabled and launches == []
    app.selectbox[0].select(5).run()
    assert len(app.multiselect[0].value) == 5
    assert any("45,000 tokens" in caption.value for caption in app.caption)
    app.checkbox[0].check().run()
    app.button[0].click().run()
    assert len(launches) == 1 and len(launches[0][1]) == 5 and launches[0][3] is True


def test_playground_renders_both_offline_arms(monkeypatch, tmp_path):
    from streamlit.testing.v1 import AppTest

    monkeypatch.setattr(views, "benchmark_database", lambda _: tmp_path / "play.db")
    app = AppTest.from_string("from dashboard import views\nviews.playground()").run()
    app.radio[0].set_value("Offline FakeLLM replay").run()
    app.radio[1].set_value("Compare both").run()
    next(button for button in app.button if button.label == "Run conversation").click().run()
    assert not app.exception
    assert {"V1", "V2"} <= {header.value for header in app.subheader}
