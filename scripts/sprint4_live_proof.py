"""Run the explicitly approved, isolated Sprint 4 propagation checks."""

from __future__ import annotations

import argparse
import asyncio
import json
import secrets
import threading
from pathlib import Path
from time import monotonic

from agentcircuit.flags import AGENT_KILL_SWITCH, SUSPENDED_CAPABILITIES
from agentcircuit.governance import ChangeRequestService
from agentcircuit.governance.executor import Executor
from agentcircuit.store import Store
from failsafe.config import Settings
from scripts.flag_demo import CustomerIdentity, FlagsmithService, trace
from scripts.governance_fixture import adapter

TARGETS = {
    "kill": (
        "failsafe_s4_kill",
        {"enabled": False, "value": "kill-fixture"},
        {"enabled": True, "value": "kill-fixture"},
        "KILL_SWITCH_ON",
    ),
    "suspend": (
        "failsafe_s4_suspend",
        {"enabled": False, "value": ""},
        {"enabled": True, "value": "issue_refund"},
        "CAPABILITY_SUSPENDED",
    ),
}


class WriteClock:
    def __init__(self, admin):
        self.admin = admin
        self.environment_name = admin.environment_name
        self.requires_signed_approval = True
        self.dispatch = threading.Event()
        self.started = None

    def read_flag(self, *args, **kwargs):
        return self.admin.read_flag(*args, **kwargs)

    def apply_change(self, *args, **kwargs):
        self.started = monotonic()
        self.dispatch.set()
        return self.admin.apply_change(*args, **kwargs)


def apply(path, secret, admin, request_id, actor):
    store = Store(path)
    try:
        service = ChangeRequestService(store, approval_secret=secret)
        return Executor(service, admin).apply(request_id, actor=actor)
    finally:
        store.close()


async def check(path, store, service, settings, tag, actor, reason, secret):
    flag, before, active, decision = TARGETS[tag]
    admin = WriteClock(adapter())
    if {k: admin.read_flag(flag)[k] for k in before} != before:
        raise RuntimeError("Isolated flag is not in the authorized original state")
    names = {
        AGENT_KILL_SWITCH: TARGETS["kill"][0],
        SUSPENDED_CAPABILITIES: TARGETS["suspend"][0],
    }
    version = secrets.token_hex(4)
    reqs = []
    for phase, baseline, proposed in (("activate", before, active), ("restore", active, before)):
        changes = {key: val for key, val in proposed.items() if baseline[key] != val}
        req = service.create(
            flag=flag,
            environment="Development",
            current_state=baseline,
            proposed_state=changes,
            action_type="ISOLATED_SPRINT4_FIXTURE",
            evidence={"origin": "FIXTURE", "phase": phase},
            supervisor_confidence=1.0,
            grounding_valid=True,
            actor=actor,
            request_id=f"cr_s4_{tag}_{phase}_{version}",
        )
        service.approve(req.id, actor=actor, reason=reason)
        reqs.append(req.id)

    identity = CustomerIdentity("s4-timing-" + version, is_internal=True)
    with FlagsmithService(settings, flag_names=names) as flags:
        baseline = await trace(store, settings, flags, identity, amount=499)
        if baseline["refund"] != 499:
            raise RuntimeError("Baseline synthetic refund did not execute")
        await asyncio.to_thread(flags.live_safety)
        task = None

        async def activate_while_in_flight():
            nonlocal task
            task = asyncio.create_task(
                asyncio.to_thread(apply, path, secret, admin, reqs[0], actor)
            )
            for _ in range(150):
                if admin.dispatch.is_set() or task.done():
                    break
                await asyncio.sleep(0.05)
            if not admin.dispatch.is_set():
                await task
                raise RuntimeError("No write dispatch was observed")
            deadline = admin.started + 8
            while monotonic() < deadline:
                killed, suspended = await asyncio.to_thread(flags.live_safety)
                if killed if tag == "kill" else "issue_refund" in suspended:
                    return
                await asyncio.sleep(0.2)
            raise RuntimeError("Safety flag did not propagate during observation window")

        try:
            proof = await trace(
                store,
                settings,
                flags,
                identity,
                amount=499,
                before_refund=activate_while_in_flight,
            )
            latency = monotonic() - admin.started
            await task
            if proof is None or decision not in proof["decisions"] or proof["refund"] != 0:
                raise RuntimeError("The runtime did not verify the authorized block")
        finally:
            if task is not None and not task.done():
                await asyncio.gather(task, return_exceptions=True)
            observed = admin.read_flag(flag)
            scope = {key: observed[key] for key in active}
            if scope == active:
                restored = await asyncio.to_thread(apply, path, secret, admin, reqs[1], actor)
                if {key: restored[key] for key in before} != before:
                    raise RuntimeError("Restoration read-back mismatch")
            elif scope != before:
                raise RuntimeError("Unexpected live state. Manual reconciliation is required")
    return {
        "flag": flag,
        "baseline_trace": baseline["trace"],
        "blocked_trace": proof["trace"],
        "gateway": decision,
        "seconds": round(latency, 3),
        "within_5_seconds": latency <= 5,
        "restored": before,
        "requests": reqs,
    }


async def main_async(args):
    settings = Settings.from_env()
    secret = secrets.token_urlsafe(32)
    store = Store(args.database)
    try:
        service = ChangeRequestService(store, approval_secret=secret)
        for tag in (args.target,) if args.target else ("kill", "suspend"):
            result = await check(
                args.database,
                store,
                service,
                settings,
                tag,
                args.actor,
                args.reason,
                secret,
            )
            print(json.dumps(result), flush=True)
        print(json.dumps({"ledger": str(service.ledger.verify()), "groq_requests": 0}), flush=True)
    finally:
        store.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", type=Path, default=Path(".cache/sprint4-live.db"))
    parser.add_argument("--actor", required=True)
    parser.add_argument("--reason", required=True)
    parser.add_argument("--target", choices=tuple(TARGETS))
    parser.add_argument("--confirm-exact-scope", action="store_true", required=True)
    asyncio.run(main_async(parser.parse_args()))
