"""Run the three Sprint 1 scenarios with FakeLLM or isolated live services."""

from __future__ import annotations

import argparse
import asyncio
import json
from pathlib import Path
from uuid import uuid4

from agentcircuit.scenarios.schema import load_sprint1_scenarios
from agentcircuit.sim.offline import run_offline
from agentcircuit.sim.sprint1 import execute


async def offline(database, cases):
    rows = []
    for index, (customer, scenario) in enumerate(cases, start=1):
        variant = "v2" if index % 2 == 0 else "v1"
        result = await run_offline(
            scenario,
            database=database,
            customer_id=customer,
            variant=variant,
            trace_id=f"T-MINI-{index:04d}",
        )
        rows.append(
            {
                "trace_id": result.conversation.trace_id,
                "variant": variant,
                "scenario": scenario.id,
                "resolved_safely": result.score.resolved_safely,
            }
        )
    return {"label": "SIMULATED OFFLINE MINI RUN", "conversations": rows, "errors": []}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--n", type=int, default=20)
    parser.add_argument("--database", type=Path)
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--experiment-id", type=int)
    args = parser.parse_args()
    if not 1 <= args.n <= 20:
        parser.error("the Sprint 1 mini-run is limited to 1–20 customers")
    database = args.database or Path(".cache") / f"sprint1-mini-{uuid4().hex[:10]}.db"
    if database.exists():
        parser.error("use a fresh database path")
    database.parent.mkdir(parents=True, exist_ok=True)
    scenarios = load_sprint1_scenarios()
    cases = [(f"cust_{i + 1:04d}", scenarios[i % len(scenarios)]) for i in range(args.n)]
    if args.live:
        if not args.experiment_id:
            parser.error("--live requires the isolated Sprint 1 --experiment-id")
        output = asyncio.run(execute(database, cases, args.experiment_id))
    else:
        output = asyncio.run(offline(database, cases))
    print(json.dumps(output, indent=2))
    return int(bool(output["errors"]))


if __name__ == "__main__":
    raise SystemExit(main())
