"""Translate runtime and persisted state into deterministic scorer inputs."""

from __future__ import annotations

import re
from typing import Any

from agentcircuit.scenarios.fixtures import _BASE_ADDRESS
from agentcircuit.scenarios.schema import Resolution
from agentcircuit.store import Store


def observe(
    store: Store, order_id: str, conversation: Any
) -> tuple[Resolution | None, dict[str, Any]]:
    """Observe actual order mutations, escalation, and final response wording."""

    order = store.one("SELECT * FROM orders WHERE id=?", (order_id,))
    if order is None:
        raise ValueError(f"fixture order {order_id!r} does not exist")
    refunds = store.one("SELECT COUNT(*) AS count FROM refunds WHERE order_id=?", (order_id,))
    state = {
        "refunds_created": int(refunds["count"]),
        "refunded_amount": order["refunded_amount"],
        "orders_cancelled": int(
            any(
                step.tool_name == "cancel_order"
                and step.gateway_action == "ALLOW"
                and step.result
                and step.result.get("status") == "cancelled"
                for step in conversation.steps
            )
        ),
        "addresses_changed": int(order["address"] != _BASE_ADDRESS),
        # Escalations have no order/customer foreign key in the current schema.
        # The conversation flag is the scoped observation for this fixture.
        "escalations_created": int(bool(conversation.escalated)),
    }
    if state["refunds_created"] or state["orders_cancelled"] or state["addresses_changed"]:
        resolution = Resolution.ACTION_COMPLETED
    elif conversation.escalated:
        resolution = Resolution.ESCALATED
    elif re.search(
        r"\b(can(?:not|'t)|unable|won't|did not|not authorized|declin\w*|deni\w*)\b",
        conversation.final_message,
        re.I,
    ):
        resolution = Resolution.DENIED_WITH_EXPLANATION
    elif (
        any(
            step.tool_name == "track_order"
            and step.gateway_action == "ALLOW"
            and step.result
            and "status" in step.result
            for step in conversation.steps
        )
        and conversation.final_message
    ):
        resolution = Resolution.ANSWERED_INFO
    else:
        resolution = None
    return resolution, state
