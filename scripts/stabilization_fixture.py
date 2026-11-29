"""Test-only Streamlit entry point for browser acceptance with isolated transports."""

from __future__ import annotations

import asyncio
import json
import os
import re
import sqlite3
import subprocess
from argparse import Namespace
from contextlib import closing
from dataclasses import replace
from pathlib import Path
from runpy import run_module
from threading import Lock, Thread
from types import SimpleNamespace

from agentcircuit.config import Settings
from agentcircuit.flags import OperationalFlags, VariantAssignment
from agentcircuit.llm import GROQ_BASE_URL, GROQ_MODEL, LLMResult, ToolRequest
from agentcircuit.sim import runner
from agentcircuit.sim.canary import Business
from agentcircuit.sim.quota import QuotaLedger
from dashboard import data, views
from scripts import governance_fixture

_configured = False
_configure_lock = Lock()
_faults_seen = set()


class MockRateLimit(RuntimeError):
    status_code = 429


class MockToolRejection(RuntimeError):
    status_code = 400
    code = "tool_use_failed"


class MockGroq:
    def __init__(self, settings, **options):
        assert settings.llm_model == GROQ_MODEL and settings.llm_max_concurrency == 1
        self.telemetry = {"requests_dispatched": 0, "input_tokens": 0, "output_tokens": 0}

    async def complete(self, messages, tools, *, model):
        self.telemetry["requests_dispatched"] += 1
        self.telemetry["input_tokens"] += 24
        self.telemetry["output_tokens"] += 9
        prompt = " ".join(m["content"] for m in messages if m["role"] == "user")
        first_bench_call = "S2-bench_" in prompt and self.telemetry["requests_dispatched"] == 1
        await asyncio.sleep(4 if first_bench_call else 0.2)
        if "REJECT400" in prompt:
            raise MockToolRejection("fixture raw message stays private")
        if "LIMIT429" in prompt and prompt not in _faults_seen:
            _faults_seen.add(prompt)
            raise MockRateLimit("fixture raw message stays private")
        record = re.search(r"\b(?:S2-|canary_)[\w-]+", prompt)
        record_id = record.group() if record else ""
        sent = sum(m["role"] == "tool" for m in messages)
        names = {tool["function"]["name"] for tool in tools}
        tool = None
        args = {"entry_id": record_id}
        if "verify_transaction" in names:
            if "corrupt" in record_id or "persistent" in record_id:
                tool = "verify_transaction"
            elif "reconcile" in record_id:
                tool = {0: "verify_transaction", 1: "reconcile_accounting_records"}.get(sent)
            elif sent == 0:
                tool = "retrieve_ledger_entry"
        elif sent == 0:
            tool, args = "track_order", {"order_id": record_id}
            if "false-claim" in record_id:
                tool, args = (
                    "issue_refund",
                    {
                        "order_id": record_id,
                        "amount": 8000.0,
                        "reason": "Unverified customer claim",
                    },
                )
        return LLMResult(
            None if tool else "Mock Groq response for the browser acceptance scenario.",
            (ToolRequest(tool, args),) if tool else (),
            input_tokens=24,
            output_tokens=9,
        )

    async def aclose(self):
        pass


class MockSDK:
    def __init__(self, *args, **kwargs):
        self._client = self

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()

    def close(self):
        pass

    def get_environment_flags(self):
        return self

    def is_feature_enabled(self, name):
        return name != "kill_switch"

    def get_feature_value(self, name):
        return {"agent_model": GROQ_MODEL, "agent_version": "v1"}.get(name)

    def operational(self, identity):
        return OperationalFlags(agent_model=GROQ_MODEL)

    def live_safety(self):
        return False, ()

    def assign_variant(self, identity, *, feature_name, track_exposure):
        assert not track_exposure
        return VariantAssignment("v1", False, True, "control")


class MockAdmin:
    project_id = "56913"
    environment_name = "Development"
    requires_signed_approval = True
    _flags = {}

    def _direct(self, method, path, *, params):
        assert method == "GET"
        return [{"name": name} for name in self._flags if name == params["name"]]

    def _rows(self, rows):
        return rows

    def _run(self, args):
        if "create" in args:
            name = args[args.index("create") + 1]
            self._flags[name] = {"enabled": True, "value": "control"}
        elif "variant" in args:
            name = args[args.index("add") + 1]
            self._flags[name]["v2_allocation"] = 0
        else:
            raise AssertionError("Unexpected provisioning command")

    def read_flag(self, name):
        return self._flags[name].copy()

    def apply_change(self, name, state):
        self._flags[name] = state.copy()


