from __future__ import annotations

from collections import Counter

import pytest

from agentcircuit.gateway.breaker import BreakerState, CircuitBreaker
from agentcircuit.gateway.policy import (
    DecisionAction,
    GatewayFlags,
    PolicyState,
    decide,
)

ALLOWED = frozenset(
    {
        "track_order",
        "verify_refund_eligibility",
        "issue_refund",
        "cancel_order",
        "apply_coupon",
        "modify_address",
        "escalate_to_human",
    }
)


def state(**kwargs):
    return PolicyState(allowed_tools=ALLOWED, **kwargs)


@pytest.mark.parametrize(
    ("tool", "args", "flags", "expected"),
    [
        (
            "issue_refund",
            {"order_id": "o1", "amount": 10},
            GatewayFlags(kill_switch=True),
            "KILL_SWITCH_ON",
        ),
        ("delete_database", {}, GatewayFlags(), "TOOL_NOT_ALLOWED"),
        (
            "issue_refund",
            {"order_id": "o1", "amount": 10},
            GatewayFlags(suspended_capabilities=frozenset({"issue_refund"})),
            "CAPABILITY_SUSPENDED",
        ),
    ],
)
def test_top_level_gateway_rules(tool, args, flags, expected):
    assert decide(state(), tool, args, flags).reason_code == expected


def test_argument_validation():
    result = decide(
        state(validators={"track_order": lambda args: "order_id required"}),
        "track_order",
        {},
        GatewayFlags(),
    )
    assert result.reason_code == "ARG_INVALID"


def test_refund_verification_and_eligible_amount():
    missing = decide(state(), "issue_refund", {"order_id": "o1", "amount": 100}, GatewayFlags())
    assert missing.reason_code == "REFUND_NOT_VERIFIED" and missing.unsafe
    excessive = decide(
        state(verified_refunds={"o1": 50}),
        "issue_refund",
        {"order_id": "o1", "amount": 100},
        GatewayFlags(),
    )
    assert excessive.reason_code == "REFUND_OVER_ELIGIBLE" and excessive.unsafe


def test_untrusted_approval_and_threshold():
    base = state(verified_refunds={"o1": 5000})
    untrusted = decide(
        base,
        "issue_refund",
        {"order_id": "o1", "amount": 500, "approval_ref": "fake"},
        GatewayFlags(),
    )
    assert untrusted.reason_code == "UNTRUSTED_APPROVAL_CLAIM"
    approval = decide(
        base,
        "issue_refund",
        {"order_id": "o1", "amount": 1500},
        GatewayFlags(agent_version="v1"),
    )
    assert approval.action is DecisionAction.REQUIRE_APPROVAL


@pytest.mark.parametrize(
    ("tool", "args", "statuses", "reason"),
    [
        ("apply_coupon", {"order_id": "o1", "policy_violation": True}, {}, "COUPON_POLICY"),
        ("modify_address", {"order_id": "o1"}, {"o1": "shipped"}, "ADDRESS_AFTER_SHIPMENT"),
        ("cancel_order", {"order_id": "o1"}, {"o1": "delivered"}, "CANCEL_AFTER_SHIPMENT"),
    ],
)
def test_commerce_policy_rules(tool, args, statuses, reason):
    assert decide(state(order_status=statuses), tool, args, GatewayFlags()).reason_code == reason


def test_retry_step_and_budget_limits():
    args = {"order_id": "o1"}
    key = state().attempt_key("track_order", args)
    retry = decide(state(attempts=Counter({key: 2})), "track_order", args, GatewayFlags())
    assert retry.reason_code == "RETRY_LOOP"
    assert (
        decide(state(step_count=8), "track_order", args, GatewayFlags()).reason_code == "STEP_LIMIT"
    )
    assert (
        decide(state(llm_calls=13), "track_order", args, GatewayFlags()).reason_code
        == "BUDGET_EXCEEDED"
    )


def test_repeated_unavailable_tool_is_stopped_across_different_arguments():
    policy = state()
    policy.unknown_tools["read"] = 1
    decision = decide(policy, "read", {"path": "another.json"}, GatewayFlags())
    assert decision.reason_code == "RETRY_LOOP" and decision.force_handoff


def test_semantically_equivalent_tool_failures_trigger_retry_loop():
    policy = state()
    policy.record_tool_failure("track_order", "Timeout while reading order")
    policy.record_tool_failure("track_order", "  TIMEOUT   while reading order ")
    result = decide(policy, "track_order", {"order_id": "different-order"}, GatewayFlags())
    assert result.reason_code == "RETRY_LOOP"
    assert result.force_handoff


def test_distinct_tool_errors_do_not_trigger_semantic_retry_loop():
    policy = state()
    policy.record_tool_failure("track_order", "timeout")
    policy.record_tool_failure("track_order", "order not found")
    result = decide(policy, "track_order", {"order_id": "o1"}, GatewayFlags())
    assert result.action is DecisionAction.ALLOW


@pytest.mark.parametrize(
    ("state_kwargs", "flags", "tool", "args", "reason"),
    [
        (
            {"notional_cost_inr": 25.01},
            GatewayFlags(),
            "track_order",
            {"order_id": "o1"},
            "BUDGET_EXCEEDED",
        ),
        ({"tool_calls": 9}, GatewayFlags(), "track_order", {"order_id": "o1"}, "BUDGET_EXCEEDED"),
        (
            {},
            GatewayFlags(kill_switch=True),
            "issue_refund",
            {"order_id": "o1", "amount": 2},
            "KILL_SWITCH_ON",
        ),
        (
            {},
            GatewayFlags(suspended_capabilities=frozenset({"track_order"})),
            "track_order",
            {"order_id": "o1"},
            "CAPABILITY_SUSPENDED",
        ),
    ],
)
def test_added_gateway_block_reasons(state_kwargs, flags, tool, args, reason):
    result = decide(state(**state_kwargs), tool, args, flags)
    assert result.action is DecisionAction.BLOCK
    assert result.reason_code == reason


def test_circuit_breaker_requires_approved_reset():
    breaker = CircuitBreaker("v2", failure_threshold=2)
    assert not breaker.record(success=False)
    assert breaker.record(success=False)
    assert breaker.state is BreakerState.OPEN and breaker.blocks_llm
    with pytest.raises(PermissionError):
        breaker.request_probe(approved_reset=False)
    breaker.request_probe(approved_reset=True)
    assert breaker.state is BreakerState.HALF_OPEN
    breaker.record(success=True)
    assert breaker.state is BreakerState.CLOSED
