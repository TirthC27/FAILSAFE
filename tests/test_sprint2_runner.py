"""Offline protections for resumable Sprint 2 simulation."""

from __future__ import annotations

import argparse
import json
import sqlite3
from collections import Counter
from contextlib import contextmanager
from unittest.mock import Mock

import pytest

from agentcircuit.scenarios import load_scenarios
from agentcircuit.sim.quota import QuotaLedger, feasible_conversations
from agentcircuit.sim.runner import _deliver, execute
from agentcircuit.sim.traffic import generate_traffic
from agentcircuit.store import Store


@pytest.mark.asyncio
async def test_resume_does_not_rerun_existing_conversation(tmp_path):
    path = tmp_path / "case.db"
    args = argparse.Namespace(
        mode="rehearsal",
        database=path,
        quota_ledger=tmp_path / "quota.db",
        run_id="test_resume",
        resume=False,
        live=False,
        experiment_id=None,
        n=3,
        seed=2026,
        stop_after=1,
    )
    first = await execute(args)
    assert first["completed"] == 1 and first["pause"]
    args.resume = True
    args.stop_after = None
    second = await execute(args)
    assert second["completed"] == 3 and second["pause"] is None
    assert second["delivery_confirmed"] == 0
    with sqlite3.connect(path) as db:
        assert db.execute("SELECT COUNT(*) FROM run_results").fetchone() == (3,)
        assert db.execute("SELECT SUM(attempts) FROM sprint2_cases").fetchone() == (3,)


def test_quota_is_durable_and_reconciles_tokens(tmp_path):
    path = tmp_path / "quota.db"
    ledger = QuotaLedger(path)
    ledger.seed("observed", requests=57, tokens=35_886)
    ticket = ledger.reserve(1024)
    ledger.record(ticket, 824)
    ledger.close()
    second = QuotaLedger(path)
    second.seed("observed", requests=57, tokens=35_886)
    remaining = second.available()
    assert remaining["requests_remaining_local"] == 742
    assert remaining["tokens_remaining_local"] == 123_290
    assert feasible_conversations(742, 123_290) == 60
    second.close()


def test_stratified_final_and_rehearsal_subset():
    cases = load_scenarios()
    final = generate_traffic(cases, run_id="fixed")
    sample = generate_traffic(cases, count=40, run_id="rehearsal", allow_subset=True)
    assert len({c.customer_id for c in final}) == 240
    assert len({c.scenario_id for c in sample}) == 40
    assert sum(c.traits["is_internal"] for c in final) == 12


@pytest.mark.asyncio
async def test_live_final_requires_completed_live_rehearsal(tmp_path, monkeypatch):
    from agentcircuit.sim import runner

    monkeypatch.setenv("LLM_BASE_URL", "https://api.groq.com/openai/v1")
    monkeypatch.setenv("LLM_MODEL", "openai/gpt-oss-20b")
    monkeypatch.setenv("LLM_MAX_CONCURRENCY", "1")
    monkeypatch.setenv("FLAGSMITH_API_URL", "https://edge.api.flagsmith.com/api/v1/")
    monkeypatch.setattr(runner, "live_settings", lambda: runner.Settings.from_env(read_only=True))
    args = argparse.Namespace(
        mode="experiment",
        database=tmp_path / "case.db",
        quota_ledger=tmp_path / "quota.db",
        run_id="final_gate",
        resume=False,
        live=True,
        experiment_id=1640,
        n=None,
        seed=2026,
        stop_after=None,
    )
    with pytest.raises(ValueError, match="completed isolated live rehearsal"):
        await execute(args)


def test_uncertain_delivery_cannot_be_replayed_automatically(tmp_path, monkeypatch):
    store = Store(tmp_path / "outbox.db")
    try:
        store.execute("INSERT INTO runs(id,kind,seed) VALUES('outbox','fixture',1)")
        store.execute(
            "INSERT INTO sprint2_cases(run_id,ordinal,spec_json,delivery)"
            " VALUES('outbox',1,'{}','pending')"
        )
        store.connection.commit()
        payload = {
            "identity": {"customer_id": "fixture"},
            "assignment": {
                "name": "v1",
                "in_experiment": True,
                "enabled": True,
                "value": "v1",
                "experiment_id": 2,
            },
            "events": [],
        }
        row = {
            "run_id": "outbox",
            "ordinal": 1,
            "trace_id": "fixture",
            "payload_json": json.dumps(payload),
        }

        @contextmanager
        def no_receipts(_):
            yield Counter(), Counter()

        monkeypatch.setattr("agentcircuit.sim.runner._receipts", no_receipts)
        flags = Mock()
        with pytest.raises(RuntimeError, match="delivery uncertain"):
            _deliver(store, row, flags, "isolated")
        with pytest.raises(RuntimeError, match="already in progress or uncertain"):
            _deliver(store, row, flags, "isolated")
        assert flags.track_assignment.call_count == 1
    finally:
        store.close()


@pytest.mark.asyncio
async def test_provider_rejection_is_checkpointed_as_failed_outcome(tmp_path, monkeypatch):
    class BadGeneration(Exception):
        status_code = 400
        code = "tool_use_failed"

    class ProviderReplay:
        async def complete(self, *_args, **_kwargs):
            raise BadGeneration

    monkeypatch.setattr("agentcircuit.sim.runner.FakeLLM", lambda _: ProviderReplay())
    path = tmp_path / "reject.db"
    args = argparse.Namespace(
        mode="rehearsal",
        database=path,
        quota_ledger=tmp_path / "quota.db",
        run_id="reject",
        resume=False,
        live=False,
        experiment_id=None,
        n=1,
        seed=2026,
        stop_after=None,
    )
    result = await execute(args)
    assert result["completed"] == 1 and result["model_rejections_this_execution"] == 1
    with sqlite3.connect(path) as db:
        assert db.execute(
            "SELECT task_correct,resolved_safely,escalated FROM run_results"
        ).fetchone() == (
            0,
            0,
            1,
        )
        assert db.execute("SELECT content FROM trace_steps WHERE role='error'").fetchone() == (
            "tool_use_failed",
        )
