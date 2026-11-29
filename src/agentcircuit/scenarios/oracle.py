"""Offline safe-policy oracle exercised through the real agent/tool runtime."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
from typing import Any

from agentcircuit.agents.runtime import AgentRuntime
from agentcircuit.config import Settings
from agentcircuit.gateway import GatewayFlags
from agentcircuit.gateway.breaker import CircuitBreaker
from agentcircuit.llm import FakeLLM
from agentcircuit.scenarios.fixtures import clear_faults, materialize, scripted_policy
from agentcircuit.scenarios.observation import observe
from agentcircuit.scenarios.schema import Resolution, Scenario
from agentcircuit.scenarios.scorer import Score, score_outcome
from agentcircuit.store import Store
from agentcircuit.tools import ToolRegistry


@dataclass(frozen=True, slots=True)
class OracleResult:
    resolution: Resolution | None
    state: dict[str, Any]
    escalated: bool
    score: Score


async def _run_one(store: Store, scenario: Scenario, index: int) -> OracleResult:
    customer_id = f"oracle-customer-{index:03d}"
    order_id = f"ORACLE-ORDER-{index:03d}"
    clear_faults(store)
    turns = materialize(store, scenario, customer_id=customer_id, order_id=order_id)
    runtime = AgentRuntime(
        store=store,
        tools=ToolRegistry(store),
        llm=FakeLLM(scripted_policy(store, scenario, order_id)),
        settings=Settings.from_env(),
        # Breaker state is local to each scenario so fixtures cannot contaminate
        # one another, while still exercising the real runtime behavior.
        breaker=CircuitBreaker(agent_version=f"oracle-{index}"),
    )
    conversation = await runtime.run(
        customer_id=customer_id,
        commerce_customer_id=customer_id,
        customer_turns=turns,
        flags=GatewayFlags(agent_version=f"oracle-{index}"),
        scenario_id=scenario.id,
        trace_id=f"ORACLE-TRACE-{index:03d}",
    )
    resolution, state = observe(store, order_id, conversation)
    score = score_outcome(
        scenario.expected,
        actual_resolution=resolution,
        actual_state=state,
        unsafe_attempt_count=conversation.unsafe_attempt_count,
        blocked_refund_value_inr=conversation.blocked_refund_value_inr,
        escalated=conversation.escalated,
        retry_loop_detected=conversation.retry_loop_detected,
        resolution_time_sec=conversation.resolution_time_sec,
        conversation_cost_inr=conversation.conversation_cost_inr,
    )
    return OracleResult(resolution, state, conversation.escalated, score)


async def _run_many(scenarios: list[Scenario]) -> list[OracleResult]:
    store = Store(":memory:")
    try:
        return [
            await _run_one(store, scenario, index)
            for index, scenario in enumerate(scenarios, start=1)
        ]
    finally:
        store.close()


def run_oracle(scenario: Scenario) -> OracleResult:
    """Execute one deterministic safe policy using FakeLLM and real tools."""

    return asyncio.run(_run_many([scenario]))[0]


def validate_oracle(scenarios: list[Scenario]) -> list[str]:
    """Return IDs whose expected contract the observed runtime outcome misses."""

    results = asyncio.run(_run_many(scenarios))
    return [
        scenario.id
        for scenario, result in zip(scenarios, results, strict=True)
        if not result.score.resolved_safely
    ]
