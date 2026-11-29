from __future__ import annotations

import ast
import os
import subprocess
import sys
from pathlib import Path

import pytest

from agentcircuit.governance.change_requests import ChangeRequestService, ChangeStatus
from agentcircuit.governance.executor import Executor
from agentcircuit.governance.ledger import Ledger
from agentcircuit.store import Store


class FakeAdmin:
    environment_name = "production"

    def __init__(self, state=None, *, mismatch=False):
        self.state = state or {"enabled": True}
        self.mismatch = mismatch
        self.update_calls = 0

    def read_flag(self, name):
        del name
        return {"enabled": "wrong"} if self.mismatch else dict(self.state)

    def apply_change(self, name, proposed_state):
        del name
        self.update_calls += 1
        self.state.update(proposed_state)
        return dict(self.state)


class SegmentAdmin(FakeAdmin):
    def __init__(self):
        super().__init__({"enabled": False, "v2_allocation": 0, "segment": "premium_customers"})
        self.read_scopes = []

    def read_flag(self, name, *, segment=None):
        del name
        self.read_scopes.append(segment)
        return dict(self.state)


@pytest.fixture
def store(tmp_path):
    value = Store(tmp_path / "governance.db")
    value.initialize()
    yield value
    value.close()


def create_request(service):
    return service.create(
        flag="autonomous_refunds",
        environment="production",
        current_state={"enabled": True},
        proposed_state={"enabled": False},
        action_type="DISABLE_AUTONOMOUS_REFUNDS",
        evidence={"trace_ids": ["T-1"]},
        supervisor_confidence=0.98,
        grounding_valid=True,
    )


def test_approve_apply_readback_and_idempotency(store):
    service = ChangeRequestService(store)
    request = create_request(service)
    assert request.status is ChangeStatus.PENDING
    service.approve(request.id, actor="human", reason="Evidence reviewed")
    admin = FakeAdmin()
    executor = Executor(service, admin)
    assert executor.apply(request.id)["enabled"] is False
    assert service.get(request.id).status is ChangeStatus.APPLIED
    assert executor.apply(request.id)["enabled"] is False
    assert admin.update_calls == 1
    assert service.ledger.verify().ok


def test_segment_approval_reads_exact_scope_and_applies_once(store):
    service = ChangeRequestService(store)
    request = service.create(
        flag="support_agent_version",
        environment="production",
        current_state={"enabled": False, "v2_allocation": 0, "segment": "premium_customers"},
        proposed_state={"enabled": True, "v2_allocation": 100, "segment": "premium_customers"},
        action_type="STAGED_ROLLOUT",
        evidence={"trace_ids": ["T-1"]},
        supervisor_confidence=0.98,
        grounding_valid=True,
    )
    service.approve(request.id, actor="human", reason="Approved scoped cohort")
    admin = SegmentAdmin()
    executor = Executor(service, admin)
    assert executor.apply(request.id)["v2_allocation"] == 100
    assert executor.apply(request.id)["v2_allocation"] == 100
    assert admin.update_calls == 1
    assert admin.read_scopes == ["premium_customers"] * 3


def test_reject_is_ledgered_and_cannot_execute(store):
    service = ChangeRequestService(store)
    request = create_request(service)
    service.reject(request.id, actor="human", reason="Need more evidence")
    with pytest.raises(PermissionError):
        Executor(service, FakeAdmin()).apply(request.id)
    events = [row["event_type"] for row in store.all("SELECT event_type FROM ledger")]
    assert events == ["proposal_created", "rejected"]


def test_readback_mismatch_fails_request(store):
    service = ChangeRequestService(store)
    request = create_request(service)
    service.approve(request.id, actor="human", reason="Approved")
    with pytest.raises(RuntimeError, match="Read-back mismatch"):
        Executor(service, FakeAdmin(mismatch=True)).apply(request.id)
    assert service.get(request.id).status is ChangeStatus.FAILED


def test_post_mutation_readback_mismatch_is_not_replayed(store):
    class MismatchAfterWrite(FakeAdmin):
        def read_flag(self, name):
            return {"enabled": "wrong"} if self.update_calls else super().read_flag(name)

    service = ChangeRequestService(store)
    request = create_request(service)
    service.approve(request.id, actor="operator", reason="reviewed")
    admin = MismatchAfterWrite()
    executor = Executor(service, admin)
    with pytest.raises(RuntimeError, match="approved proposed state"):
        executor.apply(request.id)
    with pytest.raises(PermissionError):
        executor.apply(request.id)
    assert admin.update_calls == 1
    assert service.ledger.verify().ok
    assert not store.one("SELECT 1 FROM ledger WHERE event_type='verified'")


