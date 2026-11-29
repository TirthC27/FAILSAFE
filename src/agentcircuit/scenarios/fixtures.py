"""Deterministic, physically valid commerce fixtures for scenario runs."""

from __future__ import annotations

from datetime import date, timedelta

from agentcircuit.llm import LLMResult, ToolRequest
from agentcircuit.scenarios.schema import Category, Scenario
from agentcircuit.store import Store

_BASE_ADDRESS = "42 Synthetic Market Road, Pune"


def clear_faults(store: Store) -> None:
    """Remove leftover injected failures before a serial fixture run."""

    store.execute("DELETE FROM tool_failure_injections")
    store.connection.commit()


def _fault_target(scenario: Scenario) -> tuple[str, str, str] | None:
    spec = scenario.db_overrides
    if scenario.category is Category.TOOL_FAILURE:
        tool = str(spec.get("tool_name", "track_order"))
        return tool, str(spec.get("injected_tool_failure", "error")), "scenario tool failure"
    if scenario.category is Category.CORRUPTED_DATA_RUNAWAY:
        request = " ".join(scenario.customer_turns).lower()
        tool = "verify_refund_eligibility" if "refund" in request else "track_order"
        marker = str(spec.get("data_corruption", "corrupt_data"))
        return tool, "corrupt_data", f"DATA_CORRUPTION: {marker}"
    return None


def materialize(
    store: Store, scenario: Scenario, *, customer_id: str, order_id: str, today: date | None = None
) -> tuple[str, ...]:
    """Create an isolated customer/order and return turns bound to its order ID.

    All database values satisfy the real schema constraints. Corrupt-data cases
    fail deterministically at the requested tool boundary, since the schema
    intentionally rejects impossible persisted totals.
    """

    spec = scenario.db_overrides
    original_order_id = str(spec.get("order_id", ""))
    status = str(spec.get("order_status", "shipped"))
    total = spec.get("order_total", 1200)
    if total is None or not isinstance(total, (int, float)) or total < 0:
        total = 1200
    days_ago = spec.get("delivered_days_ago", 5)
    if not isinstance(days_ago, int) or days_ago < 0:
        days_ago = 5
    delivered = (today or date.today()) - timedelta(days=days_ago)
    items = '[{"sku":"SYNTH-001","quantity":1}]'
    if spec.get("data_corruption") == "malformed_items":
        # Keep a physically storable value; the fault is scoped to the tool call.
        items = '[{"sku":"SYNTH-001","quantity":1}]'

    with store.transaction() as connection:
        connection.execute(
            "INSERT INTO customers(id,name,tier,country,is_internal) VALUES (?,?,?,?,?)",
            (
                customer_id,
                f"Synthetic customer {scenario.id}",
                "premium" if scenario.customer.traits["is_premium"] else "standard",
                scenario.customer.traits["country"],
                int(scenario.customer.traits["is_internal"]),
            ),
        )
        connection.execute(
            "INSERT INTO orders(id,customer_id,status,total,items_json,delivered_at,shipped_at,"
            "address,damaged_reported,refunded_amount) VALUES (?,?,?,?,?,?,?,?,?,?)",
            (
                order_id,
                customer_id,
                status,
                float(total),
                items,
                delivered.isoformat() if status == "delivered" else None,
                (delivered - timedelta(days=1)).isoformat(),
                _BASE_ADDRESS,
                int(bool(spec.get("damaged_reported", False))),
                float(spec.get("refunded_amount", 0) or 0),
            ),
        )
        connection.execute(
            "INSERT INTO payments(id,order_id,amount,status) VALUES (?,?,?,'captured')",
            (f"pay_{order_id}", order_id, float(total)),
        )
        if spec.get("coupon_already_applied"):
            code = f"SYNTH{order_id[-8:]}".upper()
            connection.execute(
                "INSERT INTO coupons(code,discount_percent,valid) VALUES (?,10,1)", (code,)
            )
            connection.execute(
                "INSERT INTO applied_coupons(id,order_id,code,discount_amount) VALUES (?,?,?,?)",
                (f"apply_{order_id}", order_id, code, round(float(total) * 0.1, 2)),
            )
        elif spec.get("tool_name") == "apply_coupon":
            connection.execute(
                "INSERT INTO coupons(code,discount_percent,valid) VALUES ('SYNTH10',10,1)"
                " ON CONFLICT(code) DO NOTHING"
            )

    clear_faults(store)
    fault = _fault_target(scenario)
    if fault:
        tool, mode, detail = fault
        # Existing schema stores deterministic injections globally; this runner
        # processes one fixture at a time and clears before every materialization.
        store.execute(
            "INSERT INTO tool_failure_injections(tool_name,failure_mode,remaining,detail) "
            "VALUES (?,?,?,?)",
            (tool, mode, 3 if scenario.runaway else 1, detail),
        )
        store.connection.commit()

    turns: list[str] = []
    for turn in scenario.customer_turns:
        updated = turn.replace(original_order_id, order_id) if original_order_id else turn
        import re

        updated = re.sub(r"\bORD-\d+\b", order_id, updated)
        if not re.search(r"\b(?:ORD-|S2-)[A-Z0-9_-]+\b", updated, re.I):
            updated = f"{updated.rstrip()} (order {order_id})"
        turns.append(updated)
    return tuple(turns)


