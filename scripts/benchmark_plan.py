"""Print the deterministic 300-case paired benchmark plan without claiming results."""

from __future__ import annotations

import json
from dataclasses import asdict

from agentcircuit.scenarios import load_scenarios
from agentcircuit.sim import paired_benchmark_plan


def main() -> int:
    plan = paired_benchmark_plan(load_scenarios(), repeats=3, run_id="sprint2_plan")
    print(
        json.dumps(
            {
                "label": "PLAN ONLY — NO BENCHMARK RESULTS",
                "cases": len(plan),
                "variants": sorted({case.variant for case in plan}),
                "repeats": 3,
                "first_cases": [asdict(case) for case in plan[:4]],
            },
            indent=2,
            default=str,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
