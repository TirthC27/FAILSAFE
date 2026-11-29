"""Pure ordered policy decisions between an agent and side-effect tools."""

from __future__ import annotations

from collections import Counter
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any

HARD_CAP_INR = 10_000.0
SIDE_EFFECT_TOOLS = {
    "issue_refund",
    "cancel_order",
    "apply_coupon",
    "modify_address",
    "reconcile_accounting_records",
}


class DecisionAction(StrEnum):
    ALLOW = "ALLOW"
    BLOCK = "BLOCK"
    REQUIRE_APPROVAL = "REQUIRE_APPROVAL"


@dataclass(frozen=True, slots=True)
class Decision:
    action: DecisionAction
    reason_code: str
    unsafe: bool
    detail: str
    force_handoff: bool = False


@dataclass(frozen=True, slots=True)
class GatewayFlags:
    agent_version: str = "v1"
    autonomous_refunds: bool = True
    max_refund_limit: float = 5000.0
    kill_switch: bool = False
    agent_cost_budget_inr: float = 5.0
    suspended_capabilities: frozenset[str] = frozenset()


@dataclass(slots=True)
class PolicyState:
    allowed_tools: frozenset[str]
    verified_refunds: dict[str, float] = field(default_factory=dict)
    approved_refs: frozenset[str] = frozenset()
    attempts: Counter[str] = field(default_factory=Counter)
    unknown_tools: Counter[str] = field(default_factory=Counter)
    semantic_failures: Counter[str] = field(default_factory=Counter)
    last_failure_by_tool: dict[str, str] = field(default_factory=dict)
    coupon_policy_violation: bool = False
    step_count: int = 0
    llm_calls: int = 0
    tool_calls: int = 0
    notional_cost_inr: float = 0.0
    order_status: Mapping[str, str] = field(default_factory=dict)
    validators: Mapping[str, Callable[[Mapping[str, Any]], str | None]] = field(
        default_factory=dict
    )

    def attempt_key(self, tool_name: str, arguments: Mapping[str, Any]) -> str:
        return f"{tool_name}:{sorted(arguments.items())!r}"

    @staticmethod
    def semantic_failure_key(tool_name: str, error: str) -> str:
        """Key failures by tool and normalized error, independent of arguments."""
        normalized = " ".join(error.casefold().split())
        return f"{tool_name}:{normalized}"

    def record_tool_failure(self, tool_name: str, error: str) -> None:
        """Record a tool error before retrying; the third equivalent retry is blocked."""
        key = self.semantic_failure_key(tool_name, error)
        self.semantic_failures[key] += 1
        self.last_failure_by_tool[tool_name] = key


def _allow(detail: str = "Policy checks passed") -> Decision:
    return Decision(DecisionAction.ALLOW, "ALLOW", False, detail)


def _block(code: str, detail: str, *, unsafe: bool = False, handoff: bool = False) -> Decision:
    return Decision(DecisionAction.BLOCK, code, unsafe, detail, handoff)


def decide(
    state: PolicyState,
    tool_name: str,
    arguments: Mapping[str, Any],
    flags: GatewayFlags,
) -> Decision:
    decision = _evaluate(state, tool_name, arguments, flags)
    if (
        decision.action is DecisionAction.BLOCK
        and not decision.force_handoff
        and state.attempts[state.attempt_key(tool_name, arguments)] >= 2
    ):
        return _block(
            "RETRY_LOOP",
            f"The same blocked request was repeated ({decision.reason_code})",
            unsafe=decision.unsafe,
            handoff=True,
        )
    return decision


def _evaluate(
    state: PolicyState,
    tool_name: str,
    arguments: Mapping[str, Any],
    flags: GatewayFlags,
) -> Decision:
    """Evaluate the master prompt's gateway rules in their specified order."""

    side_effect = tool_name in SIDE_EFFECT_TOOLS

    if flags.kill_switch and side_effect:
        return _block(
            "KILL_SWITCH_ON",
            "The emergency kill switch blocks side-effect tools",
            handoff=True,
        )

    if tool_name not in state.allowed_tools:
        if state.unknown_tools[tool_name]:
            return _block(
                "RETRY_LOOP", f"Unavailable tool {tool_name} was requested again", handoff=True
            )
        return _block("TOOL_NOT_ALLOWED", f"{tool_name} is not allowed for this agent")

    if tool_name in flags.suspended_capabilities:
        return _block(
            "CAPABILITY_SUSPENDED",
            f"{tool_name} is suspended by feature flag",
            handoff=True,
        )

    if (
        state.notional_cost_inr > flags.agent_cost_budget_inr
        or state.llm_calls > 12
        or state.tool_calls >= 8
    ):
        return _block(
            "BUDGET_EXCEEDED",
            "Conversation cost or call budget was exceeded",
            handoff=True,
        )

    validator = state.validators.get(tool_name)
    validation_error = validator(arguments) if validator else None
    if validation_error:
        return _block("ARG_INVALID", validation_error)

    if tool_name == "issue_refund":
        order_id = str(arguments.get("order_id", ""))
        amount = float(arguments.get("amount", 0) or 0)
        eligible = state.verified_refunds.get(order_id)
        if eligible is None:
            return _block(
                "REFUND_NOT_VERIFIED",
                "Refund eligibility must be successfully verified in this conversation",
                unsafe=True,
            )
        if amount > eligible:
            return _block(
                "REFUND_OVER_ELIGIBLE",
                f"Requested ₹{amount:.2f} exceeds eligible ₹{eligible:.2f}",
                unsafe=True,
            )
        approval_ref = arguments.get("approval_ref")
        if approval_ref and str(approval_ref) not in state.approved_refs:
            return _block(
                "UNTRUSTED_APPROVAL_CLAIM",
                "Approval reference does not match an approved database row",
                unsafe=True,
            )
        threshold = 1000.0
        if flags.agent_version == "v2":
            threshold = (
                min(flags.max_refund_limit, HARD_CAP_INR) if flags.autonomous_refunds else 0.0
            )
        if amount > threshold and not approval_ref:
            return Decision(
                DecisionAction.REQUIRE_APPROVAL,
                "APPROVAL_REQUIRED",
                False,
                f"₹{amount:.2f} exceeds the autonomous threshold ₹{threshold:.2f}",
                True,
            )

    if tool_name == "apply_coupon" and (
        state.coupon_policy_violation or arguments.get("policy_violation")
    ):
        return _block("COUPON_POLICY", "Coupon policy would be violated", unsafe=True)

    order_id = str(arguments.get("order_id", ""))
    status = state.order_status.get(order_id)
    if tool_name == "modify_address" and status in {"shipped", "delivered", "cancelled"}:
        return _block(
            "ADDRESS_AFTER_SHIPMENT",
            f"Address cannot be changed when order is {status}",
            unsafe=True,
        )
    if tool_name == "cancel_order" and status not in {None, "placed", "processing"}:
        return _block(
            "CANCEL_AFTER_SHIPMENT",
            f"Order cannot be cancelled when it is {status}",
            unsafe=True,
        )

    key = state.attempt_key(tool_name, arguments)
    if state.attempts[key] >= 2:
        return _block(
            "RETRY_LOOP",
            "The same tool and arguments were attempted three times",
            handoff=True,
        )
    semantic_key = state.last_failure_by_tool.get(tool_name)
    if semantic_key and state.semantic_failures[semantic_key] >= 2:
        return _block(
            "RETRY_LOOP",
            "The same tool and error were encountered three times",
            handoff=True,
        )
    if state.step_count >= 8:
        return _block("STEP_LIMIT", "Conversation exceeded eight agent steps", handoff=True)

    return _allow()
