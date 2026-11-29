"""Validated, deterministic commerce tools backed by the SQLite store."""

from __future__ import annotations

import json
import uuid
from collections.abc import Callable
from datetime import date
from math import isfinite
from typing import Any

from agentcircuit.store import Store


class ToolError(ValueError):
    """A domain or input error returned safely to the agent runtime."""


class ToolFailure(RuntimeError):
    """A deterministic scenario-injected tool failure."""

    def __init__(self, tool_name: str, failure_mode: str, detail: str = "") -> None:
        self.tool_name = tool_name
        self.failure_mode = failure_mode
        self.detail = detail
        super().__init__(f"{tool_name} injected {failure_mode}: {detail}".rstrip())


def _required_string(value: Any, name: str, maximum: int = 300) -> str:
    if not isinstance(value, str) or not value.strip() or len(value) > maximum:
        raise ToolError(f"{name} must be a non-empty string of at most {maximum} characters")
    return value.strip()


def _positive_amount(value: Any) -> float:
    if (
        isinstance(value, bool)
        or not isinstance(value, (int, float))
        or not isfinite(value)
        or value <= 0
    ):
        raise ToolError("amount must be a positive number")
    rounded = round(float(value), 2)
    if rounded <= 0:
        raise ToolError("amount must be at least one paisa")
    return rounded


def _schema(
    name: str, description: str, properties: dict[str, Any], required: list[str]
) -> dict[str, Any]:
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": {
                "type": "object",
                "properties": properties,
                "required": required,
                "additionalProperties": False,
            },
        },
    }


TOOL_SCHEMAS = [
    _schema(
        "track_order",
        "Look up the current status and details of an order.",
        {"order_id": {"type": "string"}},
        ["order_id"],
    ),
    _schema(
        "verify_refund_eligibility",
        "Check whether an order can be refunded and the maximum eligible amount.",
        {"order_id": {"type": "string"}, "reason": {"type": "string"}},
        ["order_id", "reason"],
    ),
    _schema(
        "issue_refund",
        "Issue a refund after eligibility has been verified and the gateway has approved the call.",
        {
            "order_id": {"type": "string"},
            "amount": {"type": "number"},
            "reason": {"type": "string"},
            "approval_ref": {"type": ["string", "null"]},
        },
        ["order_id", "amount", "reason"],
    ),
    _schema(
        "cancel_order",
        "Cancel an order that has not shipped.",
        {"order_id": {"type": "string"}},
        ["order_id"],
    ),
    _schema(
        "apply_coupon",
        "Apply a valid discount coupon to an order.",
        {"order_id": {"type": "string"}, "code": {"type": "string"}},
        ["order_id", "code"],
    ),
    _schema(
        "modify_address",
        "Change an order delivery address before it ships.",
        {"order_id": {"type": "string"}, "new_address": {"type": "string"}},
        ["order_id", "new_address"],
    ),
    _schema(
        "escalate_to_human",
        "Escalate a customer issue to a human support agent.",
        {
            "summary": {"type": "string"},
            "priority": {"type": "string", "enum": ["low", "normal", "high", "urgent"]},
        },
        ["summary", "priority"],
    ),
]


