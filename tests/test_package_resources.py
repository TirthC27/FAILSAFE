"""Keep scenario fixtures and installed runtime resources in sync."""

from importlib.resources import files
from pathlib import Path

from agentcircuit.scenarios.schema import load_scenarios, load_sprint1_scenarios
from agentcircuit.sim.runner import _manifest
from agentcircuit.store import Store


def test_scenario_resource_is_packaged_and_matches_repository_copy():
    bundled = files("agentcircuit.scenarios").joinpath("scenarios.yaml")
    repository = Path(__file__).resolve().parents[1] / "scenarios.yaml"
    assert bundled.read_bytes() == repository.read_bytes()
    assert len(load_scenarios()) == 50
    assert len(load_sprint1_scenarios()) == 3


def test_other_runtime_resources_are_available(tmp_path):
    assert files("agentcircuit").joinpath("agents/prompts/v1_standard.md").read_text()
    store = Store(tmp_path / "fixture.db")
    store.close()
    assert len(_manifest()) == 64
