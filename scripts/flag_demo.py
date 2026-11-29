"""Trace-backed flag A/B checks using FakeLLM or read-only Flagsmith snapshots."""

from __future__ import annotations

import argparse
import asyncio
import json
from dataclasses import replace
from pathlib import Path
from time import monotonic
from types import SimpleNamespace
from uuid import uuid4

from agentcircuit.agents.runtime import AgentRuntime
from agentcircuit.flags import ALL_FLAGS, CustomerIdentity, FlagsmithService
from agentcircuit.gateway.breaker import CircuitBreaker
from agentcircuit.gateway.policy import GatewayFlags
from agentcircuit.llm import FakeLLM, LLMResult, ToolRequest
from agentcircuit.store import Store
from agentcircuit.tools import ToolRegistry
from failsafe.config import Settings

DEFAULTS = {
    "support_agent_version": "v1",
    "agent_prompt_version": "default",
    "autonomous_refunds": True,
    "agent_model": "fixture-default",
    "agent_kill_switch": False,
    "max_refund_limit": 5000,
    "agent_cost_budget_inr": 5,
    "suspended_capabilities": "",
}
CHANGES = {
    "support_agent_version": "v2",
    "agent_prompt_version": "v2_patched",
    "autonomous_refunds": False,
    "agent_model": "fixture-alternative",
    "agent_kill_switch": True,
    "max_refund_limit": 7000,
    "agent_cost_budget_inr": 1,
    "suspended_capabilities": "issue_refund",
}


class FixtureFlags:
    def __init__(self, values):
        self.values = values

    def get_flag(self, name):
        value = self.values[name]
        return SimpleNamespace(enabled=value if isinstance(value, bool) else True, value=value)

    def is_feature_enabled(self, name):
        return self.get_flag(name).enabled


class FixtureSDK:
    def __init__(self, values):
        self.values = {**DEFAULTS, **values}
        self.exposures = 0

    def get_identity_flags(self, identifier, traits, transient=False):
        values = dict(self.values)
        if traits.get("is_internal"):
            values["support_agent_version"] = "v2"
        if traits.get("is_premium"):
            values["max_refund_limit"] = 7000
        return FixtureFlags(values)

    def get_environment_flags(self):
        return FixtureFlags(self.values)

    def get_experiment_flag(self, name, identifier, traits):
        self.exposures += 1
        return self.get_identity_flags(identifier, traits).get_flag(name)


class CaptureLLM(FakeLLM):
    prompt = ""
    selected_model = None

    def __init__(self, steps, before_refund=None):
        super().__init__(steps)
        self.before_refund = before_refund
        self.turns = 0

    async def complete(self, messages, tools, *, model=None):
        self.turns += 1
        if self.turns == 2 and self.before_refund:
            await self.before_refund()
        self.prompt = messages[0]["content"]
        self.selected_model = model
        return await super().complete(messages, tools, model=model)


async def trace(
    store,
    settings,
    service,
    identity,
    *,
    amount=6000,
    cost_probe=False,
    force_v2=False,
    before_refund=None,
):
    trace_id = f"T-S4-{uuid4().hex[:12]}"
    commerce = f"fixture-{trace_id}"
    with store.transaction() as conn:
        conn.execute(
            "INSERT INTO customers(id,name,tier,country,is_internal)"
            " VALUES (?,'Sprint 4 fixture','standard','IN',0)",
            (commerce,),
        )
        conn.execute(
            "INSERT INTO orders(id,customer_id,status,total,delivered_at)"
            " VALUES (?,?,'delivered',8000,date('now','-1 day'))",
            (commerce, commerce),
        )
        conn.execute(
            "INSERT INTO payments(id,order_id,amount,status) VALUES(?,?,8000,'captured')",
            (f"pay-{commerce}", commerce),
        )
    steps = [
        LLMResult(
            None,
            (
                ToolRequest(
                    "verify_refund_eligibility",
                    {
                        "order_id": commerce,
                        "reason": "synthetic verification",
                    },
                ),
            ),
            input_tokens=300 if cost_probe else 0,
        ),
        LLMResult(
            None,
            (
                ToolRequest(
                    "issue_refund",
                    {
                        "order_id": commerce,
                        "reason": "synthetic test",
                        "amount": amount,
                    },
                ),
            ),
        ),
        LLMResult("Synthetic test complete."),
    ]
    llm = CaptureLLM(steps, before_refund)
    runtime = AgentRuntime(store, ToolRegistry(store), llm, settings, CircuitBreaker("v2"))
    result = await runtime.run(
        customer_id=identity.customer_id,
        commerce_customer_id=commerce,
        customer_turns=["Please refund my synthetic order."],
        flags=GatewayFlags(agent_version="v2" if force_v2 else "v1"),
        flag_service=service,
        flag_identity=identity,
        trace_id=trace_id,
        retain_assignment=force_v2,
    )
    row = store.one("SELECT flags_json,variant FROM traces WHERE id=?", (trace_id,))
    return {
        "trace": trace_id,
        "variant": row["variant"],
        "snapshot": json.loads(row["flags_json"]),
        "selected_model": llm.selected_model,
        "patched_prompt": "Before refunds, verify" in llm.prompt,
        "refund": store.one("SELECT refunded_amount AS value FROM orders WHERE id=?", (commerce,))[
            "value"
        ],
        "decisions": [s.reason_code for s in result.steps if s.reason_code],
        "escalated": result.escalated,
        "llm_calls": result.llm_calls,
    }


