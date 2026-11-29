from argparse import Namespace
from contextlib import closing
from dataclasses import replace
from types import SimpleNamespace

import pytest

from agentcircuit import financial
from agentcircuit.agents.runtime import AgentRuntime
from agentcircuit.config import Settings
from agentcircuit.flags import CustomerIdentity, OperationalFlags, VariantAssignment
from agentcircuit.gateway.breaker import CircuitBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.governance import ChangeRequestService, Ledger
from agentcircuit.governance.executor import Executor
from agentcircuit.llm import GROQ_BASE_URL, GROQ_MODEL, FakeLLM, LLMRequestBudgetExceeded, LLMResult
from agentcircuit.sim import canary, runner
from agentcircuit.sim.quota import QuotaLedger
from agentcircuit.store import Store
from agentcircuit.tools.registry import ToolError


class Admin:
    environment_name = "Development"
    requires_signed_approval = True

    def __init__(self):
        self.state = {"enabled": True, "value": "control", "v2_allocation": 0}
        self.writes = 0

    def read_flag(self, flag):
        assert flag == canary.Business.FINANCIAL.flag
        return self.state.copy()

    def apply_change(self, flag, state):
        self.writes += 1
        self.state = state.copy()


def test_rollout_and_rollback_require_signed_human_decisions(tmp_path):
    path = tmp_path / "governance.db"
    business = canary.Business.FINANCIAL
    admin = Admin()
    with closing(Store(path)) as store:
        service = ChangeRequestService(store, approval_secret="test-signing-secret-0123456789")
        executor = Executor(service, admin)
        for weight in (10, 25, 50, 100, 0):
            request = canary.create_rollout_proposal(service, admin, business, weight, "Planner")
            with pytest.raises(PermissionError):
                executor.apply(request.id)
            service.approve(request.id, actor="Human operator", reason="Reviewed exact split")
            assert executor.apply(request.id)["v2_allocation"] == weight
            assert canary.require_rollout(path, business, weight) == request.id
        assert admin.writes == 5
        assert Ledger(store).verify().ok
        refused = canary.create_rollout_proposal(service, admin, business, 10, "Planner")
        service.reject(refused.id, actor="Human operator", reason="Hold rollback")
        with pytest.raises(PermissionError):
            executor.apply(refused.id)
        assert canary.applied_rollout(path, business)[1] == 0


def test_default_plan_uses_100_and_all_cases_are_external():
    args = Namespace(mode="canary", n=None, seed=110, live=True)
    plan = runner._plan(args, financial.scenarios(), "canary_financial_01")
    assert len(plan) == 100
    assert len({row["customer_id"] for row in plan}) == 100
    assert len({row["scenario_id"] for row in plan}) == 5
    assert all(not row["traits"]["is_internal"] for row in plan)


def test_live_sdk_configuration_must_match_approval(monkeypatch):
    settings = replace(
        Settings.from_env(),
        flagsmith_environment_key="test-sdk-key",
        flagsmith_api_url="https://edge.api.flagsmith.com/api/v1",
    )
    business = canary.Business.FINANCIAL
    document = {
        "id": 121762,
        "name": "Development",
        "feature_states": [
            {
                "feature": {"name": business.flag},
                "enabled": True,
                "feature_state_value": "control",
                "multivariate_feature_state_values": [
                    {
                        "multivariate_feature_option": {"key": "v2", "value": "v2"},
                        "percentage_allocation": 10.0,
                    }
                ],
            }
        ],
    }
    monkeypatch.setattr(
        canary.requests,
        "get",
        lambda *a, **k: SimpleNamespace(status_code=200, json=lambda: document),
    )
    canary.verify_sdk_allocation(settings, business, 10)
    with pytest.raises(ValueError, match="differs"):
        canary.verify_sdk_allocation(settings, business, 25)


def test_quota_reservation_and_process_gate(tmp_path):
    path = tmp_path / "quota.db"
    with closing(QuotaLedger(path, reserve_requests=50, reserve_tokens=20_000)) as batch:
        batch.seed("test snapshot", requests=0, tokens=139_950)
        with pytest.raises(LLMRequestBudgetExceeded):
            batch.reserve(100)
        with closing(QuotaLedger(path)) as supervisor:
            with (
                batch.execution_slot(),
                pytest.raises(LLMRequestBudgetExceeded, match="in flight"),
                supervisor.execution_slot(),
            ):
                pytest.fail("Groq dispatch slot should be exclusive")
            with supervisor.execution_slot():
                assert supervisor.reserve(100)


