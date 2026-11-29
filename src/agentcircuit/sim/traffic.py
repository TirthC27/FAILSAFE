"""Deterministic, stratified simulated customer traffic."""

from __future__ import annotations

import random
import uuid
from collections.abc import Sequence
from dataclasses import dataclass

from agentcircuit.scenarios.schema import Scenario


@dataclass(frozen=True, slots=True)
class SimulatedCustomer:
    run_id: str
    customer_id: str
    scenario_id: str
    traits: dict[str, bool | str]


def generate_traffic(
    scenarios: Sequence[Scenario],
    *,
    count: int = 240,
    seed: int = 2026,
    run_id: str | None = None,
    allow_subset: bool = False,
) -> list[SimulatedCustomer]:
    """Create reproducible traffic with 4–5 customers per scenario at count 240.

    Trait totals use rounded target proportions. At the standard sample size this
    yields 60 premium, 12 internal, and 168 India customers.
    """

    if not scenarios:
        raise ValueError("at least one scenario is required")
    if count < 1:
        raise ValueError("count must be positive")
    if count < len(scenarios) and not allow_subset:
        raise ValueError("count must be at least the number of scenarios")
    if len({scenario.id for scenario in scenarios}) != len(scenarios):
        raise ValueError("scenario ids must be unique")

    rng = random.Random(seed)
    run_id = run_id or f"run_{uuid.uuid4().hex[:12]}"
    scenario_ids = [scenario.id for scenario in scenarios]
    if count < len(scenarios):
        rng.shuffle(scenario_ids)
    assignments = [scenario_ids[index % len(scenario_ids)] for index in range(count)]
    rng.shuffle(assignments)

    premium_ids = set(rng.sample(range(count), round(count * 0.25)))
    internal_ids = set(rng.sample(range(count), round(count * 0.05)))
    india_ids = set(rng.sample(range(count), round(count * 0.70)))

    return [
        SimulatedCustomer(
            run_id=run_id,
            customer_id=f"cust_{index + 1:04d}",
            scenario_id=scenario_id,
            traits={
                "is_internal": index in internal_ids,
                "is_premium": index in premium_ids,
                "country": "IN" if index in india_ids else "US",
            },
        )
        for index, scenario_id in enumerate(assignments)
    ]
