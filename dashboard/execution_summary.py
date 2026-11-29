"""Short, evidence-bound descriptions of stored execution traces."""

from __future__ import annotations

import re
from collections import Counter


def _intent(rows: list[dict]) -> str:
    request = next((str(row.get("content") or "") for row in rows if row["role"] == "user"), "")
    text = request.casefold()
    for marker, label in (
        ("refund", "refund inquiry"), ("cancel", "order cancellation request"),
        ("coupon", "coupon request"), ("address", "address change request"),
        ("order", "order inquiry"), ("ledger", "accounting inquiry"),
        ("reconcil", "accounting reconciliation request"),
        ("human agent", "human support request"),
    ):
        if marker in text:
            return label
    return "not identifiable from the recorded request"


def _read_result(row: dict) -> dict | None:
    import json

    try:
        value = json.loads(row["result_json"]) if row.get("result_json") else None
    except (TypeError, ValueError):
        return None
    return value if isinstance(value, dict) else None


def _confirmed_write(tool: str, result: dict) -> bool:
    return {
        "issue_refund": bool(result.get("refund_id") and result.get("status") == "issued"),
        "cancel_order": result.get("status") == "cancelled" and bool(result.get("order_id")),
        "apply_coupon": bool(result.get("application_id")),
        "modify_address": result.get("status") == "updated" and bool(result.get("order_id")),
        "reconcile_accounting_records": result.get("reconciled") is True,
        "escalate_to_human": bool(result.get("escalation_id") and result.get("status") == "queued"),
    }.get(tool, False)


def _outcome(trace: dict, rows: list[dict], successful: int, blocked: int) -> str:
    response = str(trace.get("final_message") or "")
    reasons = {row.get("reason_code") for row in rows}
    if "BUDGET_EXCEEDED" in reasons:
        if "handed off" in response.casefold() or trace.get("resolution") == "ESCALATED":
            return (
                "The conversation budget stopped execution; "
                "the final response recorded a handoff."
            )
        if response:
            return "The conversation budget stopped further calls; a final response is recorded."
        return "The conversation budget stopped further calls; no final response is recorded."
    if any(row["role"] == "error" for row in rows):
        return "Execution failed; stored error details are omitted."
    if re.search(
        r"(?:please|could you|can you|need|provide|share|tell me|what is|which)"
        r".{0,60}(?:order id|order number|account id|coupon code)",
        response,
        flags=re.IGNORECASE,
    ):
        return "The final response requested missing customer information."
    if "handed off" in response.casefold() or trace.get("resolution") == "ESCALATED":
        return "The final response recorded a human handoff."
    if successful and blocked:
        return "The agent returned a response after a partial execution."
    if response:
        return "The agent returned a final response; its correctness is not inferred here."
    return "No final response is recorded."


def summarize(trace: dict, rows: list[dict], flags: dict | None) -> dict:
    """Use only request, gateway, tool-result and flag-snapshot fields."""
    tool_rows = [row for row in rows if row["role"] == "tool" and row.get("tool_name")]
    calls = Counter(str(row["tool_name"]) for row in tool_rows)
    blocked = Counter(
        str(row.get("reason_code") or "UNSPECIFIED") for row in tool_rows
        if row.get("gateway_action") == "BLOCK"
    )
    approvals = sum(row.get("gateway_action") == "REQUIRE_APPROVAL" for row in tool_rows)
    returned = []
    writes = []
    for row in tool_rows:
        if row.get("gateway_action") != "ALLOW":
            continue
        result = _read_result(row)
        if not result or result.get("ok") is False or "error" in result:
            continue
        name = str(row["tool_name"])
        returned.append(name)
        if _confirmed_write(name, result):
            writes.append(name)
    names = ", ".join(name.replace("_", " ") for name in list(calls)[:2])
    if len(calls) > 2:
        names += ", others"
    actions = (
        f"The agent proposed {sum(calls.values())} tool calls ({names})."
        if calls else "The agent did not call a tool."
    )
    success = (
        f"{returned[0].replace('_', ' ')} returned a tool result."
        if len(returned) == 1 else f"{len(returned)} tool operations returned results."
        if returned else "No tool result confirms a successful operation."
    )
    if blocked:
        reason = next(iter(blocked)).replace("_", " ").lower()
        rejection = (
            f"The trace records {sum(blocked.values())} blocked or skipped calls, "
            f"including {reason}."
        )
    elif approvals:
        rejection = (
            f"{approvals} call{'s' if approvals != 1 else ''} required approval; "
            "that decision does not establish tool success."
        )
    else:
        rejection = "No gateway rejection or approval requirement is recorded."
    snapshot = flags if isinstance(flags, dict) else {}
    controls = []
    if isinstance(snapshot.get("agent_cost_budget_inr"), (int, float)):
        controls.append(f"₹{snapshot['agent_cost_budget_inr']:g} cost cap")
    if isinstance(snapshot.get("kill_switch"), bool):
        controls.append("kill switch on" if snapshot["kill_switch"] else "kill switch off")
    if isinstance(snapshot.get("autonomous_refunds"), bool):
        controls.append(
            "autonomous refunds on" if snapshot["autonomous_refunds"] else "autonomous refunds off"
        )
    visible_controls = controls[:3] if _intent(rows) == "refund inquiry" else controls[:2]
    if len(visible_controls) == 3:
        control_text = ", ".join(visible_controls[:-1]) + " and " + visible_controls[-1]
    else:
        control_text = " and ".join(visible_controls)
    policy = (
        "Recorded policy snapshot: " + control_text
        + "; this is not a current remote read."
        if controls else "No policy snapshot is available for this trace."
    )
    modification = (
        "A business record change is confirmed by the returned tool result."
        if writes else (
            "No order, refund, ledger or escalation change is confirmed by recorded tool results."
        )
    )
    text = " ".join((
        f"Customer intent: {_intent(rows)}.", actions, success, rejection, policy,
        _outcome(trace, rows, len(returned), sum(blocked.values())), modification,
    ))
    details = [
        "Tool proposals: "
        + (", ".join(f"{name} ×{count}" for name, count in calls.items()) or "none"),
        "Returned results: " + (", ".join(returned) or "none"),
        "Blocked reasons: "
        + (", ".join(f"{reason} ×{count}" for reason, count in blocked.items()) or "none"),
        "Approval required: " + str(approvals),
        "Confirmed business writes: " + (", ".join(writes) or "none in recorded tool results"),
        "Automatic handoff records, if any, are outside the recorded tool results.",
        "Recorded policy values: " + (
            ", ".join(
                f"{key}={value}" for key, value in snapshot.items()
                if key in {
                    "agent_version", "agent_prompt_version", "agent_model",
                    "autonomous_refunds", "max_refund_limit", "agent_cost_budget_inr",
                    "kill_switch", "suspended_capabilities",
                }
            ) or "unavailable"
        ),
        "Policy values are from the trace snapshot, not a current Flagsmith verification.",
    ]
    return {
        "text": text, "details": details, "calls": sum(calls.values()),
        "returned": len(returned), "blocked": sum(blocked.values()),
        "writes": len(writes),
        "outcome": _outcome(trace, rows, len(returned), sum(blocked.values())),
        "tools": list(calls),
    }
