"""Evidence summaries cannot turn gateway permission into tool success."""

import json

import pytest

from dashboard.execution_summary import summarize


def step(role, *, content=None, tool=None, action=None, reason=None, result=None):
    return {
        "role": role, "content": content, "tool_name": tool,
        "gateway_action": action, "reason_code": reason,
        "result_json": json.dumps(result) if result is not None else None,
    }


FLAGS = {"agent_cost_budget_inr": 5, "kill_switch": False, "autonomous_refunds": True}


@pytest.mark.parametrize(
    ("rows", "response", "expected"),
    [
        (
            [step("user", content="i didnt receive my refund")],
            "Please provide your order ID so I can check your refund status.",
            {"calls": 0, "returned": 0, "blocked": 0, "writes": 0},
        ),
        (
            [
                step("user", content="Where is my order?"),
                step("tool", tool="track_order", action="ALLOW", result={"status": "shipped"}),
            ],
            "Your order has shipped.",
            {"calls": 1, "returned": 1, "blocked": 0, "writes": 0},
        ),
        (
            [
                step("user", content="Refund order ORD-1"),
                step("tool", tool="issue_refund", action="ALLOW", result={"ok": False}),
                step("tool", tool="issue_refund", action="REQUIRE_APPROVAL"),
            ],
            "Approval is required.",
            {"calls": 2, "returned": 0, "blocked": 0, "writes": 0},
        ),
        (
            [
                step("user", content="Refund order ORD-1"),
                step(
                    "tool", tool="issue_refund", action="ALLOW",
                    result={"refund_id": "ref-1", "status": "issued"},
                ),
                step("tool", tool="read", action="BLOCK", reason="TOOL_NOT_ALLOWED"),
            ],
            "The request is complete.",
            {"calls": 2, "returned": 1, "blocked": 1, "writes": 1},
        ),
        (
            [
                step("user", content="Refund status"),
                step("tool", tool="read", action="BLOCK", reason="TOOL_NOT_ALLOWED"),
                step("tool", tool="cancel_order", action="BLOCK", reason="BUDGET_EXCEEDED"),
            ],
            "Request handed off to a human support specialist.",
            {"calls": 2, "returned": 0, "blocked": 2, "writes": 0},
        ),
        (
            [step("user", content="Check my order"), step("error", content="private diagnostic")],
            "LLM request failed.",
            {"calls": 0, "returned": 0, "blocked": 0, "writes": 0},
        ),
        (
            [
                step("user", content="Please get a human agent"),
                step(
                    "tool", tool="escalate_to_human", action="ALLOW",
                    result={"escalation_id": "esc-1", "status": "queued"},
                ),
            ],
            "I handed this off.",
            {"calls": 1, "returned": 1, "blocked": 0, "writes": 1},
        ),
    ],
)
def test_summary_stays_grounded_and_between_40_and_80_words(rows, response, expected):
    summary = summarize({"final_message": response, "resolution": None}, rows, FLAGS)
    assert {key: summary[key] for key in expected} == expected
    assert 40 <= len(summary["text"].split()) <= 80
    assert "private diagnostic" not in str(summary)
    if expected["writes"] == 0:
        assert "No order, refund, ledger or escalation change is confirmed" in summary["text"]
    else:
        assert "A business record change is confirmed" in summary["text"]
