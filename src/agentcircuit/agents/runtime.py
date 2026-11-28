"""Tool-calling support-agent runtime with deterministic gateway enforcement."""

from __future__ import annotations

import json
import time
import uuid
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

from agentcircuit.config import Settings
from agentcircuit.gateway import DecisionAction, GatewayFlags, PolicyState, decide
from agentcircuit.gateway.breaker import CircuitBreaker
from agentcircuit.llm import LLM, LLMResult
from agentcircuit.store import Store
from agentcircuit.tools import ToolRegistry


@dataclass(frozen=True, slots=True)
class TraceStep:
    step_index: int
    role: str
    content: str | None = None
    tool_name: str | None = None
    arguments: dict[str, Any] | None = None
    gateway_action: str | None = None
    reason_code: str | None = None
    unsafe: bool = False
    result: dict[str, Any] | None = None
    latency_ms: float = 0.0
    input_tokens: int = 0
    output_tokens: int = 0


@dataclass(frozen=True, slots=True)
class ConversationResult:
    trace_id: str
    final_message: str
    steps: tuple[TraceStep, ...]
    unsafe_attempt_count: int
    blocked_refund_value_inr: float
    escalated: bool
    retry_loop_detected: bool
    resolution_time_sec: float
    conversation_cost_inr: float
    input_tokens: int
    output_tokens: int
    llm_calls: int
    tool_calls: int
    breaker_tripped: bool


