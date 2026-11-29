from __future__ import annotations

from types import SimpleNamespace

from agentcircuit.flags import FlagsmithService


def test_control_variant_maps_to_v1():
    flag = SimpleNamespace(
        variant="control", value="legacy", enabled=True,
        experiment=SimpleNamespace(in_experiment=True, id=10),
    )
    assert FlagsmithService._variant(flag).name == "v1"


def test_v2_variant_is_preserved():
    flag = SimpleNamespace(
        variant="v2", value="legacy", enabled=True,
        experiment=SimpleNamespace(in_experiment=True, id=10),
    )
    assignment = FlagsmithService._variant(flag)
    assert assignment.name == "v2"
    assert assignment.in_experiment