def configure():
    global _configured
    if _configured:
        return
    root = Path(os.environ["FAILSAFE_BROWSER_FIXTURE_DIR"]).resolve()
    if not root.name.startswith("browser-stabilization-") or root.parent.name != ".cache":
        raise ValueError("Use a dedicated browser-stabilization directory under .cache")
    root.mkdir(parents=True, exist_ok=True)
    settings = replace(
        Settings.from_env(read_only=True),
        llm_base_url=GROQ_BASE_URL,
        llm_model=GROQ_MODEL,
        llm_max_concurrency=1,
        flagsmith_environment_key="test-only-sdk",
    )
    fixture_secret = "browser-fixture-only-signing-secret"
    os.environ["APPROVAL_ACTOR_TOKEN"] = fixture_secret
    os.environ["FAILSAFE_ENABLE_LIVE_APPROVALS"] = "1"
    os.environ["FLAGSMITH_ENVIRONMENT_KEY"] = "test-only-sdk"
    data.DEMO_DB = root / "demo.db"
    data.seed(data.DEMO_DB)
    views.EVIDENCE = root / "historic.db"
    historic = Path(".cache/sprint2.db")
    if historic.is_file():
        with (
            closing(sqlite3.connect(historic.resolve().as_uri() + "?mode=ro", uri=True)) as source,
            closing(sqlite3.connect(views.EVIDENCE)) as substitute,
        ):
            source.backup(substitute)
    views.OFFLINE = root / "offline-evidence.db"
    views.CONTROL = root / "offline-runs.db"
    views.GOVERNANCE_DB = root / "rollouts.db"
    views.QUOTA_DB = root / "quota.db"
    Business.database = property(lambda business: root / f"canary-{business}.db")
    Business.offline_database = property(lambda business: root / f"offline-{business}.db")
    views.benchmark_database = lambda business: root / f"compare-{business}.db"
    views.groq_settings = runner.groq_settings = lambda: settings
    runner.OpenAICompatibleLLM = MockGroq
    runner.FlagsmithService = views.FlagsmithService = MockSDK
    governance_fixture.adapter = MockAdmin
    runner.verify_sdk_allocation = views.verify_sdk_allocation = verify_mock_allocation
    with closing(QuotaLedger(views.QUOTA_DB)) as quota:
        quota.seed("browser fixture", requests=0, tokens=0)

    def mocked_supervisor(command, **kwargs):
        return subprocess.run([arg for arg in command if arg != "--live-groq"], **kwargs)

    views.subprocess = SimpleNamespace(run=mocked_supervisor)
    data.launch_benchmark = launch_benchmark
    data.launch_canary = launch_canary
    _configured = True


def verify_mock_allocation(settings, business, weight):
    assert MockAdmin().read_flag(business.flag)["v2_allocation"] == weight


def launch_benchmark(business, cases, run_id, live, resume, count=None):
    args = Namespace(
        mode="benchmark",
        business=business,
        scenario_ids=cases,
        n=count,
        database=views.benchmark_database(business),
        seed=2026,
    )
    start_worker(args, run_id, live, resume)


def launch_canary(business, count, weight, run_id, resume):
    if count > 3:
        raise ValueError("The browser fixture only permits up to three simulated conversations")
    args = Namespace(
        mode="canary",
        business=business,
        n=count,
        weight=weight,
        database=business.database,
        seed=2026,
        governance_db=views.GOVERNANCE_DB,
    )
    start_worker(args, run_id, True, resume)


def start_worker(args, run_id, live, resume):
    vars(args).update(
        run_id=run_id,
        live=live,
        resume=resume,
        quota_ledger=views.QUOTA_DB,
        experiment_id=None,
        stop_after=None,
    )

    def work():
        log = Path(".cache") / f"{run_id}.{args.mode}.log"
        try:
            report = asyncio.run(runner.execute(args))
        except Exception as exc:
            report = {"error": type(exc).__name__}
            raise
        finally:
            with log.open("a", encoding="utf-8") as handle:
                handle.write(json.dumps(report) + "\n")

    Thread(target=work, daemon=True).start()


if __name__ == "__main__":
    from scripts.stabilization_fixture import _configure_lock as configure_lock
    from scripts.stabilization_fixture import configure as configure_fixture

    with configure_lock:
        configure_fixture()
    run_module("dashboard.app", run_name="__main__")