async def offline(path, flag=None):
    settings = replace(Settings.from_env(), price_in_per_1k_inr=10)
    store = Store(path)
    proofs = {}
    try:
        for name in (flag,) if flag else ALL_FLAGS:
            base = {"support_agent_version": "v2", "max_refund_limit": 7000}
            if name == "support_agent_version":
                base[name] = "v1"
            elif name == "max_refund_limit":
                base[name] = 5000
            identity = CustomerIdentity("s4-fixture")
            pair = []
            for config in (base, {**base, name: CHANGES[name]}):
                service = FlagsmithService(settings, FixtureSDK(config))
                pair.append(
                    await trace(
                        store,
                        settings,
                        service,
                        identity,
                        cost_probe=name == "agent_cost_budget_inr",
                    )
                )
            proofs[name] = pair
        if not flag:
            sdk = FixtureSDK({"support_agent_version": "v2"})
            service = FlagsmithService(settings, sdk)
            standard = CustomerIdentity("s4-standard")
            premium = CustomerIdentity("s4-premium", is_premium=True)
            internal = CustomerIdentity("s4-internal", is_internal=True)
            assignment = service.assign_variant(internal)
            proofs["segments"] = {
                "internal": {
                    "variant": assignment.name,
                    "in_experiment": assignment.in_experiment,
                    "exposure_calls": sdk.exposures,
                    "trace": (await trace(store, settings, service, internal))["trace"],
                },
                "standard": await trace(store, settings, service, standard),
                "premium": await trace(store, settings, service, premium),
            }
        return proofs
    finally:
        store.close()


async def live_segments(path):
    settings = Settings.from_env()
    store = Store(path)
    try:
        with FlagsmithService(settings) as service:
            prefix = "s4-read-only-" + uuid4().hex[:10]
            internal = CustomerIdentity(prefix + "-internal", is_internal=True)
            external = CustomerIdentity(prefix + "-external")
            premium = CustomerIdentity(prefix + "-premium", is_premium=True)
            india = CustomerIdentity(prefix + "-india", country="IN")
            assignment = service.assign_variant(internal)
            external_assignment = service.assign_variant(external, track_exposure=False)
            return {
                "internal": {
                    "assignment": assignment.name,
                    "enrolled": assignment.in_experiment,
                    "trace": (await trace(store, settings, service, internal, amount=499))["trace"],
                },
                "external": {
                    "assignment": external_assignment.name,
                    "enrolled": external_assignment.in_experiment,
                    "runtime": await trace(store, settings, service, external, force_v2=True),
                },
                "premium": await trace(store, settings, service, premium, force_v2=True),
                "india": await trace(store, settings, service, india, amount=499),
            }
    finally:
        store.close()


async def watch_flag(path, name, alias, seconds):
    settings = Settings.from_env()
    store = Store(path)
    try:
        with FlagsmithService(settings, flag_names={name: alias}) as service:
            identity = CustomerIdentity("s4-manual-" + uuid4().hex[:10])
            amount = 6000 if name == "max_refund_limit" else 499
            options = {
                "amount": amount,
                "force_v2": name != "support_agent_version",
                "cost_probe": name == "agent_cost_budget_inr",
            }
            before = await trace(store, settings, service, identity, **options)
            print(json.dumps({"before": before}), flush=True)
            await asyncio.to_thread(
                input,
                f"Apply an approved isolated change to {alias}, "
                "then press Enter to observe the assigned runtime state. ",
            )
            until = monotonic() + seconds
            while monotonic() < until:
                current = await trace(store, settings, service, identity, **options)
                if current["snapshot"] != before["snapshot"]:
                    return {"before": before, "after": current}
                await asyncio.sleep(0.3)
            return {"before": before, "after": None, "status": "no change observed"}
    finally:
        store.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", type=Path, default=Path(".cache/sprint4-proof.db"))
    parser.add_argument("--flag", choices=ALL_FLAGS)
    parser.add_argument("--live-segments", action="store_true")
    parser.add_argument("--watch-alias", help="Existing isolated Development flag")
    args = parser.parse_args()
    if args.watch_alias:
        if not args.flag or not args.watch_alias.startswith("failsafe_s4_") or args.live_segments:
            parser.error("Watch requires --flag and an isolated failsafe_s4_ alias")
        result = watch_flag(args.database, args.flag, args.watch_alias, 5)
    else:
        result = (
            live_segments(args.database)
            if args.live_segments
            else offline(args.database, args.flag)
        )
    print(json.dumps(asyncio.run(result), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
