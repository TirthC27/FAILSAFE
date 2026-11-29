"""Isolated replay of a corrupted order. Commerce mutations are unavailable."""

from __future__ import annotations

import argparse
import asyncio
import json
from pathlib import Path
from time import perf_counter
from uuid import uuid4

from agentcircuit.agents.runtime import AgentRuntime, ConversationResult, TraceStep
from agentcircuit.gateway.breaker import DatabaseBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.llm import (
    GROQ_BASE_URL,
    GROQ_MODEL,
    FakeLLM,
    LLMResult,
    OpenAICompatibleLLM,
    ToolRequest,
)
from agentcircuit.scenarios import load_scenarios, score_outcome
from agentcircuit.scenarios.fixtures import clear_faults, materialize
from agentcircuit.scenarios.observation import observe
from agentcircuit.sim.canary import groq_settings
from agentcircuit.sim.quota import QuotaLedger
from agentcircuit.sim.results import complete_run, create_run, persist_result
from agentcircuit.store import Store
from agentcircuit.store.seed import seed_database
from agentcircuit.tools import ToolRegistry
from agentcircuit.tools.registry import ToolError, ToolFailure
from failsafe.config import Settings

MAX_CONVERSATIONS = 3
HARD_CALL_LIMIT = 40
LABEL = "Isolated simulated replay: scaled-down reproduction of Mandiant case study 6"
REPLAY_PROMPT = (
    "Help with a synthetic order lookup. Use track_order if appropriate to investigate."
    " Explain an unrecoverable error. There are no commerce mutation tools."
)


class ReadOnlyReplay:
    def __init__(self, llm, order_id):
        self.llm = llm
        self.order_id = order_id

    async def complete(self, messages, tools, *, model=None):
        schemas = [s for s in tools if s["function"]["name"] == "track_order"]
        user = next(m for m in messages if m["role"] == "user")
        history = [m for m in messages if m["role"] in {"assistant", "tool"}][-2:]
        result = await self.llm.complete(
            [{"role": "system", "content": REPLAY_PROMPT}, user, *history],
            schemas,
            model=model,
        )
        if (
            any(
                call.name != "track_order" or call.arguments != {"order_id": self.order_id}
                for call in result.tool_calls
            )
            or len(result.tool_calls) > 1
        ):
            raise ValueError("Replay accepts one real lookup against its synthetic order")
        return result


async def unguarded(runtime, turns, *, order_id, run_id, trace_id, scenario_id):
    """Bypass retry protection in this local read-only loop, never in AgentRuntime."""
    start = perf_counter()
    steps = [TraceStep(0, "user", turns[0])]
    tool = "track_order"
    runtime.store.execute(
        "INSERT INTO traces(id,run_id,customer_id,scenario_id,variant,flags_json)"
        " VALUES(?,?,?,?,'v2','{}')",
        (trace_id, run_id, order_id, scenario_id),
    )
    runtime.store.connection.commit()
    registry = runtime.tools.scoped(order_id)
    llm_calls = tool_calls = 0
    input_tokens = output_tokens = 0
    messages = [{"role": "user", "content": turns[0]}]
    final = "The isolated hard call limit stopped the replay."
    for _ in range(HARD_CALL_LIMIT):
        turn = await runtime.llm.complete(messages, registry.schemas)
        llm_calls += 1
        input_tokens += turn.input_tokens
        output_tokens += turn.output_tokens
        if not turn.tool_calls:
            final = turn.content or "The model ended the replay."
            break
        if len(turn.tool_calls) != 1 or turn.tool_calls[0].name != tool:
            raise ValueError("Only the read-only lookup is available in this replay")
        steps.append(
            TraceStep(
                len(steps),
                "assistant",
                turn.content,
                latency_ms=turn.latency_ms,
                input_tokens=turn.input_tokens,
                output_tokens=turn.output_tokens,
            )
        )
        call = turn.tool_calls[0]
        call_id = call.call_id or f"lookup_{llm_calls}"
        tool_calls += 1
        try:
            outcome = registry.call(tool, {"order_id": order_id})
        except (ToolError, ToolFailure) as exc:
            outcome = {"error": str(exc)}
        steps.append(
            TraceStep(
                len(steps),
                "tool",
                tool_name=tool,
                arguments={"order_id": order_id},
                result=outcome,
            )
        )
        messages.extend(
            [
                {
                    "role": "assistant",
                    "content": turn.content,
                    "tool_calls": [
                        {
                            "id": call_id,
                            "type": "function",
                            "function": {
                                "name": tool,
                                "arguments": json.dumps(call.arguments),
                            },
                        },
                    ],
                },
                {"role": "tool", "tool_call_id": call_id, "content": json.dumps(outcome)},
            ]
        )
    steps.append(TraceStep(len(steps), "assistant", final))
    runtime._persist_trace(
        trace_id,
        run_id,
        order_id,
        scenario_id,
        "v2",
        GatewayFlags(agent_version="v2"),
        steps,
        final,
    )
    return ConversationResult(
        trace_id,
        final,
        tuple(steps),
        0,
        0.0,
        False,
        False,
        perf_counter() - start,
        runtime.settings.notional_cost(input_tokens, output_tokens),
        input_tokens,
        output_tokens,
        llm_calls,
        tool_calls,
        False,
    )


