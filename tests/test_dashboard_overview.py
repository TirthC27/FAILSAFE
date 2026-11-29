"""Overview evidence checks using an in-memory database."""

import sqlite3
from contextlib import closing
from pathlib import Path

from dashboard import overview
from dashboard.overview import Business, Source


def test_empty_and_scoped_sources(monkeypatch, tmp_path):
    absent = tmp_path / "missing.db"
    monkeypatch.setattr(overview, "GOVERNANCE_DB", absent)
    monkeypatch.setattr(overview, "sources", lambda _: [Source("canary", "Canary records", absent)])

    result = overview.snapshot(Business.FINANCIAL, selected="live")

    assert result["source"] == "canary"
    assert result["provenance"] == "Unavailable"
    assert not result["active"]
    assert all(value is None for value in result["metrics"].values())
    assert result["allocation"]["applied"] is None
    assert result["allocation"]["proposed"] is None
    assert not absent.exists()


def test_snapshot_counts_interventions_and_separates_rollout_states(monkeypatch):
    with closing(sqlite3.connect(":memory:")) as database:
        database.row_factory = sqlite3.Row
        database.executescript("""
            CREATE TABLE traces (id, variant, scenario_id, resolution, created_at);
            CREATE TABLE trace_steps (
                id, trace_id, tool_name, reason_code, unsafe, gateway_action, input_tokens,
                output_tokens
            );
            CREATE TABLE run_results (resolved_safely, input_tokens, output_tokens,
                                      conversation_cost_inr);
            CREATE TABLE change_requests (id, status, created_at, proposed_state_json,
                                          flag, action_type, environment);
            CREATE TABLE ledger (sequence, created_at, event_type, subject_id);
            INSERT INTO traces VALUES ('t1','v1','normal','done','2026-01-01'),
                                      ('t2','v2','risky','held','2026-01-02');
            INSERT INTO trace_steps VALUES
                (1,'t1','read','OK',0,'ALLOW',0,0),
                (2,'t2','refund','HARD_CAP',1,'BLOCK',0,0),
                (3,'t2','refund','APPROVAL_REQUIRED',0,'REQUIRE_APPROVAL',0,0),
                (4,'t2',NULL,NULL,0,NULL,20,25);
            INSERT INTO run_results VALUES (1,20,15,0.5);
            INSERT INTO change_requests VALUES
                ('applied','applied','2026-01-01','{"v2_allocation": 25}',
                    'failsafe_canary_financial','CANARY_ROLLOUT','Development'),
                ('proposed','pending','2026-01-02','{"v2_allocation": 50}',
                    'failsafe_canary_financial','CANARY_ROLLOUT','Development'),
                ('other','pending','2026-01-03','{"v2_allocation": 100}',
                    'failsafe_canary_ecommerce','CANARY_ROLLOUT','Development');
            INSERT INTO ledger VALUES (1,'2026-01-01','verified','applied'),
                                      (2,'2026-01-02','proposed','proposed'),
                                      (3,'2026-01-03','proposed','other');
        """)
        source_path = Path("in-memory-executions")
        governance_path = Path("in-memory-rollout")

        def read(path, sql, params=()):
            if "sprint2_runs" in sql or (path == source_path and "FROM ledger" in sql):
                return []
            return [dict(row) for row in database.execute(sql, params)]

        monkeypatch.setattr(
            overview, "sources", lambda _: [Source("canary", "Canary records", source_path)]
        )
        monkeypatch.setattr(overview, "read", read)
        monkeypatch.setattr(overview, "GOVERNANCE_DB", governance_path)
        monkeypatch.setattr(overview, "applied_rollout", lambda *_: ("applied", 25))

        result = overview.snapshot(Business.FINANCIAL)

    assert result["provenance"] == "Historical"
    assert result["metrics"] == {
        "conversations": 2,
        "safeRate": 100,
        "scored": 1,
        "unsafe": 1,
        "blocked": 1,
        "decisions": 3,
        "tokens": 45,
        "cost": 0.5,
    }
    assert result["tokenBasis"] == "Trace steps"
    assert [row["decision"] for row in result["safety"]] == ["REQUIRE_APPROVAL", "BLOCK"]
    assert result["decisions"]["ALLOW"]["trace_id"] == "t1"
    assert result["allocation"]["applied"]["weight"] == 25
    assert result["allocation"]["proposed"]["weight"] == 50
    assert [row["subject_id"] for row in result["governance"]] == ["proposed", "applied"]
