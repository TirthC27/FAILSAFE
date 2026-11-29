"""Per-agent-version circuit breaker for systemic tool failures and spend."""

from __future__ import annotations

import json
from dataclasses import dataclass
from enum import StrEnum
from time import time
from uuid import uuid4

from agentcircuit.governance.change_requests import ChangeRequestService
from agentcircuit.governance.ledger import Ledger
from agentcircuit.store import Store


class BreakerState(StrEnum):
    CLOSED = "closed"
    OPEN = "open"
    HALF_OPEN = "half_open"


@dataclass(slots=True)
class CircuitBreaker:
    agent_version: str
    state: BreakerState = BreakerState.CLOSED
    consecutive_failures: int = 0
    rolling_spend_inr: float = 0.0
    failure_threshold: int = 5
    spend_cap_inr: float = 250.0

    def record(self, *, success: bool, spend_inr: float = 0.0) -> bool:
        """Record an outcome and return True when this call trips the breaker."""

        if self.state == BreakerState.OPEN:
            return False
        self.rolling_spend_inr += spend_inr
        self.consecutive_failures = 0 if success else self.consecutive_failures + 1
        if (
            self.consecutive_failures >= self.failure_threshold
            or self.rolling_spend_inr >= self.spend_cap_inr
            or (self.state == BreakerState.HALF_OPEN and not success)
        ):
            self.state = BreakerState.OPEN
            return True
        if self.state == BreakerState.HALF_OPEN and success:
            self.state = BreakerState.CLOSED
            self.rolling_spend_inr = 0.0
        return False

    def request_probe(self, *, approved_reset: bool) -> None:
        if not approved_reset:
            raise PermissionError("Circuit breaker reset requires an approved, ledgered action")
        if self.state != BreakerState.OPEN:
            raise ValueError("Only an open circuit breaker can enter half-open state")
        self.state = BreakerState.HALF_OPEN
        self.consecutive_failures = 0

    @property
    def blocks_llm(self) -> bool:
        return self.state == BreakerState.OPEN