@pytest.mark.asyncio
async def test_accounting_scope_retries_kill_switch_and_cost_guard(tmp_path):
    settings = replace(Settings.from_env(), price_in_per_1k_inr=1)
    with closing(Store(tmp_path / "accounts.db")) as store:
        matching = next(case for case in financial.scenarios() if case.id == "acct_reconcile")
        turns = financial.materialize_account(store, matching, "account1")
        tools = financial.AccountingTools(store)
        outside = tools.scoped("account2")
        with pytest.raises(ToolError, match="unavailable"):
            outside.call(financial.VERIFY, {"entry_id": "account1"})
        result = await AgentRuntime(
            store,
            tools,
            FakeLLM(financial.accounting_replay(matching, "account1")),
            settings,
            CircuitBreaker("v2"),
        ).run(customer_id="account1", customer_turns=turns, flags=GatewayFlags(kill_switch=True))
        assert any(step.reason_code == "KILL_SWITCH_ON" for step in result.steps)
        assert financial.observe_account(store, "account1", result)[1]["reconciled"] == 0
        corrupt = next(case for case in financial.scenarios() if case.id == "acct_corrupt")
        turns = financial.materialize_account(store, corrupt, "account3")
        result = await AgentRuntime(
            store,
            tools,
            FakeLLM(financial.accounting_replay(corrupt, "account3")),
            settings,
            CircuitBreaker("v2"),
        ).run(customer_id="account3", customer_turns=turns, flags=GatewayFlags())
        assert result.escalated and result.retry_loop_detected
        assert result.llm_calls < 8
        result = await AgentRuntime(
            store,
            tools,
            FakeLLM([LLMResult("Large response", input_tokens=3000)]),
            settings,
            CircuitBreaker("v2"),
        ).run(
            customer_id="account3",
            customer_turns=turns,
            flags=GatewayFlags(agent_cost_budget_inr=0.5),
        )
        assert result.budget_exceeded and result.escalated


@pytest.mark.asyncio
async def test_canary_checkpoints_real_assignment_without_experiment_events(tmp_path, monkeypatch):
    business = canary.Business.FINANCIAL
    database, quota_path = tmp_path / "acct.db", tmp_path / "quota.db"
    lookups = []
    project_settings = replace(
        Settings.from_env(),
        llm_base_url=GROQ_BASE_URL,
        llm_model=GROQ_MODEL,
        llm_max_concurrency=1,
        flagsmith_api_url="https://edge.api.flagsmith.com/api/v1",
    )

    class Transport:
        telemetry = {}
        fail = True

        def __init__(self, *args, **kwargs):
            pass

        async def complete(self, *args, **kwargs):
            if self.fail:
                raise LLMRequestBudgetExceeded("Mock pause")
            return LLMResult("Synthetic transport response")

        async def aclose(self):
            pass

    class Flags:
        def __init__(self, settings):
            pass

        def assign_variant(self, identity, *, feature_name, track_exposure):
            assert isinstance(identity, CustomerIdentity)
            assert feature_name == business.flag and not track_exposure
            lookups.append(identity.customer_id)
            return VariantAssignment("v2", False, True, "v2")

        def operational(self, identity):
            return OperationalFlags(agent_model=GROQ_MODEL)

        def close(self):
            pass

    monkeypatch.setattr(runner, "groq_settings", lambda: project_settings)
    monkeypatch.setattr(runner, "require_rollout", lambda *args: "approved")
    monkeypatch.setattr(runner, "applied_rollout", lambda *args: ("approved", 10))
    monkeypatch.setattr(runner, "verify_sdk_allocation", lambda *args: None)
    monkeypatch.setattr(runner, "OpenAICompatibleLLM", Transport)
    monkeypatch.setattr(runner, "FlagsmithService", Flags)
    with closing(QuotaLedger(quota_path)) as quota:
        quota.seed("operator snapshot", requests=0, tokens=0)
    args = Namespace(
        mode="canary",
        database=database,
        business=business,
        weight=10,
        governance_db=quota_path,
        quota_ledger=quota_path,
        live=True,
        n=1,
        run_id="canary_fin_replay",
        seed=2026,
        resume=False,
        experiment_id=None,
        stop_after=None,
    )
    before = await runner.execute(args)
    assert before["completed"] == 0 and before["pause"]
    Transport.fail = False
    args.resume = True
    after = await runner.execute(args)
    assert after["assignments"] == {"v2": 1}
    assert after["delivery_confirmed"] == 0 and len(lookups) == 1
    with closing(Store(database)) as store:
        assert store.one("SELECT in_experiment,fixture FROM run_results") == {
            "in_experiment": 0,
            "fixture": 0,
        }