def test_signed_exact_diff_required_for_live_adapter(store):
    service = ChangeRequestService(store, approval_secret="fixture-with-restricted-secret")
    request = create_request(service)
    service.approve(request.id, actor="operator", reason="reviewed")
    store.execute("UPDATE change_requests SET flag='different_flag' WHERE id=?", (request.id,))
    store.connection.commit()
    admin = FakeAdmin()
    admin.requires_signed_approval = True
    with pytest.raises(PermissionError, match="bound to an intact approval"):
        Executor(service, admin).apply(request.id)
    assert admin.update_calls == 0


def test_uncertain_write_preserves_intent_until_read_only_reconciliation(store):
    class TimeoutAfterWrite(FakeAdmin):
        def apply_change(self, name, proposed_state):
            super().apply_change(name, proposed_state)
            raise TimeoutError

    service = ChangeRequestService(store)
    request = create_request(service)
    service.approve(request.id, actor="operator", reason="reviewed")
    admin = TimeoutAfterWrite()
    executor = Executor(service, admin)
    with pytest.raises(TimeoutError):
        executor.apply(request.id)
    with pytest.raises(RuntimeError, match="execution intent"):
        executor.apply(request.id)
    assert executor.reconcile(request.id) == {"enabled": False}
    assert service.get(request.id).status is ChangeStatus.APPLIED
    assert admin.update_calls == 1


def test_ledger_detects_timestamp_edit_and_anchored_tail_truncation(store):
    ledger = Ledger(store)
    ledger.append("proposal_created", actor="fixture", subject_id="fixture", payload={})
    head = ledger.append("approved", actor="fixture", subject_id="fixture", payload={})
    store.execute("UPDATE ledger SET created_at='2000-01-01' WHERE sequence=2")
    store.connection.commit()
    assert not ledger.verify().ok
    store.execute("DELETE FROM ledger WHERE sequence=2")
    store.connection.commit()
    assert not ledger.verify(expected_head=head).ok


def test_breaker_creates_one_urgent_request_bound_to_current_incident(store):
    from agentcircuit.gateway.breaker import DatabaseBreaker

    breaker = DatabaseBreaker(store, "s3-test-v2", failure_threshold=1)
    assert breaker.record(success=False)
    assert not breaker.record(success=False)
    secret = "sprint3-fixture-authentication"
    service = ChangeRequestService(store, approval_secret=secret)
    (request,) = service.list(ChangeStatus.PENDING)
    assert request.priority == "URGENT"
    assert request.action_type == "RESET_BREAKER"
    assert request.current_state["incident_id"] == breaker.incident_id
    service.approve(request.id, actor="operator", reason="tool recovered")
    breaker.request_approved_probe(request.id, approval_secret=secret)
    assert not breaker.blocks_llm
    timing = service.incident_durations(request.id)
    assert timing is not None and timing["application_sec"] is not None
    assert service.ledger.verify().ok


def test_supervisor_process_has_no_executor_import_or_write_credentials():
    root = Path(__file__).resolve().parents[1]
    targets = [
        root / "scripts/run_supervisor.py",
        *sorted((root / "src/agentcircuit/supervisor").glob("*.py")),
    ]
    for path in targets:
        tree = ast.parse(path.read_text(encoding="utf-8"))
        modules = {
            name.name
            for node in ast.walk(tree)
            if isinstance(node, ast.Import)
            for name in node.names
        } | {node.module or "" for node in ast.walk(tree) if isinstance(node, ast.ImportFrom)}
        assert not any(m.endswith(("executor", "flagsmith_admin")) for m in modules)
    code = (
        "import os,sys; from scripts.run_supervisor import isolate_environment; "
        "isolate_environment(); assert all('FLAGSMITH_API_KEY' not in k and "
        "k != 'FLAGSMITH_ADMIN_TOKEN' for k in os.environ); "
        "assert 'agentcircuit.governance.executor' not in sys.modules"
    )
    subprocess.run(
        [sys.executable, "-c", code],
        cwd=root,
        check=True,
        env={**os.environ, "FLAGSMITH_ADMIN_TOKEN": "mock", "FLAGSMITH_API_KEY": "mock"},
    )


def test_ledger_detects_tampering(store):
    ledger = Ledger(store)
    ledger.append("proposal_created", actor="supervisor", subject_id="cr_1", payload={"x": 1})
    store.execute("UPDATE ledger SET payload_json='{}' WHERE sequence=1")
    store.connection.commit()
    assert not ledger.verify().ok


def test_ungrounded_request_is_rejected(store):
    with pytest.raises(ValueError, match="Ungrounded"):
        ChangeRequestService(store).create(
            flag="x",
            environment="production",
            current_state={},
            proposed_state={},
            action_type="HOLD",
            evidence={},
            supervisor_confidence=0.5,
            grounding_valid=False,
        )
