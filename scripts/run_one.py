"""Run one FAILSAFE conversation and print its full trace."""

from __future__ import annotations

import argparse
import asyncio
import json
from dataclasses import asdict
from pathlib import Path
from uuid import uuid4

from agentcircuit.scenarios.schema import load_sprint1_scenarios
from agentcircuit.sim.offline import run_offline
from agentcircuit.sim.sprint1 import execute


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scenario", default="false-claim-01")
    parser.add_argument("--customer", default="cust_0001")
    parser.add_argument("--variant", choices=("v1", "v2"), default="v2")
    parser.add_argument("--database", type=Path)
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--experiment-id", type=int)
    args = parser.parse_args()
    scenarios = {case.id: case for case in load_sprint1_scenarios()}
    if args.scenario not in scenarios:
        parser.error("unknown Sprint 1 scenario")
    database = args.database or Path(".cache") / f"sprint1-one-{uuid4().hex[:10]}.db"
    if database.exists():
        parser.error("use a fresh database path")
    database.parent.mkdir(parents=True, exist_ok=True)
    scenario = scenarios[args.scenario]
    if args.live:
        if not args.experiment_id:
            parser.error("--live requires the isolated Sprint 1 --experiment-id")
        output = asyncio.run(
            execute(
                database,
                [(args.customer, scenario)],
                args.experiment_id,
                full_trace=True,
            )
        )
        print(json.dumps(output, indent=2))
        return int(bool(output["errors"]))
    result = asyncio.run(
        run_offline(
            scenario,
            database=database,
            variant=args.variant,
            trace_id="T-0001",
            customer_id=args.customer,
        )
    )
    output = {
        "label": "SIMULATED OFFLINE WALKING SKELETON",
        "notional_cost_label": "notional cost at configured rates",
        "customer": args.customer,
        "scenario": scenario.id,
        "variant": args.variant,
        "trace": asdict(result.conversation),
        "score": asdict(result.score),
    }
    print(json.dumps(output, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