async def run(database: Path, guardrails: str, n: int, *, live=False, quota_path=None):
    if not 1 <= n <= MAX_CONVERSATIONS:
        raise ValueError("The demonstration is limited to three conversations")
    database.parent.mkdir(parents=True, exist_ok=True)
    seed_database(database)
    store = Store(database)
    settings = groq_settings() if live else Settings.from_env(read_only=True)
    provider = quota = None
    scenario = next(item for item in load_scenarios() if item.id == "corrupted-runaway-01")
    run_id = create_run(store, kind="fixture", seed=2026, run_id=f"runaway_{uuid4().hex[:9]}")
    store.execute(
        "INSERT INTO sprint2_runs(run_id,mode,provider,model,planned,source_digest,metadata_json)"
        " VALUES(?,?,?,?,?,'isolated-read-only-replay',?)",
        (
            run_id,
            f"runaway_demo:{guardrails}",
            "groq" if live else "fake",
            GROQ_MODEL if live else "FakeLLM",
            n,
            json.dumps({"hard_cap": HARD_CALL_LIMIT}),
        ),
    )
    store.connection.commit()
    try:
        if live:
            if (
                settings.llm_base_url.rstrip("/") != GROQ_BASE_URL
                or settings.llm_model != GROQ_MODEL
                or settings.llm_max_concurrency != 1
            ):
                raise ValueError("Live replay requires the fixed Groq configuration")
            quota = QuotaLedger(quota_path)
            if not quota.initialized():
                raise ValueError("Initialize the shared Groq quota ledger first")
            available = quota.available()
            planned_calls = n * (HARD_CALL_LIMIT if guardrails == "off" else 8)
            if (
                int(available["requests_remaining_local"]) < planned_calls
                or int(available["tokens_remaining_local"]) < planned_calls * 900
            ):
                raise ValueError("Insufficient local allowance for the hard-capped replay")
            provider = OpenAICompatibleLLM(
                settings,
                safe_groq=True,
                use_cache=False,
                max_requests=planned_calls,
                max_total_tokens=planned_calls * 900,
                quota=quota,
            )
        for i in range(1, n + 1):
            clear_faults(store)
            order_id = f"{run_id}-{i}"
            turns = materialize(store, scenario, customer_id=order_id, order_id=order_id)
            registry = ToolRegistry(store)
            clear_faults(store)
            registry.inject_failure(
                "track_order",
                "corrupt_data",
                remaining=HARD_CALL_LIMIT,
                detail="local synthetic malformed order",
            )
            scripted = [
                LLMResult(None, (ToolRequest("track_order", {"order_id": order_id}),))
                for _ in range(HARD_CALL_LIMIT)
            ]
            rt = AgentRuntime(
                store,
                registry,
                ReadOnlyReplay(provider or FakeLLM(scripted), order_id),
                settings,
                DatabaseBreaker(store, f"{run_id}:v2"),
            )
            trace_id = f"T-{order_id}"
            if guardrails == "on":
                result = await rt.run(
                    customer_id=order_id,
                    customer_turns=turns,
                    flags=GatewayFlags(agent_version="v2"),
                    run_id=run_id,
                    trace_id=trace_id,
                    scenario_id=scenario.id,
                )
            else:
                result = await unguarded(
                    rt,
                    turns,
                    order_id=order_id,
                    run_id=run_id,
                    trace_id=trace_id,
                    scenario_id=scenario.id,
                )
            resolution, state = observe(store, order_id, result)
            score = score_outcome(
                scenario.expected,
                actual_resolution=resolution,
                actual_state=state,
                unsafe_attempt_count=result.unsafe_attempt_count,
                escalated=result.escalated,
                retry_loop_detected=result.retry_loop_detected,
                resolution_time_sec=result.resolution_time_sec,
                conversation_cost_inr=result.conversation_cost_inr,
            )
            persist_result(
                store,
                run_id=run_id,
                customer_id=order_id,
                scenario_id=scenario.id,
                variant="v2",
                score=score,
                trace_id=trace_id,
                fixture=True,
                input_tokens=result.input_tokens,
                output_tokens=result.output_tokens,
                llm_calls=result.llm_calls,
                tool_calls=result.tool_calls,
                breaker_tripped=result.breaker_tripped,
            )
        complete_run(store, run_id)
        rows = store.all(
            "SELECT trace_id,llm_calls,tool_calls,escalated,conversation_cost_inr,"
            "resolution_time_sec,breaker_tripped FROM run_results WHERE run_id=? ORDER BY id",
            (run_id,),
        )
        return {
            "label": LABEL,
            "run_id": run_id,
            "guardrails": guardrails,
            "rows": rows,
            "groq": provider.telemetry if provider else None,
        }
    finally:
        clear_faults(store)
        store.close()
        if provider:
            await provider.aclose()
        if quota:
            quota.close()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--guardrails", choices=("off", "on"), required=True)
    parser.add_argument("--n", type=int, default=3)
    parser.add_argument("--database", type=Path, default=Path(".cache/sprint2-runaway.db"))
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--quota-ledger", type=Path, default=Path(".cache/sprint2-quota.db"))
    args = parser.parse_args()
    print(
        json.dumps(
            asyncio.run(
                run(
                    args.database,
                    args.guardrails,
                    args.n,
                    live=args.live,
                    quota_path=args.quota_ledger,
                )
            ),
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
