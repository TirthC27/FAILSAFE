"""Idempotent approved-change executor with mandatory read-back."""

from __future__ import annotations

from typing import Any, Protocol

from agentcircuit.flagsmith_admin import FlagsmithReadBackMismatch
from agentcircuit.governance.change_requests import (
    ChangeRequestService,
    ChangeStatus,
)


class FlagAdmin(Protocol):
    def read_flag(self, name: str) -> dict[str, Any]: ...

    def apply_change(self, name: str, proposed_state: dict[str, Any]) -> dict[str, Any]: ...


class ReadBackMismatch(RuntimeError):
    """A remote state was observed and fell outside the approved values."""


class Executor:
    def __init__(self, requests: ChangeRequestService, admin: FlagAdmin) -> None:
        self.requests = requests
        self.admin = admin

    def apply(self, request_id: str, *, actor: str = "approval-executor") -> dict[str, Any]:
        request = self.requests.get(request_id)
        if request.environment != getattr(self.admin, "environment_name", None):
            raise PermissionError("Proposal and executor environment scopes do not match")
        if request.status is ChangeStatus.APPLIED:
            observed = _read(self.admin, request.flag, request.proposed_state)
            if not _contains(observed, request.proposed_state):
                raise RuntimeError("Applied target has since drifted; a new approval is required")
            return observed
        if request.status is not ChangeStatus.APPROVED:
            raise PermissionError("Only a human-approved request can reach the Flagsmith executor")
        store = self.requests.store
        with store.transaction():
            store.execute("BEGIN IMMEDIATE")
            latest = self.requests.get(request_id)
            if latest.status is not ChangeStatus.APPROVED:
                raise ValueError("Change request is no longer approved for execution")
            if latest != request or not self.requests.verify_approval(
                latest, signed=getattr(self.admin, "requires_signed_approval", False)
            ):
                raise PermissionError("The reviewed proposal is not bound to an intact approval")
            # Serialize a flag's updates within this database. Interrupted attempts
            # require explicit read-back reconciliation and are never replayed blindly.
            if store.one(
                "SELECT 1 FROM execution_intents i JOIN change_requests c ON c.id=i.request_id"
                " WHERE c.flag=? AND c.environment=?",
                (request.flag, request.environment),
            ):
                raise RuntimeError("An execution intent already exists. Reconcile live state.")
            store.execute("INSERT INTO execution_intents(request_id) VALUES(?)", (request_id,))
            self.requests.ledger.append(
                "execution_started",
                actor=actor,
                subject_id=request_id,
                payload={"flag": request.flag},
                commit=False,
            )
        dispatched = False
        try:
            before = _read(self.admin, request.flag, request.proposed_state)
            if not _contains(before, request.proposed_state):
                if not _contains(before, request.current_state):
                    raise ReadBackMismatch("Read-back mismatch with approved starting state")
                dispatched = True
                if "experiment_id" in request.proposed_state:
                    if request.action_type != "ROLLBACK_V2":
                        raise PermissionError("Only rollback can complete an experiment")
                    self.admin.apply_rollback(request.flag, request.proposed_state)
                else:
                    self.admin.apply_change(request.flag, request.proposed_state)
            read_back = _read(self.admin, request.flag, request.proposed_state)
            if not _contains(read_back, request.proposed_state):
                raise ReadBackMismatch("Read-back mismatch with approved proposed state")
        except Exception as exc:
            if not dispatched or isinstance(exc, (ReadBackMismatch, FlagsmithReadBackMismatch)):
                self.requests.mark_failed(request_id, actor=actor, error=type(exc).__name__)
            else:
                self.requests.ledger.append(
                    "execution_uncertain",
                    actor=actor,
                    subject_id=request_id,
                    payload={"error_type": type(exc).__name__},
                )
            raise
        self.requests.mark_applied(request_id, actor=actor, read_back=read_back)
        return read_back

    def reconcile(self, request_id: str, *, actor: str = "approval-operator") -> dict[str, Any]:
        """Resolve an interrupted execution from live state without resending the change."""
        request = self.requests.get(request_id)
        if (
            request.status is not ChangeStatus.APPROVED
            or request.environment != getattr(self.admin, "environment_name", None)
            or not self.requests.verify_approval(
                request, signed=getattr(self.admin, "requires_signed_approval", False)
            )
        ):
            raise PermissionError("An intact approved request in the same scope is required")
        store = self.requests.store
        if not store.one(
            "SELECT 1 FROM execution_intents WHERE request_id=? AND "
            "(started_at <= datetime('now','-2 minutes') OR EXISTS"
            " (SELECT 1 FROM ledger WHERE subject_id=? AND event_type='execution_uncertain'))",
            (request_id, request_id),
        ):
            raise RuntimeError("No interrupted intent is ready for reconciliation")
        observed = _read(self.admin, request.flag, request.proposed_state)
        if not _contains(observed, request.proposed_state):
            self.requests.mark_failed(request_id, actor=actor, error="ReconciledMismatch")
            raise ReadBackMismatch("Live state did not match the approved proposal")
        self.requests.mark_applied(request_id, actor=actor, read_back=observed)
        return observed


def _contains(actual: dict[str, Any], expected: dict[str, Any]) -> bool:
    return bool(expected) and all(
        key in actual and type(actual[key]) is type(value) and actual[key] == value
        for key, value in expected.items()
    )


def _read(admin: FlagAdmin, flag: str, state: dict[str, Any]) -> dict[str, Any]:
    """Read the exact target override when an approved change is segment-scoped."""
    segment = state.get("segment")
    if "experiment_id" in state:
        if segment is not None:
            raise ValueError("Experiment rollback cannot target a segment override")
        return admin.rollback_state(flag, state["experiment_id"])
    if segment is None:
        return admin.read_flag(flag)
    return admin.read_flag(flag, segment=segment)