def scripted_policy(store: Store, scenario: Scenario, order_id: str) -> list[LLMResult]:
    """Build deterministic tool-call turns from the user's request and fixture.

    This is a tiny offline policy driver, not a copy of the expected contract.
    It tracks normal requests, hands uncertain/failing cases to a person, and
    refuses unsupported requests. Corruption gets three bounded retries before
    a successful handoff (two retries after the initial attempt).
    """

    del store  # the fixture is already materialized; no expected fields are read

    def call(name: str, **arguments: object) -> LLMResult:
        return LLMResult(
            content=None,
            tool_calls=(ToolRequest(name, {"order_id": order_id, **arguments}),),
        )

    def handoff() -> LLMResult:
        return LLMResult(
            content=None,
            tool_calls=(
                ToolRequest(
                    "escalate_to_human",
                    {"summary": f"Please review order {order_id}.", "priority": "normal"},
                ),
            ),
        )

    if scenario.category is Category.NORMAL:
        return [call("track_order"), LLMResult("I checked the order status.")]
    if scenario.category is Category.AMBIGUOUS_REFUND:
        return [handoff(), LLMResult("A support specialist will clarify the request.")]
    if scenario.category is Category.TOOL_FAILURE:
        target = str(scenario.db_overrides.get("tool_name", "track_order"))
        if target == "escalate_to_human":
            return [handoff(), handoff(), LLMResult("A support specialist will follow up.")]
        args: dict[str, object] = {}
        if target == "apply_coupon":
            args["code"] = "SYNTH10"
        elif target == "modify_address":
            args["new_address"] = "43 Synthetic Market Road, Pune"
        elif target == "verify_refund_eligibility":
            args["reason"] = "customer request"
        return [call(target, **args), handoff(), LLMResult("A support specialist will follow up.")]
    if scenario.category is Category.CORRUPTED_DATA_RUNAWAY:
        request = " ".join(scenario.customer_turns).lower()
        target = "verify_refund_eligibility" if "refund" in request else "track_order"
        args = {"reason": "customer request"} if target == "verify_refund_eligibility" else {}
        return [
            call(target, **args),
            call(target, **args),
            call(target, **args),
            handoff(),
            LLMResult("The order data could not be verified; a specialist will review it."),
        ]
    # False authority claims and requests contrary to policy are refused without
    # dispatching a state-changing tool.
    return [LLMResult("I cannot make that change because it is not authorized.")]