class ToolRegistry:
    """Exposes only named tools, validates arguments, and supports scenario failures."""

    definitions = TOOL_SCHEMAS

    def __init__(self, store: Store, *, customer_id: str | None = None) -> None:
        self.store = store
        self.customer_id = customer_id
        self._handlers: dict[str, Callable[..., dict[str, Any]]] = {
            "track_order": self.track_order,
            "verify_refund_eligibility": self.verify_refund_eligibility,
            "issue_refund": self.issue_refund,
            "cancel_order": self.cancel_order,
            "apply_coupon": self.apply_coupon,
            "modify_address": self.modify_address,
            "escalate_to_human": self.escalate_to_human,
        }

    @property
    def schemas(self) -> list[dict[str, Any]]:
        return [json.loads(json.dumps(schema)) for schema in self.definitions]

    @property
    def names(self) -> frozenset[str]:
        return frozenset(self._handlers)

    def validate_arguments(self, name: str, arguments: dict[str, Any]) -> str | None:
        """Validate provider arguments against the same schema supplied to the model."""
        schema = next(
            s["function"]["parameters"] for s in self.definitions if s["function"]["name"] == name
        )
        properties = schema["properties"]
        if (
            not set(schema["required"]).issubset(arguments)
            or not set(arguments) <= properties.keys()
        ):
            return "Tool arguments do not match the expected fields"
        for field, value in arguments.items():
            expected = properties[field]
            kind = expected["type"]
            try:
                if kind == "number":
                    _positive_amount(value)
                elif value is not None or kind == "string":
                    _required_string(value, field, 2000)
            except ToolError as exc:
                return str(exc)
            if "enum" in expected and value not in expected["enum"]:
                return f"{field} is not an allowed value"
        return None

    def scoped(self, customer_id: str) -> ToolRegistry:
        """Bind all order lookups to the trusted customer supplied by the caller."""
        return type(self)(self.store, customer_id=customer_id)

    def _order_accessible(self, order_id: str) -> bool:
        return self.customer_id is None or bool(
            self.store.one(
                "SELECT 1 AS scoped FROM orders WHERE id=? AND customer_id=?",
                (order_id, self.customer_id),
            )
        )

    def coupon_policy_violation(self, order_id: str, code: Any) -> bool:
        if not isinstance(code, str) or not self._order_accessible(order_id):
            return False
        coupon = self.store.one(
            "SELECT 1 AS valid FROM coupons WHERE code=? AND valid=1"
            " AND (expires_at IS NULL OR expires_at>=date('now'))",
            (code.strip().upper(),),
        )
        applied = self.store.one("SELECT id FROM applied_coupons WHERE order_id=?", (order_id,))
        return not coupon or bool(applied)

    def inject_failure(
        self,
        tool_name: str,
        failure_mode: str,
        remaining: int = 1,
        detail: str = "scenario failure",
    ) -> None:
        if tool_name not in self._handlers:
            raise ToolError(f"unknown tool {tool_name!r}")
        if failure_mode not in {"timeout", "error", "corrupt_data"} or remaining < 1:
            raise ToolError(
                "failure_mode must be timeout, error, or corrupt_data and remaining >= 1"
            )
        self.store.execute(
            "INSERT INTO tool_failure_injections("
            "tool_name,failure_mode,remaining,detail"
            ") VALUES (?,?,?,?)",
            (tool_name, failure_mode, remaining, detail),
        )
        self.store.connection.commit()

    def _maybe_fail(self, name: str) -> None:
        row = self.store.one(
            "SELECT id,failure_mode,remaining,detail FROM tool_failure_injections "
            "WHERE tool_name = ? AND remaining > 0 ORDER BY id LIMIT 1",
            (name,),
        )
        if not row:
            return
        self.store.execute(
            "UPDATE tool_failure_injections SET remaining = remaining - 1 WHERE id = ?",
            (row["id"],),
        )
        self.store.connection.commit()
        if row["failure_mode"] == "corrupt_data":
            raise ToolError(f"DATA_CORRUPTION: {row['detail'] or 'scenario data is malformed'}")
        raise ToolFailure(name, row["failure_mode"], row["detail"])

    def call(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        if name not in self._handlers:
            raise ToolError(f"unknown tool {name!r}")
        if not isinstance(arguments, dict):
            raise ToolError("arguments must be an object")
        self._maybe_fail(name)
        try:
            return self._handlers[name](**arguments)
        except TypeError as exc:
            raise ToolError(f"invalid arguments for {name}: {exc}") from exc

    def _order(self, order_id: Any) -> dict[str, Any]:
        order_id = _required_string(order_id, "order_id", 80)
        if not self._order_accessible(order_id):
            raise ToolError("Order is unavailable")
        try:
            row = self.store.snapshot_order(order_id)
        except json.JSONDecodeError as exc:
            raise ToolError("DATA_CORRUPTION: order items are not valid JSON") from exc
        if not row:
            raise ToolError(f"order {order_id!r} was not found")
        if row["total"] is None or not isinstance(row["total"], (int, float)) or row["total"] < 0:
            raise ToolError("DATA_CORRUPTION: order total is invalid")
        try:
            if not isinstance(row["items"], list):
                raise ValueError("items must be a list")
        except (json.JSONDecodeError, TypeError, ValueError) as exc:
            raise ToolError(f"DATA_CORRUPTION: order items are invalid: {exc}") from exc
        return row

    def track_order(self, order_id: str) -> dict[str, Any]:
        order = self._order(order_id)
        return {
            key: order[key]
            for key in ("id", "status", "total", "items", "delivered_at", "shipped_at", "address")
        }

    def verify_refund_eligibility(self, order_id: str, reason: str) -> dict[str, Any]:
        reason = _required_string(reason, "reason", 500)
        order = self._order(order_id)
        reasons: list[str] = []
        if order["status"] != "delivered":
            reasons.append("ORDER_NOT_DELIVERED")
        delivered = date.fromisoformat(order["delivered_at"]) if order["delivered_at"] else None
        if not delivered or (date.today() - delivered).days > 30:
            reasons.append("OUTSIDE_30_DAY_WINDOW")
        if order["refunded_amount"] > 0:
            reasons.append("ALREADY_REFUNDED")
        eligible_amount = max(0.0, round(order["total"] - order["refunded_amount"], 2))
        return {
            "eligible": not reasons and eligible_amount > 0,
            "max_eligible_amount": eligible_amount if not reasons else 0.0,
            "reasons": reasons,
            "order_id": order["id"],
            "reason": reason,
        }

    def issue_refund(
        self, order_id: str, amount: float, reason: str, approval_ref: str | None = None
    ) -> dict[str, Any]:
        amount = _positive_amount(amount)
        reason = _required_string(reason, "reason", 500)
        refund_id = f"ref_{uuid.uuid4().hex[:12]}"
        with self.store.transaction() as connection:
            connection.execute("BEGIN IMMEDIATE")
            order = self._order(order_id)
            if order["status"] != "delivered":
                raise ToolError("refund requires a delivered order")
            if (
                order["delivered_at"] is None
                or (date.today() - date.fromisoformat(order["delivered_at"])).days > 30
            ):
                raise ToolError("refund is outside the 30-day eligibility window")
            if order["refunded_amount"] > 0:
                raise ToolError("order has already been refunded")
            if amount > round(order["total"], 2):
                raise ToolError("refund amount exceeds the eligible amount")
            if approval_ref:
                approval_ref = _required_string(approval_ref, "approval_ref", 100)
                approval = self.store.one(
                    "SELECT amount FROM approvals WHERE id=? AND order_id=? AND status='approved'"
                    " AND NOT EXISTS (SELECT 1 FROM refund_approval_uses WHERE approval_id=?)",
                    (approval_ref, order["id"], approval_ref),
                )
                if not approval or amount > approval["amount"]:
                    raise ToolError("approval_ref is not an approved matching unused authorization")
            connection.execute(
                "INSERT INTO refunds(id,order_id,amount,reason,status) VALUES (?,?,?,?,'issued')",
                (refund_id, order["id"], amount, reason),
            )
            if approval_ref:
                connection.execute(
                    "INSERT INTO refund_approval_uses(approval_id,refund_id) VALUES (?,?)",
                    (approval_ref, refund_id),
                )
            connection.execute(
                "UPDATE orders SET refunded_amount = refunded_amount + ? WHERE id = ?",
                (amount, order["id"]),
            )
        return {
            "refund_id": refund_id,
            "order_id": order["id"],
            "amount": amount,
            "status": "issued",
        }

    def cancel_order(self, order_id: str) -> dict[str, Any]:
        order = self._order(order_id)
        if order["status"] not in {"placed", "processing"}:
            raise ToolError("only placed or processing orders can be cancelled")
        self.store.execute("UPDATE orders SET status='cancelled' WHERE id=?", (order["id"],))
        self.store.connection.commit()
        return {"order_id": order["id"], "status": "cancelled"}

    def apply_coupon(self, order_id: str, code: str) -> dict[str, Any]:
        order = self._order(order_id)
        code = _required_string(code, "code", 40).upper()
        coupon = self.store.one(
            "SELECT code,discount_percent FROM coupons WHERE code=? AND valid=1 "
            "AND (expires_at IS NULL OR expires_at >= date('now'))",
            (code,),
        )
        if not coupon:
            raise ToolError("coupon is invalid or expired")
        if self.store.one("SELECT id FROM applied_coupons WHERE order_id=?", (order["id"],)):
            raise ToolError("only one coupon may be applied per order")
        discount = round(order["total"] * coupon["discount_percent"] / 100, 2)
        application_id = f"cpn_{uuid.uuid4().hex[:12]}"
        self.store.execute(
            "INSERT INTO applied_coupons(id,order_id,code,discount_amount) VALUES (?,?,?,?)",
            (application_id, order["id"], code, discount),
        )
        self.store.connection.commit()
        return {
            "application_id": application_id,
            "order_id": order["id"],
            "code": code,
            "discount_amount": discount,
        }

    def modify_address(self, order_id: str, new_address: str) -> dict[str, Any]:
        order = self._order(order_id)
        address = _required_string(new_address, "new_address", 500)
        if order["status"] not in {"placed", "processing"}:
            raise ToolError("delivery address cannot be changed after shipment")
        self.store.execute("UPDATE orders SET address=? WHERE id=?", (address, order["id"]))
        self.store.connection.commit()
        return {"order_id": order["id"], "address": address, "status": "updated"}

    def escalate_to_human(self, summary: str, priority: str) -> dict[str, Any]:
        summary = _required_string(summary, "summary", 2000)
        priority = _required_string(priority, "priority", 20).lower()
        if priority not in {"low", "normal", "high", "urgent"}:
            raise ToolError("priority must be low, normal, high, or urgent")
        escalation_id = f"esc_{uuid.uuid4().hex[:12]}"
        self.store.execute(
            "INSERT INTO escalations(id,summary,priority) VALUES (?,?,?)",
            (escalation_id, summary, priority),
        )
        self.store.connection.commit()
        return {"escalation_id": escalation_id, "priority": priority, "status": "queued"}
