"""Focused Phase 5 evidence boundary checks."""

import sqlite3

from agentcircuit.governance.ledger import Ledger
from agentcircuit.store import Store
from dashboard import inspection


def test_ledger_verification_reads_isolated_chain_without_writing(tmp_path):
    path = tmp_path / "ledger.db"
    store = Store(path)
    try:
        Ledger(store).append("approval_decision", actor="fixture", subject_id="request-1",
                             payload={"decision": "approved"})
    finally:
        store.close()
    before = path.read_bytes()
    assert Ledger(inspection._ReadOnlyStore(path)).verify().ok
    assert path.read_bytes() == before
    with sqlite3.connect(path) as db:
        db.execute("UPDATE ledger SET event_type='changed' WHERE sequence=1")
    result = Ledger(inspection._ReadOnlyStore(path)).verify()
    assert not result.ok
    assert "content hash mismatch" in result.error


def test_ledger_projection_redacts_unknown_and_sensitive_fields():
    payload = {"decision": "approved", "flag": "safe_flag", "api_token": "secret",
               "customer": "private", "proposed_state": {"enabled": True, "password": "secret"}}
    assert inspection._redact(payload) == {
        "decision": "approved", "flag": "safe_flag", "proposed_state": {"enabled": True}
    }
