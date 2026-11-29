"""Human-governed change-request state machine."""

from __future__ import annotations

import hashlib
import hmac
import json
import uuid
from dataclasses import dataclass
from enum import StrEnum
from typing import Any

from agentcircuit.governance.ledger import Ledger
from agentcircuit.store import Store


class ChangeStatus(StrEnum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    APPLIED = "applied"
    FAILED = "failed"


@dataclass(frozen=True, slots=True)
class ChangeRequest:
    id: str
    flag: str
    environment: str
    current_state: dict[str, Any]
    proposed_state: dict[str, Any]
    action_type: str
    evidence: dict[str, Any]
    supervisor_confidence: float
    grounding_valid: bool
    priority: str
    status: ChangeStatus


class ChangeRequestService:
    def __init__(
        self, store: Store, ledger: Ledger | None = None, *, approval_secret: str | None = None
    ) -> None:
        self.store = store
        self.ledger = ledger or Ledger(store)
        self._approval_secret = approval_secret

    @staticmethod
    def _from_row(row: dict[str, Any]) -> ChangeRequest:
        return ChangeRequest(
            id=row["id"],
            flag=row["flag"],
            environment=row["environment"],
            current_state=json.loads(row["current_state_json"]),
            proposed_state=json.loads(row["proposed_state_json"]),
            action_type=row["action_type"],
            evidence=json.loads(row["evidence_json"]),
            supervisor_confidence=float(row["supervisor_confidence"]),
            grounding_valid=bool(row["grounding_valid"]),
            priority=row["priority"],
            status=ChangeStatus(row["status"]),
        )

    def create(
        self,
        *,
        flag: str,
        environment: str,
        current_state: dict[str, Any],
        proposed_state: dict[str, Any],
        action_type: str,
        evidence: dict[str, Any],
        supervisor_confidence: float,
        grounding_valid: bool,
        priority: str = "NORMAL",
        actor: str = "supervisor",
        request_id: str | None = None,
        commit: bool = True,
        first_unsafe_event_at: str | None = None,
        detected_at: str | None = None,
        run_id: str | None = None,
    ) -> ChangeRequest:
        if not grounding_valid:
            raise ValueError("Ungrounded Supervisor output cannot create a change request")
        if commit:
            with self.store.transaction():
                self.store.execute("BEGIN IMMEDIATE")
                return self.create(
                    flag=flag,
                    environment=environment,
                    current_state=current_state,
                    proposed_state=proposed_state,
                    action_type=action_type,
                    evidence=evidence,
                    supervisor_confidence=supervisor_confidence,
                    grounding_valid=grounding_valid,
                    priority=priority,
                    actor=actor,
                    request_id=request_id,
                    commit=False,
                    first_unsafe_event_at=first_unsafe_event_at,
                    detected_at=detected_at,
                    run_id=run_id,
                )
        request_id = request_id or f"cr_{uuid.uuid4().hex[:12]}"
        self.store.execute(
            "INSERT INTO change_requests("
            "id,flag,environment,current_state_json,proposed_state_json,action_type,"
            "evidence_json,supervisor_confidence,grounding_valid,priority,status"
            ") VALUES (?,?,?,?,?,?,?,?,?,?,?)",
            (
                request_id,
                flag,
                environment,
                _json(current_state),
                _json(proposed_state),
                action_type,
                _json(evidence),
                supervisor_confidence,
                1,
                priority,
                ChangeStatus.PENDING.value,
            ),
        )
        self.ledger.append(
            "proposal_created",
            actor=actor,
            subject_id=request_id,
            payload={
                "flag": flag,
                "action_type": action_type,
                "evidence": evidence,
                "priority": priority,
                "environment": environment,
                "current_state": current_state,
                "proposed_state": proposed_state,
            },
            commit=False,
        )
        if detected_at is not None:
            self.store.execute(
                "INSERT INTO incidents(id,run_id,origin,evidence_json,first_unsafe_event_at,"
                "detected_at,proposed_at,request_id) VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP,?)",
                (
                    request_id,
                    run_id,
                    evidence.get("origin", "analysis"),
                    _json(evidence),
                    first_unsafe_event_at,
                    detected_at,
                    request_id,
                ),
            )
        return self.get(request_id)

    def incident_durations(self, request_id: str) -> dict[str, float | None] | None:
        return self.store.one(
            "SELECT (unixepoch(detected_at)-unixepoch(first_unsafe_event_at))*1.0 AS detection_sec,"
            " (unixepoch(proposed_at)-unixepoch(detected_at))*1.0 AS proposal_sec,"
            " (unixepoch(approved_at)-unixepoch(proposed_at))*1.0 AS approval_sec,"
            " (unixepoch(applied_at)-unixepoch(approved_at))*1.0 AS application_sec,"
            " (unixepoch(verified_at)-unixepoch(applied_at))*1.0 AS verification_sec"
            " FROM incidents WHERE request_id=?",
            (request_id,),
        )

    def get(self, request_id: str) -> ChangeRequest:
        row = self.store.one("SELECT * FROM change_requests WHERE id=?", (request_id,))
        if not row:
            raise KeyError(f"Unknown change request {request_id}")
        return self._from_row(row)

    def list(self, status: ChangeStatus | None = None) -> list[ChangeRequest]:
        if status:
            rows = self.store.all(
                "SELECT * FROM change_requests WHERE status=? ORDER BY created_at DESC",
                (status.value,),
            )
        else:
            rows = self.store.all("SELECT * FROM change_requests ORDER BY created_at DESC")
        return [self._from_row(row) for row in rows]

    def approve(self, request_id: str, *, actor: str, reason: str) -> ChangeRequest:
        return self._decide(request_id, ChangeStatus.APPROVED, actor, reason)

    def reject(self, request_id: str, *, actor: str, reason: str) -> ChangeRequest:
        return self._decide(request_id, ChangeStatus.REJECTED, actor, reason)

    @staticmethod
    def decision_digest(request: ChangeRequest) -> str:
        payload = {
            "id": request.id,
            "flag": request.flag,
            "environment": request.environment,
            "from": request.current_state,
            "to": request.proposed_state,
            "action": request.action_type,
        }
        return hashlib.sha256(_json(payload).encode()).hexdigest()

    def _signature(self, digest: str, actor: str, decision: str) -> str | None:
        if not self._approval_secret:
            return None
        payload = json.dumps([digest, actor, decision], separators=(",", ":")).encode()
        return hmac.new(self._approval_secret.encode(), payload, "sha256").hexdigest()

    def verify_approval(self, request: ChangeRequest, *, signed: bool = False) -> bool:
        row = self.store.one(
            "SELECT actor,payload_json FROM ledger WHERE event_type='approved' AND subject_id=?"
            " ORDER BY sequence DESC LIMIT 1",
            (request.id,),
        )
        if not row or not self.ledger.verify().ok:
            return False
        payload = json.loads(row["payload_json"])
        digest = self.decision_digest(request)
        if payload.get("decision_digest") != digest:
            return False
        if signed:
            signature = self._signature(digest, row["actor"], "approved")
            return bool(
                signature
                and hmac.compare_digest(
                    signature,
                    str(payload.get("approval_signature", "")),
                )
            )
        return True

    def _decide(
        self, request_id: str, target: ChangeStatus, actor: str, reason: str
    ) -> ChangeRequest:
        if not reason.strip() or not actor.strip():
            raise ValueError("A human approver name and decision reason are required")
        with self.store.transaction():
            self.store.execute("BEGIN IMMEDIATE")
            changed = self.store.execute(
                "UPDATE change_requests SET status=?,decision_reason=?,decided_by=?,"
                "decided_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'",
                (target.value, reason.strip(), actor.strip(), request_id),
            )
            if changed.rowcount != 1:
                raise ValueError(f"Only pending requests can be {target.value}")
            digest = self.decision_digest(self.get(request_id))
            self.ledger.append(
                target.value,
                actor=actor.strip(),
                subject_id=request_id,
                payload={
                    "reason": reason.strip(),
                    "decision_digest": digest,
                    "approval_signature": self._signature(digest, actor.strip(), target.value),
                },
                commit=False,
            )
            if target is ChangeStatus.APPROVED:
                self.store.execute(
                    "UPDATE incidents SET approved_at=CURRENT_TIMESTAMP WHERE request_id=?",
                    (request_id,),
                )
            return self.get(request_id)

    def mark_applied(self, request_id: str, *, actor: str, read_back: dict[str, Any]) -> None:
        self._terminal(request_id, ChangeStatus.APPLIED, actor, {"read_back": read_back})

    def mark_failed(self, request_id: str, *, actor: str, error: str) -> None:
        self._terminal(request_id, ChangeStatus.FAILED, actor, {"error": error})

    def _terminal(
        self,
        request_id: str,
        status: ChangeStatus,
        actor: str,
        payload: dict[str, Any],
    ) -> None:
        with self.store.transaction():
            self.store.execute("BEGIN IMMEDIATE")
            current = self.get(request_id)
            if current.status is status:
                return
            if current.status is not ChangeStatus.APPROVED:
                raise ValueError("Only approved requests can be executed")
            self.store.execute(
                "UPDATE change_requests SET status=?,"
                "applied_at=CASE WHEN ?='applied' THEN CURRENT_TIMESTAMP END WHERE id=?",
                (status.value, status.value, request_id),
            )
            self.ledger.append(
                status.value,
                actor=actor,
                subject_id=request_id,
                payload=payload,
                commit=False,
            )
            if status is ChangeStatus.APPLIED:
                self.ledger.append(
                    "verified",
                    actor=actor,
                    subject_id=request_id,
                    payload=payload,
                    commit=False,
                )
                self.store.execute(
                    "UPDATE incidents SET applied_at=CURRENT_TIMESTAMP,"
                    "verified_at=CURRENT_TIMESTAMP WHERE request_id=?",
                    (request_id,),
                )
            self.store.execute("DELETE FROM execution_intents WHERE request_id=?", (request_id,))


def _json(value: dict[str, Any]) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), default=str)
