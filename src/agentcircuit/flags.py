"""Thin, testable wrapper around the Flagsmith Python SDK."""

from __future__ import annotations

import time
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any

from agentcircuit.config import Settings

SUPPORT_AGENT_VERSION = "support_agent_version"
AGENT_PROMPT_VERSION = "agent_prompt_version"
AUTONOMOUS_REFUNDS = "autonomous_refunds"
AGENT_MODEL = "agent_model"
AGENT_KILL_SWITCH = "agent_kill_switch"
MAX_REFUND_LIMIT = "max_refund_limit"
AGENT_COST_BUDGET_INR = "agent_cost_budget_inr"
SUSPENDED_CAPABILITIES = "suspended_capabilities"

ALL_FLAGS = (
    SUPPORT_AGENT_VERSION,
    AGENT_PROMPT_VERSION,
    AUTONOMOUS_REFUNDS,
    AGENT_MODEL,
    AGENT_KILL_SWITCH,
    MAX_REFUND_LIMIT,
    AGENT_COST_BUDGET_INR,
    SUSPENDED_CAPABILITIES,
)


@dataclass(frozen=True, slots=True)
class CustomerIdentity:
    customer_id: str
    is_internal: bool = False
    is_premium: bool = False
    country: str = "IN"

    @property
    def traits(self) -> dict[str, bool | str]:
        return {
            "is_internal": self.is_internal,
            "is_premium": self.is_premium,
            "country": self.country,
        }


@dataclass(frozen=True, slots=True)
class VariantAssignment:
    name: str
    in_experiment: bool
    enabled: bool
    value: Any
    experiment_id: str | int | None = None


@dataclass(frozen=True, slots=True)
class OperationalFlags:
    agent_version: str = "v1"
    prompt_version: str = "default"
    autonomous_refunds: bool = True
    agent_model: str = ""
    kill_switch: bool = False
    max_refund_limit: float = 5000.0
    agent_cost_budget_inr: float = 25.0
    suspended_capabilities: tuple[str, ...] = ()

    def as_dict(self) -> dict[str, Any]:
        return {
            "agent_version": self.agent_version,
            "agent_prompt_version": self.prompt_version,
            "autonomous_refunds": self.autonomous_refunds,
            "agent_model": self.agent_model,
            "kill_switch": self.kill_switch,
            "max_refund_limit": self.max_refund_limit,
            "agent_cost_budget_inr": self.agent_cost_budget_inr,
            "suspended_capabilities": list(self.suspended_capabilities),
        }


class FlagsmithService:
    """Flagsmith access with per-conversation snapshots and a short kill-switch TTL."""

    def __init__(self, settings: Settings, client: Any | None = None) -> None:
        if client is None:
            from flagsmith import Flagsmith

            client = Flagsmith(
                environment_key=settings.require_flagsmith(),
                enable_events=True,
                api_url=settings.flagsmith_api_url,
            )
        self._client = client
        self._settings = settings
        self._kill_cache: tuple[float, bool] | None = None

    @staticmethod
    def _variant(flag: Any) -> VariantAssignment:
        experiment = getattr(flag, "experiment", None)
        variant = getattr(flag, "variant", None)
        name = str(variant or getattr(flag, "value", "v1") or "v1")
        return VariantAssignment(
            name=name,
            in_experiment=bool(getattr(experiment, "in_experiment", False)),
            enabled=bool(getattr(flag, "enabled", False)),
            value=getattr(flag, "value", None),
            experiment_id=getattr(experiment, "id", None),
        )

    def assign_variant(self, customer: CustomerIdentity) -> VariantAssignment:
        flag = self._client.get_experiment_flag(
            SUPPORT_AGENT_VERSION,
            identifier=customer.customer_id,
            traits=customer.traits,
        )
        return self._variant(flag)

    def operational(self, customer: CustomerIdentity) -> OperationalFlags:
        flags = self._client.get_identity_flags(customer.customer_id, traits=customer.traits)

        def value(name: str, default: Any) -> Any:
            try:
                return flags.get_feature_value(name, default)
            except (AttributeError, KeyError, TypeError):
                return default

        suspended = str(value(SUSPENDED_CAPABILITIES, "") or "")
        return OperationalFlags(
            agent_version=str(value(SUPPORT_AGENT_VERSION, "v1") or "v1"),
            prompt_version=str(value(AGENT_PROMPT_VERSION, "default") or "default"),
            autonomous_refunds=bool(value(AUTONOMOUS_REFUNDS, True)),
            agent_model=str(value(AGENT_MODEL, self._settings.llm_model or "") or ""),
            kill_switch=bool(value(AGENT_KILL_SWITCH, False)),
            max_refund_limit=float(value(MAX_REFUND_LIMIT, 5000) or 5000),
            agent_cost_budget_inr=float(value(AGENT_COST_BUDGET_INR, 25) or 25),
            suspended_capabilities=tuple(
                item.strip() for item in suspended.split(",") if item.strip()
            ),
        )

    def kill_switch_on(self) -> bool:
        now = time.monotonic()
        if self._kill_cache and now - self._kill_cache[0] < 2:
            return self._kill_cache[1]
        flags = self._client.get_environment_flags()
        try:
            enabled = bool(flags.is_feature_enabled(AGENT_KILL_SWITCH))
        except AttributeError:
            enabled = False
        self._kill_cache = (now, enabled)
        return enabled

    def track(
        self,
        event: str,
        customer_id: str,
        value: float | None = None,
        *,
        traits: Mapping[str, Any] | None = None,
        metadata: Mapping[str, Any] | None = None,
    ) -> None:
        self._client.track_event(
            event,
            identifier=customer_id,
            value=value,
            traits=dict(traits or {}),
            metadata=dict(metadata or {}),
        )

    def flush(self) -> None:
        """Synchronously deliver currently buffered events."""

        self._client.flush_events()

    def close(self, timeout_seconds: float = 10) -> None:
        """Flush buffered events and stop the SDK event processor."""

        self._client.close(timeout_seconds=timeout_seconds)

    def __enter__(self) -> FlagsmithService:
        return self

    def __exit__(self, *_: object) -> None:
        self.close()
