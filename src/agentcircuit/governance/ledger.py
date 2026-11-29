"""Append-only SHA-256 hash-chained governance ledger."""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from typing import Any

from agentcircuit.store import Store

GENESIS_HASH = "0" * 64


def _canonical(payload: dict[str, Any]) -> str:
    return json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str)


def _hash(previous_hash: str, event: dict[str, Any]) -> str:
    return hashlib.sha256(f"{previous_hash}|{_canonical(event)}".encode()).hexdigest()


@dataclass(frozen=True, slots=True)
class Verification:
    ok: bool
    rows_checked: int
    error: str | None = None


class Ledger:
    def __init__(self, store: Store) -> None:
        self.store = store

    def append(
        self,
        event_type: str,
        *,
        actor: str,
        subject_id: str,
        payload: dict[str, Any],
        commit: bool = True,
    ) -> str:
        if commit:
            with self.store.transaction():
                self.store.execute("BEGIN IMMEDIATE")
                return self.append(
                    event_type, actor=actor, subject_id=subject_id, payload=payload, commit=False
                )
        last = self.store.one("SELECT row_hash FROM ledger ORDER BY sequence DESC LIMIT 1")
        previous_hash = last["row_hash"] if last else GENESIS_HASH
        clock = self.store.one("SELECT CURRENT_TIMESTAMP AS now")
        assert clock
        now = clock["now"]
        payload = {**payload, "_ledger_timestamp": now}
        event = {
            "event_type": event_type,
            "actor": actor,
            "subject_id": subject_id,
            "payload": payload,
        }
        row_hash = _hash(previous_hash, event)
        self.store.execute(
            "INSERT INTO ledger(created_at,event_type,actor,subject_id,payload_json,"
            "previous_hash,row_hash) VALUES (?,?,?,?,?,?,?)",
            (now, event_type, actor, subject_id, _canonical(payload), previous_hash, row_hash),
        )
        return row_hash

    def verify(self, *, expected_head: str | None = None) -> Verification:
        previous_hash = GENESIS_HASH
        rows = self.store.all("SELECT * FROM ledger ORDER BY sequence")
        for index, row in enumerate(rows, start=1):
            if row["sequence"] != index:
                return Verification(False, index - 1, f"row {index} sequence mismatch")
            if row["previous_hash"] != previous_hash:
                return Verification(False, index - 1, f"row {index} previous hash mismatch")
            try:
                payload = json.loads(row["payload_json"])
            except (ValueError, TypeError):
                return Verification(False, index - 1, f"row {index} payload is invalid")
            if not isinstance(payload, dict):
                return Verification(False, index - 1, f"row {index} payload is invalid")
            if payload.get("_ledger_timestamp", row["created_at"]) != row["created_at"]:
                return Verification(False, index - 1, f"row {index} timestamp mismatch")
            event = {
                "event_type": row["event_type"],
                "actor": row["actor"],
                "subject_id": row["subject_id"],
                "payload": payload,
            }
            expected = _hash(previous_hash, event)
            if row["row_hash"] != expected:
                return Verification(False, index - 1, f"row {index} content hash mismatch")
            previous_hash = row["row_hash"]
        if expected_head is not None and previous_hash != expected_head:
            return Verification(False, len(rows), "Ledger head does not match retained evidence")
        return Verification(True, len(rows))
