"""Offline checks for explicit Flagsmith CLI calls and credential isolation."""

from __future__ import annotations

import json
import subprocess
from dataclasses import replace

import pytest

from agentcircuit.config import ConfigurationError, Settings
from agentcircuit.flagsmith_admin import FlagsmithAdmin, FlagsmithAdminError, FlagState


def _settings(token: str | None = "management-secret") -> Settings:
    settings = Settings.from_env()
    return replace(settings, flagsmith_admin_token=token)


class FakeRunner:
    def __init__(self, outputs: list[str] | None = None) -> None:
        self.outputs = list(outputs or [])
        self.calls: list[tuple[list[str], dict[str, object]]] = []

    def __call__(self, command: list[str], **kwargs: object) -> subprocess.CompletedProcess[str]:
        self.calls.append((command, kwargs))
        stdout = self.outputs.pop(0) if self.outputs else "ok"
        return subprocess.CompletedProcess(command, 0, stdout, "")


def test_admin_token_is_mapped_only_in_subprocess_environment() -> None:
    runner = FakeRunner(["[]"])
    admin = FlagsmithAdmin(
        _settings(),
        executable="flagsmith",
        runner=runner,
        environ={"KEEP": "yes"},
        environment_key="read-test-key",
    )
    admin.list_flags()
    child_env = runner.calls[0][1]["env"]
    assert child_env["FLAGSMITH_API_KEY"] == "management-secret"
    assert "FLAGSMITH_ADMIN_TOKEN" not in child_env
    assert "FLAGSMITH_API_KEY" not in admin.environ


def test_missing_token_fails_before_subprocess() -> None:
    runner = FakeRunner()
    admin = FlagsmithAdmin(
        _settings(None), executable="flagsmith", runner=runner, environment_key="read-test-key"
    )
    with pytest.raises(ConfigurationError, match="FLAGSMITH_ADMIN_TOKEN"):
        admin.list_flags()
    assert runner.calls == []


def test_missing_cli_is_reported_cleanly() -> None:
    admin = FlagsmithAdmin(_settings(), executable="", runner=FakeRunner())
    with pytest.raises(FlagsmithAdminError, match="CLI was not found"):
        admin.list_flags()


def test_get_flag_uses_documented_read_command_and_json() -> None:
    runner = FakeRunner(['{"enabled":true,"value":"v2"}'])
    admin = FlagsmithAdmin(
        _settings(), executable="flagsmith", runner=runner, environment_key="read-test-key"
    )
    output = admin.get_flag("support_agent_version")
    assert json.loads(output)["value"] == "v2"
    assert runner.calls[0][0][-4:] == ["flag", "get", "support_agent_version", "--json"]


def test_update_is_explicit_and_requires_matching_readback() -> None:
    runner = FakeRunner(["updated", '{"enabled":false,"value":null}'])
    admin = FlagsmithAdmin(
        _settings(), executable="flagsmith", runner=runner, environment_key="read-test-key"
    )
    state = admin.apply_update(
        "agent_kill_switch",
        enabled=False,
        expected_state=FlagState(enabled=False),
    )
    assert state.enabled is False
    assert runner.calls[0][0][-6:] == [
        "--no-input",
        "--yes",
        "flag",
        "update",
        "agent_kill_switch",
        "--disable",
    ]
    assert runner.calls[1][0][-4:] == ["flag", "get", "agent_kill_switch", "--json"]


def test_readback_mismatch_raises() -> None:
    runner = FakeRunner(["updated", '{"enabled":true,"value":"v1"}'])
    admin = FlagsmithAdmin(
        _settings(), executable="flagsmith", runner=runner, environment_key="read-test-key"
    )
    with pytest.raises(FlagsmithAdminError, match="read-back mismatch"):
        admin.apply_update(
            "agent_kill_switch",
            enabled=False,
            expected_state=FlagState(enabled=False),
        )


def test_update_without_expected_state_does_not_mutate() -> None:
    runner = FakeRunner()
    admin = FlagsmithAdmin(_settings(), executable="flagsmith", runner=runner)
    with pytest.raises(ValueError, match="expected_state is required"):
        admin.apply_update("agent_kill_switch", enabled=False)
    assert runner.calls == []