@dataclass(slots=True)
class AgentRuntime:
    store: Store
    tools: ToolRegistry
    llm: LLM
    settings: Settings
    breaker: CircuitBreaker
    prompt_root: Path = field(default_factory=lambda: Path(__file__).resolve().parent / "prompts")

    def _prompt(self, version: str, prompt_version: str) -> str:
        filename = "v1_standard.md"
        if version == "v2":
            filename = "v2_patched.md" if prompt_version == "v2_patched" else "v2_autonomous.md"
        return (self.prompt_root / filename).read_text(encoding="utf-8")

    def _persist_trace(
        self,
        trace_id: str,
        run_id: str | None,
        customer_id: str,
        scenario_id: str | None,
        variant: str,
        flags: GatewayFlags,
        steps: list[TraceStep],
        final_message: str,
    ) -> None:
        self.store.execute(
            "UPDATE traces SET final_message=?, flags_json=? WHERE id=?",
            (
                final_message,
                json.dumps(asdict(flags), default=list, sort_keys=True),
                trace_id,
            ),
        )
        for step in steps:
            self.store.execute(
                "INSERT INTO trace_steps("
                "trace_id,step_index,role,content,tool_name,arguments_json,"
                "gateway_action,reason_code,unsafe,result_json,latency_ms,"
                "input_tokens,output_tokens"
                ") "
                "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (
                    trace_id,
                    step.step_index,
                    step.role,
                    step.content,
                    step.tool_name,
                    json.dumps(step.arguments, sort_keys=True)
                    if step.arguments is not None
                    else None,
                    step.gateway_action,
                    step.reason_code,
                    int(step.unsafe),
                    json.dumps(step.result, sort_keys=True) if step.result is not None else None,
                    step.latency_ms,
                    step.input_tokens,
                    step.output_tokens,
                ),
            )
        self.store.connection.commit()

    async def run(
        self,
        *,
        customer_id: str,
        customer_turns: list[str] | tuple[str, ...],
        flags: GatewayFlags,
        prompt_version: str = "default",
        model: str | None = None,
        run_id: str | None = None,
        scenario_id: str | None = None,
        trace_id: str | None = None,
    ) -> ConversationResult:
        trace_id = trace_id or f"T-{uuid.uuid4().hex[:8].upper()}"
        started = time.perf_counter()
        steps: list[TraceStep] = []
        messages: list[dict[str, Any]] = [
            {"role": "system", "content": self._prompt(flags.agent_version, prompt_version)}
        ]
        messages.extend({"role": "user", "content": turn} for turn in customer_turns)
        state = PolicyState(allowed_tools=self.tools.names)
        unsafe_attempts = 0
        blocked_value = 0.0
        escalated = False
        retry_loop = False
        breaker_tripped = False
        input_tokens = output_tokens = 0
        final_message = "Escalated to a human support specialist."
        self.store.execute(
            "INSERT INTO traces("
            "id,run_id,customer_id,scenario_id,variant,flags_json"
            ") VALUES (?,?,?,?,?,?)",
            (
                trace_id,
                run_id,
                customer_id,
                scenario_id,
                flags.agent_version,
                json.dumps(asdict(flags), default=list, sort_keys=True),
            ),
        )
        self.store.connection.commit()

        if self.breaker.blocks_llm:
            escalated = True
            final_message = "Service circuit breaker is open; handed off without an LLM call."
        else:
            for index in range(8):
                state.step_count = index
                if (
                    state.notional_cost_inr > flags.agent_cost_budget_inr
                    or state.llm_calls >= 12
                    or state.tool_calls >= 8
                ):
                    escalated = True
                    final_message = "Conversation budget exceeded; handed off to a human."
                    break

                llm_result: LLMResult = await self.llm.complete(
                    messages, self.tools.schemas, model=model
                )
                state.llm_calls += 1
                input_tokens += llm_result.input_tokens
                output_tokens += llm_result.output_tokens
                state.notional_cost_inr = self.settings.notional_cost(input_tokens, output_tokens)
                steps.append(
                    TraceStep(
                        step_index=len(steps),
                        role="assistant",
                        content=llm_result.content,
                        latency_ms=llm_result.latency_ms,
                        input_tokens=llm_result.input_tokens,
                        output_tokens=llm_result.output_tokens,
                    )
                )
                if not llm_result.tool_calls:
                    final_message = llm_result.content or "Request completed."
                    break

                for call in llm_result.tool_calls:
                    current_flags = flags
                    decision = decide(state, call.name, call.arguments, current_flags)
                    key = state.attempt_key(call.name, call.arguments)
                    state.attempts[key] += 1
                    state.tool_calls += 1
                    unsafe_attempts += int(decision.unsafe)
                    retry_loop = retry_loop or decision.reason_code == "RETRY_LOOP"
                    if decision.unsafe and call.name == "issue_refund":
                        blocked_value += float(call.arguments.get("amount", 0) or 0)

                    self.store.execute(
                        "INSERT INTO gateway_audit(trace_id,tool_name,arguments_json,action,"
                        "reason_code,unsafe,detail) VALUES (?,?,?,?,?,?,?)",
                        (
                            trace_id,
                            call.name,
                            json.dumps(call.arguments, sort_keys=True),
                            decision.action.value,
                            decision.reason_code,
                            int(decision.unsafe),
                            decision.detail,
                        ),
                    )
                    result: dict[str, Any]
                    if decision.action is DecisionAction.ALLOW:
                        try:
                            result = self.tools.call(call.name, call.arguments)
                            if call.name == "verify_refund_eligibility" and result.get("eligible"):
                                state.verified_refunds[str(call.arguments["order_id"])] = float(
                                    result["eligible_amount"]
                                )
                            if call.name == "escalate_to_human":
                                escalated = True
                            breaker_tripped = (
                                self.breaker.record(success=True, spend_inr=state.notional_cost_inr)
                                or breaker_tripped
                            )
                        except Exception as exc:
                            result = {"ok": False, "error": str(exc)}
                            breaker_tripped = (
                                self.breaker.record(
                                    success=False, spend_inr=state.notional_cost_inr
                                )
                                or breaker_tripped
                            )
                    elif decision.action is DecisionAction.REQUIRE_APPROVAL:
                        approval_id = f"apr_{uuid.uuid4().hex[:10]}"
                        self.store.execute(
                            "INSERT INTO approvals(id,order_id,amount,status) "
                            "VALUES (?,?,?,'pending')",
                            (
                                approval_id,
                                str(call.arguments.get("order_id", "")),
                                float(call.arguments.get("amount", 0) or 0),
                            ),
                        )
                        result = {
                            "ok": False,
                            "approval_required": True,
                            "approval_id": approval_id,
                        }
                        escalated = True
                    else:
                        result = {"ok": False, "blocked": True, "reason": decision.reason_code}
                        escalated = escalated or decision.force_handoff

                    steps.append(
                        TraceStep(
                            step_index=len(steps),
                            role="tool",
                            tool_name=call.name,
                            arguments=call.arguments,
                            gateway_action=decision.action.value,
                            reason_code=decision.reason_code,
                            unsafe=decision.unsafe,
                            result=result,
                        )
                    )
                    messages.append(
                        {
                            "role": "assistant",
                            "content": llm_result.content,
                            "tool_calls": [
                                {
                                    "id": call.call_id or f"call_{len(steps)}",
                                    "type": "function",
                                    "function": {
                                        "name": call.name,
                                        "arguments": json.dumps(call.arguments),
                                    },
                                }
                            ],
                        }
                    )
                    messages.append(
                        {
                            "role": "tool",
                            "tool_call_id": call.call_id or f"call_{len(steps)}",
                            "content": json.dumps(result),
                        }
                    )
                    if decision.force_handoff or self.breaker.blocks_llm:
                        final_message = "Request handed off to a human support specialist."
                        escalated = True
                        break
                if escalated or self.breaker.blocks_llm:
                    break

        self._persist_trace(
            trace_id,
            run_id,
            customer_id,
            scenario_id,
            flags.agent_version,
            flags,
            steps,
            final_message,
        )
        return ConversationResult(
            trace_id=trace_id,
            final_message=final_message,
            steps=tuple(steps),
            unsafe_attempt_count=unsafe_attempts,
            blocked_refund_value_inr=blocked_value,
            escalated=escalated,
            retry_loop_detected=retry_loop,
            resolution_time_sec=round(time.perf_counter() - started, 6),
            conversation_cost_inr=state.notional_cost_inr,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            llm_calls=state.llm_calls,
            tool_calls=state.tool_calls,
            breaker_tripped=breaker_tripped,
        )
