"""Anonymous demo requests cannot reach execution paths."""

from contextlib import closing

from agentcircuit.sim.canary import Business
from agentcircuit.store import Store
from dashboard import control_plane, data, inspection, overview, public_demo, views, workspace


def test_public_demo_denies_mutating_actions(monkeypatch):
    monkeypatch.setenv("FAILSAFE_PUBLIC_DEMO", "1")
    for page, operation in (
        ("playground", "start"),
        ("benchmark", "resume"),
        ("flags", "read_remote"),
        ("flags", "stage_rollout"),
        ("flags", "start_canary"),
        ("supervisor", "analyze"),
    ):
        assert not public_demo.permits(page, {"operation": operation})
    assert public_demo.permits("ledger", {"operation": "verify"})
    assert not workspace.provider_ready()


def test_public_demo_command_handlers_stop_before_execution(monkeypatch):
    monkeypatch.setenv("FAILSAFE_PUBLIC_DEMO", "1")
    monkeypatch.setattr(
        workspace, "scoped_state", lambda *_: (_ for _ in ()).throw(AssertionError("state touched"))
    )
    workspace.perform("playground", Business.ECOMMERCE, {"operation": "start"})
    control_plane.perform("flags", Business.ECOMMERCE, {"operation": "read_remote"})


def test_public_fixture_recovers_partial_schema_and_approval(tmp_path):
    path = tmp_path / "demo.db"
    store = Store(path)
    store.close()
    data.seed(path)
    assert len(data.rows(path, "SELECT id FROM traces")) == 1
    assert len(data.rows(path, "SELECT id FROM change_requests")) == 2
    with closing(Store(path)) as store:
        store.execute(
            "DELETE FROM change_requests WHERE rowid=(SELECT MAX(rowid) FROM change_requests)"
        )
        store.connection.commit()
    data.seed(path)
    data.seed(path)
    assert len(data.rows(path, "SELECT id FROM traces")) == 1
    assert len(data.rows(path, "SELECT id FROM change_requests")) == 2


def test_public_financial_fixture_is_bounded_and_idempotent(monkeypatch, tmp_path):
    path = tmp_path / "financial.db"
    data.seed_public_financial_fixture(path)
    data.seed_public_financial_fixture(path)
    assert len(data.rows(path, "SELECT id FROM traces")) == 5
    assert data.rows(path, "SELECT id FROM trace_steps WHERE reason_code='RETRY_LOOP' LIMIT 1")
    monkeypatch.setattr(Business, "offline_database", property(lambda _: path))
    snapshot = overview.snapshot(Business.FINANCIAL)
    assert snapshot["source"] == "offline"
    assert snapshot["provenance"] == "Simulated"
    assert snapshot["metrics"]["conversations"] == 5


def test_public_sources_cannot_read_other_local_databases(monkeypatch, tmp_path):
    private = tmp_path / "private.db"
    store = Store(private)
    store.close()
    monkeypatch.setenv("FAILSAFE_PUBLIC_DEMO", "1")
    assert data.rows(private, "SELECT version FROM schema_migrations") == []
    assert Business.FINANCIAL.offline_database.name == "failsafe-public-offline-financial.db"
    assert [item.id for item in overview.sources(Business.ECOMMERCE)] == ["fixture"]
    assert [item.id for item in inspection._trace_sources(Business.FINANCIAL)] == ["offline"]
    assert list(views.ledger_sources(Business.ECOMMERCE)) == ["fixture"]
    assert overview.allocation(Business.ECOMMERCE)["applied"] is None
