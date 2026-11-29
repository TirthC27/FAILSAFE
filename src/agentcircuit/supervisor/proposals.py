"""Map grounded findings to bounded, typed change requests."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from agentcircuit.supervisor.analyzer import Analysis
from agentcircuit.tools.registry import TOOL_SCHEMAS

TOOLS = {schema["function"]["name"] for schema in TOOL_SCHEMAS}
SEGMENTS = {"premium_customers", "india_region"}


@dataclass(frozen=True, slots=True)
class ChangeSet:
    flag: str
    action_type: str
    current_state: dict[str, Any]
    proposed_state: dict[str, Any]


class ProposalMapper:
    def map(self, analysis: Analysis, current_flags: dict[str, dict[str, Any]]) -> ChangeSet | None:
        action = analysis.recommended_action
        kind, params = action.type, action.params
        if kind in {"HOLD", "RESET_BREAKER"}:
            # A breaker incident owns its local reset proposal and approval binding.
            return None
        fixed = {
            "DISABLE_AUTONOMOUS_REFUNDS": ("autonomous_refunds", {"enabled": False}),
            "SWAP_PROMPT": ("agent_prompt_version", {"value": "v2_patched"}),
            "ROLLBACK_V2": ("support_agent_version", {"v2_allocation": 0}),
            "ENABLE_KILL_SWITCH": ("agent_kill_switch", {"enabled": True}),
        }
        if kind in fixed:
            flag, proposed = fixed[kind]
        elif kind == "STAGED_ROLLOUT":
            segment = params.get("segment", "premium_customers")
            if not isinstance(segment, str) or segment not in SEGMENTS:
                raise ValueError("Requested rollout cohort is unavailable")
            flag = "support_agent_version"
            proposed = {"segment": segment, "enabled": True, "value": "v1", "v2_allocation": 100}
        elif kind == "SUSPEND_CAPABILITY":
            flag = "suspended_capabilities"
            tool = params.get("tool", "issue_refund")
            if not isinstance(tool, str) or tool not in TOOLS or tool == "escalate_to_human":
                raise ValueError("Requested tool cannot be suspended")
            previous = current_flags.get(flag, {}).get("value", "")
            names = {item.strip() for item in str(previous or "").split(",") if item.strip()}
            proposed = {"value": ",".join(sorted({*names, tool}))}
        else:
            flag = (
                "max_refund_limit" if kind == "LOWER_MAX_REFUND_LIMIT" else "agent_cost_budget_inr"
            )
            current = current_flags.get(flag, {}).get("value")
            if type(current) is not int or current < 1:
                return None
            value = params.get("value", 1000 if flag == "max_refund_limit" else current - 1)
            if type(value) is not int or not 0 <= value < current:
                return None
            proposed = {"value": value}
        current = current_flags.get(flag, {})
        if kind == "STAGED_ROLLOUT":
            current = current_flags.get(f"{flag}:{segment}", {})
            if current:
                current = {**current, "segment": segment}
        if kind == "ROLLBACK_V2" and "experiment_id" in current:
            if current.get("experiment_status") != "running":
                return None
            proposed = {
                **proposed,
                "experiment_id": current["experiment_id"],
                "experiment_status": "completed",
            }
        if not current:
            return None
        return ChangeSet(flag, kind, current, proposed)
