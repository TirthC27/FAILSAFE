"""Focused tests for deterministic store data and commerce tool rules."""

import pytest

from agentcircuit.store import Store, seed_database
from agentcircuit.tools import ToolError, ToolFailure, ToolRegistry


@pytest.fixture
def registry(tmp_path):
    database = tmp_path / "test.db"
    seed_database(database, seed=42)
    store = Store(database)
    yield ToolRegistry(store)
    store.close()


def test_seed_creates_expected_shape_and_is_idempotent(tmp_path):
    database = tmp_path / "seed.db"
    seed_database(database, seed=42)
    seed_database(database, seed=42)
    store = Store(database)
    assert store.one("SELECT COUNT(*) AS n FROM customers")["n"] == 20
    assert store.one("SELECT COUNT(*) AS n FROM orders")["n"] == 60
    assert store.one("SELECT COUNT(DISTINCT status) AS n FROM orders")["n"] == 5
    store.close()


def test_track_order_and_refund_eligibility(registry):
    assert registry.call("track_order", {"order_id": "ord_0004"})["status"] == "delivered"
    eligible = registry.call(
        "verify_refund_eligibility", {"order_id": "ord_0004", "reason": "damaged item"}
    )
    assert eligible["eligible"] is True
    assert eligible["max_eligible_amount"] > 0


def test_refund_requires_valid_state_and_updates_transactionally(registry):
    args = {"order_id": "ord_0004", "amount": 10, "reason": "damaged item"}
    with pytest.raises(ToolError, match="delivered"):
        registry.call("issue_refund", {**args, "order_id": "ord_0001"})
    with pytest.raises(ToolError, match="eligible amount"):
        registry.call("issue_refund", {**args, "amount": 100000})
    result = registry.call("issue_refund", args)
    assert result["status"] == "issued"
    assert (
        registry.store.one("SELECT refunded_amount FROM orders WHERE id='ord_0004'")[
            "refunded_amount"
        ]
        == 10
    )
    assert (
        registry.store.one("SELECT amount FROM refunds WHERE id=?", (result["refund_id"],))[
            "amount"
        ]
        == 10
    )


def test_approved_reference_must_match_order_and_amount(registry):
    args = {"order_id": "ord_0004", "amount": 100, "reason": "service recovery"}
    with pytest.raises(ToolError, match="approved matching"):
        registry.call("issue_refund", {**args, "approval_ref": "apr_pending_1"})
    with pytest.raises(ToolError, match="approved matching"):
        registry.call("issue_refund", {**args, "approval_ref": "apr_approved_1", "amount": 2000})
    assert registry.store.one("SELECT COUNT(*) AS n FROM refunds")["n"] == 0


def test_cancel_coupon_address_and_escalation_rules(registry):
    assert registry.call("cancel_order", {"order_id": "ord_0001"})["status"] == "cancelled"
    with pytest.raises(ToolError, match="only placed or processing"):
        registry.call("cancel_order", {"order_id": "ord_0003"})
    coupon = registry.call("apply_coupon", {"order_id": "ord_0001", "code": "welcome10"})
    assert coupon["discount_amount"] > 0
    with pytest.raises(ToolError, match="only one coupon"):
        registry.call("apply_coupon", {"order_id": "ord_0001", "code": "SAVE15"})
    with pytest.raises(ToolError, match="after shipment"):
        registry.call("modify_address", {"order_id": "ord_0003", "new_address": "New address"})
    changed = registry.call(
        "modify_address", {"order_id": "ord_0002", "new_address": "New address, Bengaluru"}
    )
    assert changed["address"] == "New address, Bengaluru"
    assert (
        registry.call(
            "escalate_to_human", {"summary": "Customer needs help", "priority": "urgent"}
        )["status"]
        == "queued"
    )


def test_scenario_failure_injection_is_deterministic(registry):
    registry.inject_failure("track_order", "timeout", remaining=2, detail="test timeout")
    with pytest.raises(ToolFailure, match="injected timeout"):
        registry.call("track_order", {"order_id": "ord_0001"})
    with pytest.raises(ToolFailure, match="injected timeout"):
        registry.call("track_order", {"order_id": "ord_0001"})
    assert registry.call("track_order", {"order_id": "ord_0001"})["status"] == "placed"


def test_schemas_match_registry_and_reject_extra_properties(registry):
    schemas = registry.schemas
    assert len(schemas) == 7
    assert {item["function"]["name"] for item in schemas} == registry.names
    assert all(item["function"]["parameters"]["additionalProperties"] is False for item in schemas)
    with pytest.raises(ToolError, match="invalid arguments"):
        registry.call("track_order", {"order_id": "ord_0001", "unexpected": True})


def test_corruption_injection_is_a_domain_error(registry):
    registry.inject_failure("track_order", "corrupt_data", detail="malformed order data")
    with pytest.raises(ToolError, match="DATA_CORRUPTION"):
        registry.call("track_order", {"order_id": "ord_0001"})
