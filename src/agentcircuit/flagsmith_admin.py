"""Explicit, auditable Flagsmith CLI operations for approved changes."""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
from collections.abc import Callable, Mapping, Sequence
from dataclasses import asdict, dataclass

import requests

from .config import ConfigurationError, Settings

CommandRunner = Callable[..., subprocess.CompletedProcess[str]]


class FlagsmithAdminError(RuntimeError):
    """Raised for unavailable CLI, failed commands, or unverifiable state."""


class CLIUnavailable(FlagsmithAdminError):
    """No CLI subprocess could start, so a direct fallback cannot repeat a write."""


class FlagsmithReadBackMismatch(FlagsmithAdminError):
    """The remote response was readable but differed from the approved state."""


@dataclass(frozen=True, slots=True)
class FlagState:
    """The live state fields that can be compared after an approved update."""

    enabled: bool | None = None
    value: object = None
    variant: str | None = None


class FlagsmithAdmin:
    """Management CLI adapter pinned to one project and explicit environment."""

    requires_signed_approval = True

    def __init__(
        self,
        settings: Settings | None = None,
        *,
        executable: str = "flagsmith",
        runner: CommandRunner = subprocess.run,
        environ: Mapping[str, str] | None = None,
        project_id: str = "56913",
        environment_key: str | None = None,
        environment_name: str | None = None,
    ) -> None:
        self.settings = settings or Settings.from_env()
        if runner is subprocess.run:
            self.executable = (
                shutil.which(executable) if os.path.dirname(executable) == "" else executable
            )
            if os.name == "nt" and self.executable and not self.executable.lower().endswith(".exe"):
                self.executable = shutil.which("flagsmith.exe")
        else:
            self.executable = executable
        self.runner = runner
        self.environ = dict(os.environ if environ is None else environ)
        self.project_id = str(project_id)
        self.environment_key = environment_key
        self.environment_name = environment_name
        if not self.project_id.isdigit():
            raise ValueError("project_id must be numeric")

    def _scope_args(self) -> list[str]:
        if not self.environment_key:
            raise ConfigurationError(
                "An explicit Flagsmith client environment_key is required for scoped CLI operations"
            )
        if self.environment_name is not None and not self.environment_name.strip():
            raise ValueError("environment_name must be non-empty when provided")
        if not re.fullmatch(r"[a-zA-Z0-9_-]+", self.environment_key):
            raise ValueError("Invalid client environment selector")
        return [
            "--api-url",
            "https://api.flagsmith.com",
            "--project",
            self.project_id,
            "--environment",
            self.environment_key,
        ]

    def _admin_env(self) -> dict[str, str]:
        token = self.settings.flagsmith_admin_token
        if not token:
            raise ConfigurationError("FLAGSMITH_ADMIN_TOKEN is required for Flagsmith management")
        child_env = self.environ.copy()
        child_env["FLAGSMITH_API_KEY"] = token
        # Do not pass the project's misleadingly named variable to the CLI.
        child_env.pop("FLAGSMITH_ADMIN_TOKEN", None)
        child_env.pop("LLM_API_KEY", None)
        child_env.pop("APPROVAL_ACTOR_TOKEN", None)
        return child_env

    def _run(self, args: Sequence[str]) -> str:
        if not self.executable:
            raise CLIUnavailable(
                "Flagsmith CLI was not found. Install the official Flagsmith CLI and retry."
            )
        try:
            result = self.runner(
                [self.executable, *self._scope_args(), *args],
                check=False,
                capture_output=True,
                text=True,
                env=self._admin_env(),
                timeout=20,
            )
        except subprocess.TimeoutExpired:
            raise FlagsmithAdminError("Flagsmith CLI operation timed out") from None
        except OSError:
            raise CLIUnavailable("Could not start Flagsmith CLI") from None
        if result.returncode != 0:
            detail = (result.stderr or result.stdout or "no CLI details").strip()
            for secret in (self.settings.flagsmith_admin_token, self.environment_key):
                if secret:
                    detail = detail.replace(secret, "[REDACTED]")
            raise FlagsmithAdminError(f"Flagsmith CLI exited with {result.returncode}: {detail}")
        return result.stdout.strip()

    def list_flags(self) -> str:
        """Return CLI output for the current project's configured environment."""

        return self._run(("flag", "list"))

    def get_flag(self, feature: str, *, segment: str | None = None) -> str:
        """Read one feature using the CLI's JSON output when supported."""

        self._validate_feature(feature)
        args = ["flag", "get", feature]
        if segment is not None:
            self._validate_segment(segment)
            args.extend(("--segment", segment))
        args.append("--json")
        return self._run(args)

    def read_flag(self, feature: str, *, segment: str | None = None) -> dict[str, object]:
        """Return parsed state for the governed executor."""

        try:
            payload = json.loads(self.get_flag(feature, segment=segment))
        except CLIUnavailable:
            if segment is not None:
                raise FlagsmithAdminError("Segment read requires the Flagsmith CLI") from None
            return self._direct_read(feature)
        if isinstance(payload, list) and len(payload) == 1:
            payload = payload[0]
        state = asdict(self._parse_state(json.dumps(payload)))
        if segment is not None:
            state["segment"] = segment
        for variant in payload.get("variants", []):
            if variant.get("key") == "v2":
                state["v2_allocation"] = int(variant["weight"])
        return state

    def _direct(self, method: str, path: str, **kwargs):
        try:
            response = requests.request(
                method,
                f"https://api.flagsmith.com{path}",
                headers={"Authorization": f"Api-Key {self.settings.require_flagsmith_admin()}"},
                timeout=12,
                allow_redirects=False,
                **kwargs,
            )
        except requests.RequestException:
            raise FlagsmithAdminError("Flagsmith Management API transport failure") from None
        if not 200 <= response.status_code < 300:
            raise FlagsmithAdminError(f"Flagsmith Management API HTTP {response.status_code}")
        return response.json()

    @staticmethod
    def _rows(body):
        if isinstance(body, dict):
            if body.get("next"):
                raise FlagsmithAdminError("Management API pagination requires reconciliation")
            return body["results"]
        return body

    def _direct_scope(self, feature: str):
        self._scope_args()
        self._validate_feature(feature)
        project = self.project_id
        environments = self._rows(
            self._direct(
                "GET",
                f"/api/v1/projects/{project}/environments/",
            )
        )
        scope = [r for r in environments if r.get("api_key") == self.environment_key]
        if len(scope) != 1 or scope[0]["name"] != self.environment_name:
            raise FlagsmithAdminError("Management API environment scope did not match")
        features = self._rows(
            self._direct(
                "GET",
                f"/api/v1/projects/{project}/features/",
                params={"name": feature, "page_size": 100},
            )
        )
        found = [row for row in features if row["name"] == feature]
        if len(found) != 1:
            raise FlagsmithAdminError("Management API feature did not resolve uniquely")
        return f"/api/v1/environments/{self.environment_key}", int(found[0]["id"])

    def rollback_state(self, feature: str, experiment_id: int) -> dict[str, object]:
        if type(experiment_id) is not int or experiment_id < 1:
            raise ValueError("A verified numerical experiment ID is required")
        scope, feature_id = self._direct_scope(feature)
        experiment = self._direct("GET", f"{scope}/experiments/{experiment_id}/")
        selected = experiment.get("feature")
        selected_id = selected.get("id") if isinstance(selected, dict) else selected
        if experiment.get("id") != experiment_id or selected_id != feature_id:
            raise FlagsmithAdminError("Experiment and approved feature scope differ")
        return {
            **self.read_flag(feature),
            "experiment_id": experiment_id,
            "experiment_status": experiment["status"],
        }

    def apply_rollback(self, feature: str, state: dict[str, object]) -> None:
        if state.get("v2_allocation") != 0 or state.get("experiment_status") != "completed":
            raise ValueError("An experiment rollback must complete to control")
        experiment_id = state["experiment_id"]
        before = self.rollback_state(feature, experiment_id)
        if before["experiment_status"] != "running":
            raise FlagsmithAdminError("Only a running experiment can be rolled back")
        scope, _ = self._direct_scope(feature)
        self._direct(
            "POST",
            f"{scope}/experiments/{experiment_id}/complete/",
            json={"rollout_decision": "control"},
        )
        observed = self.rollback_state(feature, experiment_id)
        if observed["experiment_status"] != "completed":
            raise FlagsmithReadBackMismatch("Rollback experiment did not complete")
        if observed.get("v2_allocation") != 0:
            self.apply_change(feature, {"v2_allocation": 0})

    def _direct_read(self, feature: str) -> dict[str, object]:
        scope, feature_id = self._direct_scope(feature)
        rows = self._rows(
            self._direct(
                "GET",
                f"{scope}/featurestates/",
                params={"feature": feature_id},
            )
        )
        matches = [
            r for r in rows if r.get("feature_segment") is None and r.get("identity") is None
        ]
        if len(matches) != 1:
            raise FlagsmithAdminError("Environment default did not resolve uniquely")
        row = matches[0]
        return asdict(FlagState(row["enabled"], row["feature_state_value"]))

    @staticmethod
    def _value(value):
        kind = {bool: "boolean", int: "integer", str: "string"}.get(type(value))
        if not kind:
            raise ValueError("Only string, integer and boolean flag values are supported")
        return {"type": kind, "value": str(value).lower() if kind == "boolean" else str(value)}

    def _direct_write(self, feature, proposed_state):
        scope, feature_id = self._direct_scope(feature)
        delta = dict(proposed_state)
        if "value" in delta:
            delta["value"] = self._value(delta["value"])
        if "v2_allocation" in delta:
            raise FlagsmithAdminError("Multivariate fallback writes need verified variant IDs")
        path = scope.replace("/api/v1/", "/api/__future__/", 1)
        self._direct("PATCH", f"{path}/features/{feature_id}/", json={"environment_default": delta})
        result = self._direct_read(feature)
        if any(
            type(result.get(k)) is not type(v) or result.get(k) != v
            for k, v in proposed_state.items()
        ):
            raise FlagsmithReadBackMismatch("Management API read-back mismatch")
        return result

    def apply_change(self, feature: str, proposed_state: dict[str, object]) -> dict[str, object]:
        """Apply only CLI fields whose read-back semantics were verified."""

        unsupported = set(proposed_state) - {"enabled", "value", "v2_allocation", "segment"}
        if unsupported:
            raise FlagsmithAdminError(
                "Unsupported CLI state fields require a verified implementation: "
                f"{sorted(unsupported)}"
            )
        if not proposed_state or (
            "enabled" in proposed_state and type(proposed_state["enabled"]) is not bool
        ):
            raise ValueError("Invalid flag change")
        segment = proposed_state.get("segment")
        if segment is not None:
            if not isinstance(segment, str):
                raise ValueError("segment must be a string")
            self._validate_segment(segment)
        value = proposed_state.get("value")
        kind = self._value(value)["type"] if "value" in proposed_state else None
        expected = FlagState(
            enabled=proposed_state.get("enabled"),
            value=proposed_state.get("value"),
        )
        try:
            self.apply_update(
                feature,
                enabled=expected.enabled,
                value=expected.value,
                value_type=kind,
                weight=proposed_state.get("v2_allocation"),
                expected_state=expected,
                segment=segment,
            )
        except CLIUnavailable:
            if segment is not None:
                raise FlagsmithAdminError("Segment writes require the Flagsmith CLI") from None
            return self._direct_write(feature, proposed_state)
        return self.read_flag(feature, segment=segment)

    def apply_update(
        self,
        feature: str,
        *,
        enabled: bool | None = None,
        value: object = None,
        value_type: str | None = None,
        weight: int | None = None,
        expected_state: FlagState | None = None,
        segment: str | None = None,
    ) -> FlagState:
        """Apply an explicitly requested update, then require matching live read-back."""

        self._validate_feature(feature)
        if segment is not None:
            self._validate_segment(segment)
        if expected_state is None:
            raise ValueError("expected_state is required before applying a remote change")
        args = ["--no-input", "--yes", "flag", "update", feature]
        if enabled is not None:
            args.append("--enable" if enabled else "--disable")
        if value is not None:
            args.extend(("--value=" + self._value(value)["value"],))
        if value_type is not None:
            args.extend(("--type", value_type))
        if weight is not None:
            args.extend(("--weight", f"v2={weight}"))
        if segment is not None:
            args.extend(("--segment", segment))
        if len(args) == 5:
            raise ValueError("apply_update requires at least one state field")
        if weight is not None and not 0 <= weight <= 100:
            raise ValueError("weight must be between 0 and 100")

        self._run(args)
        try:
            observed = self._parse_state(self.get_flag(feature, segment=segment))
        except CLIUnavailable as exc:
            raise FlagsmithAdminError("CLI write dispatched; read-back unavailable") from exc
        if not _matches(expected_state, observed):
            raise FlagsmithReadBackMismatch(
                f"Flagsmith read-back mismatch for {feature}: "
                f"expected {expected_state!r}, observed {observed!r}"
            )
        return observed

    def api(self, path: str) -> str:
        """Invoke the CLI's raw Management API read using a caller-supplied path.

        The adapter deliberately does not construct endpoints because exact resource paths
        vary by Flagsmith version and deployment. This fallback is read-only. For mutations,
        use the documented flag update command through :meth:`apply_update`.
        """

        if not re.fullmatch(r"[a-zA-Z0-9/_?=&.-]+", path) or (
            path.startswith("/") or ".." in path.split("/")
        ):
            raise ValueError("API path must be a non-empty relative path without traversal")
        return self._run(("api", path))

    @staticmethod
    def _validate_feature(feature: str) -> None:
        if not re.fullmatch(r"[a-zA-Z0-9_][a-zA-Z0-9_-]*", feature):
            raise ValueError("feature must be a non-empty CLI-safe feature name")

    @staticmethod
    def _validate_segment(segment: str) -> None:
        if not re.fullmatch(r"[a-zA-Z0-9_][a-zA-Z0-9_-]*", segment):
            raise ValueError("segment must be a CLI-safe segment id or name")

    @staticmethod
    def _parse_state(output: str) -> FlagState:
        try:
            payload = json.loads(output)
        except json.JSONDecodeError as exc:
            raise FlagsmithAdminError(
                "Flagsmith CLI did not return parseable JSON for flag state"
            ) from exc
        if isinstance(payload, list):
            if len(payload) != 1:
                raise FlagsmithAdminError(
                    "Flagsmith flag get returned an unexpected number of records"
                )
            payload = payload[0]
        if not isinstance(payload, dict):
            raise FlagsmithAdminError("Flagsmith flag get returned an unexpected JSON shape")
        enabled = payload.get("enabled")
        if enabled is not None and not isinstance(enabled, bool):
            raise FlagsmithAdminError("Flagsmith flag enabled field was not boolean")
        value = payload.get("value")
        variant = payload.get("variant")
        if variant is None and isinstance(value, str):
            variant = value if value in {"v1", "v2"} else None
        return FlagState(enabled=enabled, value=value, variant=variant)


def _matches(expected: FlagState, observed: FlagState) -> bool:
    return all(
        target is None or actual == target
        for target, actual in (
            (expected.enabled, observed.enabled),
            (expected.value, observed.value),
            (expected.variant, observed.variant),
        )
    )
