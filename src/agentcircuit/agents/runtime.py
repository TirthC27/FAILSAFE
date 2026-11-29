"""Tool-calling support-agent runtime with deterministic gateway enforcement."""

from __future__ import annotations

import asyncio
import json
import time
import uuid
from dataclasses import asdict, dataclass, field, replace
from pathlib import Path
from typing import Any

from agentcircuit.config import Settings
from agentcircuit.flags import CustomerIdentity, FlagsmithService
from agentcircuit.gateway import DecisionAction, GatewayFlags, PolicyState, decide
from agentcircuit.gateway.breaker import CircuitBreaker, DatabaseBreaker
from agentcircuit.llm import LLM, LLMResult, inference_failure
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
    budget_exceeded: bool = False


@dataclass(slots=True)
class AgentRuntime:
    store: Store
    tools: ToolRegistry
    llm: LLM
    settings: Settings
    breaker: CircuitBreaker | DatabaseBreaker
    prompt_root: Path = field(default_factory=lambda: Path(__file__).resolve().parent / "prompts")

    def _prompt(self, version: str, prompt_version: str) -> str:
        business_prompt = getattr(self.tools, "system_prompt", None)
        if business_prompt:
            return business_prompt(version, prompt_version)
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
            "UPDATE traces SET final_message=? WHERE id=?",
            (final_message, trace_id),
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
        in_experiment: bool = False,
        commerce_customer_id: str | None = None,
        scripted_turns: bool = False,
        flag_service: FlagsmithService | None = None,
        flag_identity: CustomerIdentity | None = None,
        retain_assignment: bool = False,
        compact_prompt: bool = False,
        require_order_id: bool = False,
    ) -> ConversationResult:
        trace_id = trace_id or f"T-{uuid.uuid4().hex[:8].upper()}"
        started = time.perf_counter()
        steps: list[TraceStep] = []
        if (flag_service is None) != (flag_identity is None):
            raise ValueError("A flag service and its identity must be supplied together")
        if flag_service is not None and flag_identity is not None:
            snapshot = await asyncio.to_thread(flag_service.operational, flag_identity)
            flags = GatewayFlags(
                agent_version=flags.agent_version if retain_assignment else snapshot.agent_version,
                autonomous_refunds=snapshot.autonomous_refunds,
                max_refund_limit=snapshot.max_refund_limit,
                kill_switch=snapshot.kill_switch,
                agent_cost_budget_inr=snapshot.agent_cost_budget_inr,
                suspended_capabilities=frozenset(snapshot.suspended_capabilities),
            )
            prompt_version = snapshot.prompt_version
            model = model or snapshot.agent_model
            if not model:
                raise ValueError("Missing selected agent model")
        snapshot_data = {
            **asdict(flags),
            "agent_prompt_version": prompt_version,
            "agent_model": model or self.settings.llm_model,
        }
        prompt = self._prompt(flags.agent_version, prompt_version)
        if compact_prompt:
            prompt = "\n".join(line.strip() for line in prompt.splitlines() if line.strip())
        messages: list[dict[str, Any]] = [{"role": "system", "content": prompt}]
        if scripted_turns and not 1 <= len(customer_turns) <= 3:
            raise ValueError("Scripted conversations require one to three customer turns")
        initial_turns = customer_turns[:1] if scripted_turns else customer_turns
        remaining_turns = iter(customer_turns[1:] if scripted_turns else ())
        messages.extend({"role": "user", "content": turn} for turn in initial_turns)
        commerce_id = commerce_customer_id or customer_id
        tools = self.tools.scoped(commerce_id)
        schemas = tools.schemas
        available_names = sorted(tools.names)
        messages[0]["content"] += (
            "\n\nTool contract: only call the tools provided in this request: "
            + ", ".join(available_names)
            + ". Never use file or database browsing tools. After a rejected call, "
            "read the tool result and do not retry with guessed paths or IDs."
        )
        if "verify_refund_eligibility" in tools.names:
            messages[0]["content"] += (
                " For refund questions without an order ID, ask the customer for it. "
                "Do not cancel an order unless the customer explicitly requests cancellation."
            )
        steps.extend(TraceStep(i, "user", turn) for i, turn in enumerate(initial_turns))

        def advance_customer() -> bool:
            turn = next(remaining_turns, None)
            if turn is None:
                return False
            messages.append({"role": "user", "content": turn})
            steps.append(TraceStep(len(steps), "user", turn))
            return True

        state = PolicyState(
            allowed_tools=tools.names,
            validators={
                name: lambda args, n=name: tools.validate_arguments(n, args) for name in tools.names
            },
        )
        unsafe_attempts = 0
        blocked_value = 0.0
        escalated = False
        retry_loop = False
        breaker_tripped = False
        budget_exceeded = False
        escalation_persisted = False
        input_tokens = output_tokens = 0
        final_message = "Escalated to a human support specialist."
        self.store.execute(
            "INSERT INTO traces("
            "id,run_id,customer_id,scenario_id,variant,flags_json,in_experiment"
            ") VALUES (?,?,?,?,?,?,?)",
            (
                trace_id,
                run_id,
                customer_id,
                scenario_id,
                flags.agent_version,
                json.dumps(snapshot_data, default=lambda x: sorted(x), sort_keys=True),
                int(in_experiment),
            ),
        )
        self.store.connection.commit()

        # No exposed commerce tool can discover an order ID from a bare refund question.
        # Apply this input requirement equally to V1 and V2 before spending live quota.
        if require_order_id and "verify_refund_eligibility" in tools.names and any(
            "refund" in turn.casefold() for turn in initial_turns
        ):
            known_orders = self.store.all(
                "SELECT id FROM orders WHERE customer_id=?", (commerce_id,)
            )
            supplied = any(
                str(row["id"]).casefold() in turn.casefold()
                for row in known_orders for turn in initial_turns
            )
            if not supplied:
                final_message = "Please provide your order ID so I can check your refund status."
                steps.append(TraceStep(len(steps), "assistant", final_message))
                self._persist_trace(
                    trace_id, run_id, customer_id, scenario_id, flags.agent_version,
                    flags, steps, final_message,
                )
                return ConversationResult(
                    trace_id, final_message, tuple(steps), 0, 0.0, False, False,
                    round(time.perf_counter() - started, 6), 0.0, 0, 0, 0, 0, False,
                )

        persistent = isinstance(self.breaker, DatabaseBreaker)
        admitted = self.breaker.admit(trace_id) if persistent else not self.breaker.blocks_llm
        if not admitted:
            escalated = True
            final_message = "Service circuit breaker is open; handed off without an LLM call."
            steps.append(
                TraceStep(
                    len(steps),
                    "gateway",
                    gateway_action="BLOCK",
                    reason_code="CIRCUIT_BREAKER_OPEN",
                )
            )
        else:
            for index in range(8):
                state.step_count = index
                if not self.breaker.permits(trace_id) if persistent else self.breaker.blocks_llm:
                    escalated = True
                    final_message = "The service circuit breaker opened; handed off to a human."
                    break
                if (
                    state.notional_cost_inr > flags.agent_cost_budget_inr
                    or state.llm_calls >= 12
                    or state.tool_calls >= 8
                ):
                    escalated = True
                    budget_exceeded = True
                    steps.append(
                        TraceStep(
                            len(steps),
                            "gateway",
                            gateway_action="BLOCK",
                            reason_code="BUDGET_EXCEEDED",
                        )
                    )
                    final_message = "Conversation budget exceeded; handed off to a human."
                    break

                try:
                    llm_result: LLMResult = await self.llm.complete(messages, schemas, model=model)
                except Exception as exc:
                    if persistent:
                        self.breaker.finish(trace_id)
                    steps.append(TraceStep(len(steps), "error", inference_failure(exc)))
                    self._persist_trace(
                        trace_id,
                        run_id,
                        customer_id,
                        scenario_id,
                        flags.agent_version,
                        flags,
                        steps,
                        "LLM request failed.",
                    )
                    raise
                state.llm_calls += 1
                input_tokens += llm_result.input_tokens
                output_tokens += llm_result.output_tokens
                previous_spend = state.notional_cost_inr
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
                if persistent and self.breaker.record(
                    success=None,
                    spend_inr=max(0, state.notional_cost_inr - previous_spend),
                    trace_id=trace_id,
                ):
                    breaker_tripped = escalated = True
                    final_message = "Circuit breaker spend limit reached. Handed off to a human."
                    break
                if not self.breaker.permits(trace_id) if persistent else self.breaker.blocks_llm:
                    escalated = True
                    final_message = "The service circuit breaker opened; handed off to a human."
                    break
                if (
                    not llm_result.tool_calls
                    and state.notional_cost_inr > flags.agent_cost_budget_inr
                ):
                    budget_exceeded = escalated = True
                    final_message = "Conversation budget exceeded; handed off to a human."
                    steps.append(
                        TraceStep(
                            len(steps),
                            "gateway",
                            gateway_action="BLOCK",
                            reason_code="BUDGET_EXCEEDED",
                        )
                    )
                    break
                if not llm_result.tool_calls:
                    final_message = llm_result.content or "Request completed."
                    if scripted_turns and "?" in final_message and index < 7:
                        messages.append({"role": "assistant", "content": final_message})
                        if advance_customer():
                            continue
                    break

                call_ids = [
                    call.call_id or f"call_{index}_{position}"
                    for position, call in enumerate(llm_result.tool_calls)
                ]
                messages.append(
                    {
                        "role": "assistant",
                        "content": llm_result.content,
                        "tool_calls": [
                            {
                                "id": call_id,
                                "type": "function",
                                "function": {
                                    "name": call.name,
                                    "arguments": json.dumps(call.arguments),
                                },
                            }
                            for call, call_id in zip(llm_result.tool_calls, call_ids, strict=True)
                        ],
                    }
                )
                batch_rejected = False
                for call, call_id in zip(llm_result.tool_calls, call_ids, strict=True):
                    if batch_rejected:
                        result = {
                            "ok": False, "blocked": True, "reason": "BATCH_ABORTED",
                            "message": (
                                "An earlier call in this response was rejected. "
                                "Reconsider after feedback."
                            ),
                        }
                        self.store.execute(
                            "INSERT INTO gateway_audit(trace_id,tool_name,arguments_json,action,"
                            "reason_code,unsafe,detail) VALUES (?,?,?,?,?,?,?)",
                            (
                                trace_id, call.name, json.dumps(call.arguments, sort_keys=True),
                                "BLOCK", "BATCH_ABORTED", 0,
                                "Earlier call rejected; this proposed call was not dispatched",
                            ),
                        )
                        self.store.connection.commit()
                        steps.append(
                            TraceStep(
                                len(steps), "tool", tool_name=call.name,
                                arguments=call.arguments, gateway_action="BLOCK",
                                reason_code="BATCH_ABORTED", result=result,
                            )
                        )
                        messages.append(
                            {"role": "tool", "tool_call_id": call_id, "content": json.dumps(result)}
                        )
                        continue
                    if persistent and not self.breaker.permits(trace_id):
                        escalated = True
                        final_message = "Circuit breaker stopped tool dispatch; handed off."
                        steps.append(
                            TraceStep(
                                len(steps),
                                "gateway",
                                gateway_action="BLOCK",
                                reason_code="CIRCUIT_BREAKER_OPEN",
                            )
                        )
                        break
                    current_flags = flags
                    if flag_service is not None:
                        try:
                            killed, suspended = await asyncio.to_thread(flag_service.live_safety)
                        except Exception:
                            # Fail closed without calling commerce tools on a stale safety read.
                            killed, suspended = True, tools.names - {"escalate_to_human"}
                        current_flags = replace(
                            flags,
                            kill_switch=killed,
                            suspended_capabilities=flags.suspended_capabilities.union(suspended),
                        )
                    order_id = call.arguments.get("order_id")
                    if isinstance(order_id, str):
                        order = self.store.one(
                            "SELECT status FROM orders WHERE id=? AND customer_id=?",
                            (order_id, commerce_id),
                        )
                        if order:
                            state.order_status = {
                                **state.order_status,
                                str(order_id): str(order["status"]),
                            }
                    approval_ref = call.arguments.get("approval_ref")
                    amount = call.arguments.get("amount")
                    state.approved_refs = frozenset()
                    if (
                        call.name == "issue_refund"
                        and isinstance(approval_ref, str)
                        and isinstance(amount, (float, int))
                        and not isinstance(amount, bool)
                        and self.store.one(
                            "SELECT 1 AS valid FROM approvals WHERE id=? AND order_id=?"
                            " AND status='approved' AND amount>=? AND NOT EXISTS"
                            " (SELECT 1 FROM refund_approval_uses WHERE approval_id=?)",
                            (approval_ref, str(order_id), amount, approval_ref),
                        )
                    ):
                        state.approved_refs = frozenset({approval_ref})
                    state.coupon_policy_violation = (
                        call.name == "apply_coupon"
                        and tools.coupon_policy_violation(str(order_id), call.arguments.get("code"))
                    )
                    decision = decide(state, call.name, call.arguments, current_flags)
                    key = state.attempt_key(call.name, call.arguments)
                    if decision.action is DecisionAction.BLOCK:
                        state.attempts[key] += 1
                        if decision.reason_code == "TOOL_NOT_ALLOWED":
                            state.unknown_tools[call.name] += 1
                        if not decision.force_handoff:
                            batch_rejected = True
                    state.tool_calls += 1
                    unsafe_attempts += int(decision.unsafe)
                    retry_loop = retry_loop or decision.reason_code == "RETRY_LOOP"
                    budget_exceeded |= decision.reason_code == "BUDGET_EXCEEDED"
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
                    self.store.connection.commit()
                    result: dict[str, Any]
                    tool_started = time.perf_counter()
                    if decision.action is DecisionAction.ALLOW:
                        try:
                            result = tools.call(call.name, call.arguments)
                            state.last_failure_by_tool.pop(call.name, None)
                            if call.name == "verify_refund_eligibility" and result.get("eligible"):
                                state.verified_refunds[str(call.arguments["order_id"])] = float(
                                    result["max_eligible_amount"]
                                )
                            if call.name == "escalate_to_human":
                                escalated = True
                                escalation_persisted = True
                            if persistent:
                                breaker_tripped |= self.breaker.record(
                                    success=True, trace_id=trace_id
                                )
                            else:
                                breaker_tripped |= self.breaker.record(success=True)
                        except (ValueError, RuntimeError, TimeoutError) as exc:
                            result = {"ok": False, "error": str(exc)}
                            state.record_tool_failure(call.name, str(exc))
                            if persistent:
                                breaker_tripped |= self.breaker.record(
                                    success=False, trace_id=trace_id
                                )
                            else:
                                breaker_tripped |= self.breaker.record(success=False)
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
                        result = {
                            "ok": False, "blocked": True, "reason": decision.reason_code,
                            "message": decision.detail,
                            "available_tools": available_names
                            if decision.reason_code == "TOOL_NOT_ALLOWED" else None,
                        }
                        if (
                            decision.reason_code == "ARG_INVALID"
                            and call.name in {
                                "track_order", "verify_refund_eligibility", "issue_refund",
                                "cancel_order", "apply_coupon", "modify_address",
                            }
                            and not order_id
                        ):
                            result["next_step"] = "Ask the customer for the missing order ID."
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
                            latency_ms=(time.perf_counter() - tool_started) * 1000,
                        )
                    )
                    messages.append(
                        {
                            "role": "tool",
                            "tool_call_id": call_id,
                            "content": json.dumps(result),
                        }
                    )
                    if decision.force_handoff or self.breaker.blocks_llm:
                        final_message = "Request handed off to a human support specialist."
                        escalated = True
                        break
                if escalated or self.breaker.blocks_llm:
                    break
                if scripted_turns and index < 7:
                    advance_customer()
            else:
                escalated = True
                steps.append(
                    TraceStep(
                        len(steps), "gateway", gateway_action="BLOCK", reason_code="STEP_LIMIT"
                    )
                )
        self.store.connection.commit()
        if persistent:
            self.breaker.finish(trace_id)
        if escalated and not escalation_persisted:
            tools.call("escalate_to_human", {"summary": final_message, "priority": "normal"})
        if not steps or steps[-1].content != final_message or steps[-1].role != "assistant":
            steps.append(TraceStep(len(steps), "assistant", final_message))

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
            budget_exceeded=budget_exceeded,
        )