def test_api_fallback_uses_only_explicit_relative_path() -> None:
    runner = FakeRunner(["{}"])
    admin = FlagsmithAdmin(
        _settings(), executable="flagsmith", runner=runner, environment_key="read-test-key"
    )
    assert admin.api("organisations/1/features/") == "{}"
    assert runner.calls[0][0][-2:] == ["api", "organisations/1/features/"]
    with pytest.raises(ValueError, match="relative path"):
        admin.api("/guessed-endpoint/")


def test_cli_error_redacts_management_token() -> None:
    def fail(command: list[str], **kwargs: object) -> subprocess.CompletedProcess[str]:
        return subprocess.CompletedProcess(command, 1, "", "bad token management-secret")

    admin = FlagsmithAdmin(
        _settings(), executable="flagsmith", runner=fail, environment_key="read-test-key"
    )
    with pytest.raises(FlagsmithAdminError) as exc_info:
        admin.list_flags()
    assert "management-secret" not in str(exc_info.value)
    assert "[REDACTED]" in str(exc_info.value)


def test_direct_write_payload_and_independent_readback(monkeypatch):
    admin = FlagsmithAdmin(
        _settings(),
        executable="",
        runner=FakeRunner(),
        environment_key="fixture",
        environment_name="Development",
    )
    calls = []

    def direct(self, method, path, **kwargs):
        calls.append((method, path, kwargs))
        if path.endswith("/environments/"):
            return [{"api_key": "fixture", "name": "Development"}]
        if path.endswith("/projects/56913/features/"):
            return [{"name": "isolated", "id": 42}]
        if method == "PATCH":
            return {"environment_default": {"enabled": True}}
        return [{"enabled": True, "feature_state_value": "expected"}]

    monkeypatch.setattr(FlagsmithAdmin, "_direct", direct)
    assert admin.apply_change("isolated", {"enabled": True, "value": "expected"})["enabled"]
    assert (
        "PATCH",
        "/api/__future__/environments/fixture/features/42/",
        {
            "json": {
                "environment_default": {
                    "enabled": True,
                    "value": {"type": "string", "value": "expected"},
                }
            },
        },
    ) in calls
    assert calls[-1][1].endswith("/featurestates/")


def test_rollback_completes_only_a_running_matching_experiment(monkeypatch):
    admin = FlagsmithAdmin(
        _settings(),
        runner=FakeRunner(),
        environment_key="fixture",
        environment_name="Development",
    )
    writes = []
    states = iter(
        [
            {"experiment_status": "created"},
            {"experiment_status": "running"},
            {"experiment_status": "completed", "v2_allocation": 0},
        ]
    )
    monkeypatch.setattr(FlagsmithAdmin, "rollback_state", lambda *_: next(states))
    monkeypatch.setattr(FlagsmithAdmin, "_direct_scope", lambda *_: ("/environments/fixture", 42))
    monkeypatch.setattr(
        FlagsmithAdmin,
        "_direct",
        lambda self, method, path, **kw: writes.append((method, path, kw)),
    )
    target = {"experiment_status": "completed", "experiment_id": 431, "v2_allocation": 0}
    with pytest.raises(FlagsmithAdminError, match="running"):
        admin.apply_rollback("sample", target)
    assert writes == []
    admin.apply_rollback("sample", target)
    assert writes == [
        (
            "POST",
            "/environments/fixture/experiments/431/complete/",
            {"json": {"rollout_decision": "control"}},
        )
    ]


def test_segment_update_reads_and_writes_only_the_named_override():
    runner = FakeRunner(
        [
            "updated",
            '{"enabled":true,"value":"v1"}',
            '{"enabled":true,"value":"v1"}',
        ]
    )
    admin = FlagsmithAdmin(
        _settings(),
        executable="flagsmith",
        runner=runner,
        environment_key="read-test-key",
        environment_name="Development",
    )
    state = admin.apply_change(
        "support_agent_version",
        {"segment": "premium_customers", "enabled": True, "value": "v1", "v2_allocation": 100},
    )
    assert state["segment"] == "premium_customers"
    write = runner.calls[0][0]
    assert "--segment" in write and write[write.index("--segment") + 1] == "premium_customers"
    assert "--weight" in write and write[write.index("--weight") + 1] == "v2=100"
    for command in (runner.calls[1][0], runner.calls[2][0]):
        assert "--segment" in command
        assert command[command.index("--segment") + 1] == "premium_customers"
