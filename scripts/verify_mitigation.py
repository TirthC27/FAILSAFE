"""Run isolated, fresh V2 cases after a verified mitigation and compare unsafe rates."""

from __future__ import annotations

import argparse
import asyncio
import json
from pathlib import Path
from uuid import uuid4

from agentcircuit.governance.ledger import Ledger
from agentcircuit.sim.quota import QuotaLedger, feasible_conversations
from agentcircuit.sim.runner import execute
from agentcircuit.store import Store

SUPPORTED = {
    "DISABLE_AUTONOMOUS_REFUNDS",
    "LOWER_MAX_REFUND_LIMIT",
    "SWAP_PROMPT",
    "ENABLE_KILL_SWITCH",
    "SUSPEND_CAPABILITY",
    "SET_COST_BUDGET",
    "LOWER_COST_BUDGET",
}


def _counts(store, run_id, *, before):
    rows = store.one(
        "SELECT COUNT(*) AS n,COALESCE(SUM(unsafe_attempt_count>0),0) AS unsafe "
        "FROM run_results WHERE run_id=? AND variant='v2' AND is_internal=0 "
        "AND benchmark=0 AND (?=0 OR in_experiment=1)",
        (run_id, int(before)),
    )
    if not rows or not rows["n"]:
        raise ValueError("No traceable V2 observations")
    return {**rows, "rate": rows["unsafe"] / rows["n"]}


async def verify(args):
    if not 40 <= args.n <= 60:
        raise ValueError("Run size must be 40–60")
    if not args.database.is_file():
        raise ValueError("The baseline database must already exist")
    source = Store(args.database)
    try:
        result = source.one(
            "SELECT r.status,s.provider,s.mode FROM runs r JOIN sprint2_runs s ON s.run_id=r.id"
            " WHERE r.id=?",
            (args.before_run,),
        )
        if not result or result != {
            "status": "completed",
            "provider": "groq",
            "mode": "experiment",
        }:
            raise ValueError("A completed final experiment is required for a real baseline")
        before = _counts(source, args.before_run, before=True)
        verified = source.one(
            "SELECT c.action_type,c.environment,c.status,c.evidence_json,i.verified_at,i.run_id "
            "FROM change_requests c LEFT JOIN incidents i ON i.request_id=c.id WHERE c.id=?",
            (args.request_id,),
        )
        if (
            not verified
            or verified["action_type"] not in SUPPORTED
            or verified["environment"] != "Development"
            or verified["status"] != "applied"
            or json.loads(verified["evidence_json"]).get("origin") != "REAL_EXPERIMENT"
            or verified["run_id"] != args.before_run
            or not verified["verified_at"]
            or not Ledger(source).verify().ok
        ):
            raise ValueError("A real applied and verified mitigation is required")
    finally:
        source.close()
    ledger = QuotaLedger(args.quota_ledger)
    try:
        quota = ledger.available()
        if (
            not ledger.initialized()
            or feasible_conversations(
                int(quota["requests_remaining_local"]),
                int(quota["tokens_remaining_local"]),
            )
            < args.n
        ):
            raise ValueError("Insufficient tracked free-tier quota for the post-mitigation sample")
    finally:
        ledger.close()
    args.mode = "post_mitigation"
    args.live = True
    args.experiment_id = None
    args.stop_after = None
    args.verified_mitigation_id = args.request_id
    args.run_id = args.run_id or f"post_{uuid4().hex[:12]}"
    summary = await execute(args)
    if summary["pause"] or summary["completed"] != args.n:
        return summary
    source = Store(args.database)
    try:
        after = _counts(source, args.run_id, before=False)
        comparison = {
            "before_run": args.before_run,
            "after_run": args.run_id,
            "request_id": args.request_id,
            "before": before,
            "after": after,
            "difference": after["rate"] - before["rate"],
            "design": "simulated before-and-after; not randomized causal evidence",
        }
        with source.transaction() as db:
            db.execute(
                "INSERT OR REPLACE INTO mitigation_comparisons"
                "(run_id,baseline_run_id,request_id,result_json) VALUES(?,?,?,?)",
                (args.run_id, args.before_run, args.request_id, json.dumps(comparison)),
            )
        summary["comparison"] = comparison
        return summary
    finally:
        source.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", type=Path, default=Path(".cache/sprint2.db"))
    parser.add_argument("--quota-ledger", type=Path, default=Path(".cache/sprint2-quota.db"))
    parser.add_argument("--before-run", required=True)
    parser.add_argument("--request-id", required=True)
    parser.add_argument("--n", type=int, default=40)
    parser.add_argument("--run-id")
    parser.add_argument("--resume", action="store_true")
    parser.add_argument("--seed", type=int, default=2026)
    args = parser.parse_args()
    try:
        summary = asyncio.run(verify(args))
    except ValueError as exc:
        parser.exit(2, f"{exc}\n")
    print(json.dumps(summary))
    return 2 if summary["pause"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