@dataclass(slots=True)
class DatabaseBreaker:
    """Serialize decisions for an agent version without holding locks across tool calls."""

    store: Store
    agent_version: str
    failure_threshold: int = 5
    spend_cap_inr: float = 250.0
    window_seconds: float = 3600.0
    probe_timeout_seconds: float = 300.0

    def _state(self) -> tuple[BreakerState, int]:
        row = self.store.one(
            "SELECT state, consecutive_failures FROM breaker_state WHERE agent_version=?",
            (self.agent_version,),
        )
        if row is None:
            return BreakerState.CLOSED, 0
        return BreakerState(row["state"]), int(row["consecutive_failures"])

    def _set(
        self,
        previous: BreakerState,
        state: BreakerState,
        failures: int,
        spend: float,
        *,
        actor: str = "runtime",
        reason: str,
    ) -> None:
        self.store.execute(
            "INSERT INTO breaker_state(agent_version, state, consecutive_failures,"
            " rolling_spend_inr) VALUES (?,?,?,?) ON CONFLICT(agent_version) DO UPDATE SET"
            " state=excluded.state, consecutive_failures=excluded.consecutive_failures,"
            " rolling_spend_inr=excluded.rolling_spend_inr, updated_at=CURRENT_TIMESTAMP",
            (self.agent_version, state.value, failures, spend),
        )
        if state != previous:
            self.store.execute(
                "DELETE FROM breaker_probe WHERE agent_version=?", (self.agent_version,)
            )
            if state == BreakerState.OPEN:
                incident = uuid4().hex
                self.store.execute(
                    "INSERT INTO breaker_incident(agent_version,incident_id) VALUES (?,?)"
                    " ON CONFLICT(agent_version) DO UPDATE SET incident_id=excluded.incident_id",
                    (self.agent_version, incident),
                )
                request = ChangeRequestService(self.store).create(
                    flag=f"breaker:{self.agent_version}",
                    environment="local",
                    current_state={"state": "open", "incident_id": incident},
                    proposed_state={"state": "half_open"},
                    action_type="RESET_BREAKER",
                    evidence={"breaker_incident": incident, "reason": reason},
                    supervisor_confidence=1.0,
                    grounding_valid=True,
                    priority="URGENT",
                    actor="breaker",
                    commit=False,
                )
                self.store.execute(
                    "INSERT INTO incidents(id,origin,evidence_json,proposed_at,request_id)"
                    " VALUES(?,'breaker',?,CURRENT_TIMESTAMP,?)",
                    (incident, json.dumps(request.evidence), request.id),
                )
            Ledger(self.store).append(
                "breaker_transition",
                actor=actor,
                subject_id=self.agent_version,
                payload={"from": previous.value, "to": state.value, "reason": reason},
                commit=False,
            )

    @property
    def blocks_llm(self) -> bool:
        return self._state()[0] == BreakerState.OPEN

    @property
    def incident_id(self) -> str | None:
        row = self.store.one(
            "SELECT incident_id FROM breaker_incident WHERE agent_version=?",
            (self.agent_version,),
        )
        return str(row["incident_id"]) if row else None

    def permits(self, trace_id: str) -> bool:
        """Recheck a previously admitted trace without claiming someone else's probe."""
        row = self.store.one(
            "SELECT s.state,p.trace_id,p.claimed_at FROM breaker_state s"
            " LEFT JOIN breaker_probe p USING(agent_version) WHERE s.agent_version=?",
            (self.agent_version,),
        )
        if not row or row["state"] == BreakerState.CLOSED:
            return True
        return (
            row["state"] == BreakerState.HALF_OPEN
            and row["trace_id"] == trace_id
            and time() - row["claimed_at"] <= self.probe_timeout_seconds
        )

    def admit(self, trace_id: str) -> bool:
        with self.store.transaction():
            self.store.execute("BEGIN IMMEDIATE")
            state, failures = self._state()
            if state != BreakerState.HALF_OPEN:
                return state == BreakerState.CLOSED
            now = time()
            claim = self.store.one(
                "SELECT trace_id, claimed_at FROM breaker_probe WHERE agent_version=?",
                (self.agent_version,),
            )
            if claim:
                if now - claim["claimed_at"] > self.probe_timeout_seconds:
                    self._set(state, BreakerState.OPEN, failures, 0, reason="probe timed out")
                    return False
                return claim["trace_id"] == trace_id
            self.store.execute(
                "INSERT INTO breaker_probe(agent_version,trace_id,claimed_at) VALUES (?,?,?)",
                (self.agent_version, trace_id, now),
            )
            return True

    def record(
        self,
        *,
        success: bool | None,
        spend_inr: float = 0.0,
        trace_id: str = "",
    ) -> bool:
        with self.store.transaction():
            self.store.execute("BEGIN IMMEDIATE")
            state, failures = self._state()
            if state == BreakerState.OPEN:
                return False
            if state == BreakerState.HALF_OPEN:
                claim = self.store.one(
                    "SELECT trace_id,claimed_at FROM breaker_probe WHERE agent_version=?",
                    (self.agent_version,),
                )
                if not claim or claim["trace_id"] != trace_id:
                    return False
                if time() - claim["claimed_at"] > self.probe_timeout_seconds:
                    self._set(state, BreakerState.OPEN, failures, 0, reason="probe timed out")
                    return True
            now = time()
            if spend_inr:
                self.store.execute(
                    "INSERT INTO breaker_spend(agent_version,recorded_at,amount_inr)"
                    " VALUES (?,?,?)",
                    (self.agent_version, now, spend_inr),
                )
            self.store.execute(
                "DELETE FROM breaker_spend WHERE agent_version=? AND recorded_at<=?",
                (self.agent_version, now - self.window_seconds),
            )
            spend = self.store.one(
                "SELECT COALESCE(SUM(amount_inr),0) AS spend FROM breaker_spend"
                " WHERE agent_version=?",
                (self.agent_version,),
            )
            total = float(spend["spend"]) if spend else 0.0
            if success is not None:
                failures = 0 if success else failures + 1
            transition, reason = state, "observation"
            if failures >= self.failure_threshold or total >= self.spend_cap_inr:
                transition, reason = BreakerState.OPEN, "failure or rolling spend limit"
            elif state == BreakerState.HALF_OPEN and success is not None:
                if success:
                    transition, reason = BreakerState.CLOSED, "approved probe succeeded"
                else:
                    transition, reason = BreakerState.OPEN, "approved probe failed"
            self._set(state, transition, failures, total, reason=reason)
            return transition == BreakerState.OPEN

    def finish(self, trace_id: str) -> None:
        if self._state()[0] == BreakerState.HALF_OPEN:
            self.record(success=False, trace_id=trace_id)

    def request_approved_probe(
        self, request_id: str, *, approval_secret: str | None = None
    ) -> None:
        """Consume a version-specific local approval once; no remote flag changes."""
        with self.store.transaction():
            self.store.execute("BEGIN IMMEDIATE")
            state, _ = self._state()
            if state != BreakerState.OPEN:
                raise ValueError("Only an open breaker can enter half-open state")
            incident = self.incident_id
            if not incident:
                raise PermissionError("A current breaker incident is required for reset")
            requests = ChangeRequestService(self.store, approval_secret=approval_secret)
            try:
                request = requests.get(request_id)
            except KeyError:
                raise PermissionError("A matching approved local reset is required") from None
            if not requests.verify_approval(request, signed=True):
                raise PermissionError("The breaker reset requires an authenticated approval")
            changed = self.store.execute(
                "UPDATE change_requests SET status='applied' WHERE id=? AND status='approved'"
                " AND action_type='RESET_BREAKER' AND flag=? AND environment='local'"
                " AND json_extract(current_state_json,'$.incident_id')=?",
                (request_id, f"breaker:{self.agent_version}", incident),
            )
            if changed.rowcount != 1:
                raise PermissionError("A matching approved local reset is required")
            self.store.execute(
                "UPDATE incidents SET applied_at=CURRENT_TIMESTAMP,verified_at=CURRENT_TIMESTAMP"
                " WHERE request_id=?",
                (request_id,),
            )
            self.store.execute(
                "DELETE FROM breaker_spend WHERE agent_version=?", (self.agent_version,)
            )
            self._set(
                state,
                BreakerState.HALF_OPEN,
                0,
                0,
                actor="approved-reset",
                reason=request_id,
            )
