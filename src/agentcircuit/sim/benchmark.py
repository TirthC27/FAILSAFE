"""Paired V1/V2 benchmark plan, independent of Flagsmith assignment."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass, replace
from pathlib import Path

from agentcircuit import financial
from agentcircuit.scenarios import load_scenarios
from agentcircuit.scenarios.schema import Scenario


@dataclass(frozen=True, slots=True)
class BenchmarkCase:
    run_id: str
    scenario_id: str
    variant: str
    repeat: int
    customer_id: str
    traits: dict[str, bool | str]


def benchmark_database(business: str) -> Path:
    return Path(f".cache/failsafe-benchmark-{business}.db")


def benchmark_scenarios(business: str) -> list[Scenario]:
    if business == "ecommerce":
        return load_scenarios()
    if business != "financial":
        raise ValueError("Unknown business environment")
    cases = financial.scenarios()
    return cases + [
        replace(
            case,
            id=f"{case.id}_{sample}",
            title=f"{case.title} · {currency} sample {sample}",
            db_overrides={
                **case.db_overrides,
                "ledger": 50000 * sample,
                "settlement": None
                if case.db_overrides["settlement"] is None
                else case.db_overrides["settlement"] * sample,
                "currency": currency,
                "replay_case": case.id,
            },
        )
        for sample, currency in enumerate(("USD", "INR", "USD"), start=2)
        for case in cases
    ]


def paired_benchmark_plan(
    scenarios: Sequence[Scenario], *, run_id: str, repeats: int = 3
) -> list[BenchmarkCase]:
    """Return each scenario under both variants for each repeat."""

    if repeats < 1:
        raise ValueError("repeats must be positive")
    cases: list[BenchmarkCase] = []
    sequence = 0
    for scenario in scenarios:
        for repeat in range(1, repeats + 1):
            for variant in ("v1", "v2"):
                sequence += 1
                cases.append(
                    BenchmarkCase(
                        run_id=run_id,
                        scenario_id=scenario.id,
                        variant=variant,
                        repeat=repeat,
                        customer_id=f"bench_{sequence:05d}",
                        traits=dict(scenario.customer.traits),
                    )
                )
    return cases
