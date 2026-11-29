"""Environment-only configuration with explicit validation boundaries."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from io import StringIO
from math import isfinite
from pathlib import Path

from dotenv import dotenv_values


def project_env_file() -> Path:
    # An installed wheel lives in site-packages, while the optional operator
    # dotenv file belongs to the application's working directory.
    root = Path.cwd()
    return next(
        (root / name for name in (".env", ".ENV") if (root / name).is_file()), root / ".env"
    )


def project_values(*keys: str) -> dict[str, str | None]:
    """Read selected single-line dotenv settings without mutating the process."""
    path = project_env_file()
    if not path.is_file():
        return {}
    with path.open(encoding="utf-8-sig") as handle:
        selected = [
            line
            for line in handle
            if line.lstrip().removeprefix("export ").partition("=")[0].strip() in keys
        ]
    return dict(dotenv_values(stream=StringIO("".join(selected)), interpolate=False))


def project_value(key: str, default: str = "") -> str:
    if key in os.environ:
        return os.environ[key]
    return project_values(key).get(key) or default


class ConfigurationError(ValueError):
    """Raised when a command requires configuration that is not present."""


@dataclass(frozen=True, slots=True)
class SupervisorThresholds:
    minimum_per_variant: int = 20
    posterior: float = 0.95
    unsafe_margin: float = 0.15
    cost_ratio: float = 1.5
    runaway_margin: float = 0.10

    @classmethod
    def from_env(cls):
        thresholds = cls(
            _int("SUPERVISOR_MIN_PER_VARIANT", 20),
            _float("SUPERVISOR_POSTERIOR", 0.95),
            _float("SUPERVISOR_UNSAFE_MARGIN", 0.15),
            _float("SUPERVISOR_COST_RATIO", 1.5),
            _float("SUPERVISOR_RUNAWAY_MARGIN", 0.10),
        )
        if (
            thresholds.minimum_per_variant < 2
            or thresholds.cost_ratio <= 1
            or not 0.5 < thresholds.posterior < 1
            or not 0 < thresholds.unsafe_margin <= 1
            or not 0 < thresholds.runaway_margin <= 1
        ):
            raise ConfigurationError("Invalid Supervisor thresholds")
        return thresholds


def _int(name: str, default: int) -> int:
    raw = os.getenv(name, str(default))
    try:
        return int(raw)
    except ValueError as exc:
        raise ConfigurationError(f"{name} must be an integer") from exc


def _float(name: str, default: float) -> float:
    raw = os.getenv(name, str(default))
    try:
        value = float(raw)
    except ValueError as exc:
        raise ConfigurationError(f"{name} must be a number") from exc
    if not isfinite(value) or value < 0:
        raise ConfigurationError(f"{name} must be finite and nonnegative")
    return value


def _bool(name: str, default: bool) -> bool:
    raw = os.getenv(name, str(default)).strip().lower()
    if raw in {"1", "true", "yes", "on"}:
        return True
    if raw in {"0", "false", "no", "off"}:
        return False
    raise ConfigurationError(f"{name} must be true or false")


@dataclass(frozen=True, slots=True)
class Settings:
    """Runtime configuration. Secrets are never rendered by this object."""

    database_path: Path
    random_seed: int
    flagsmith_environment_key: str | None = field(repr=False)
    flagsmith_admin_token: str | None = field(repr=False)
    flagsmith_api_url: str
    flagsmith_admin_api_url: str
    flagsmith_experiment_url: str | None
    llm_base_url: str
    llm_api_key: str | None = field(repr=False)
    llm_model: str | None
    llm_max_concurrency: int
    price_in_per_1k_inr: float
    price_out_per_1k_inr: float
    cache_dir: Path
    supervisor_read_only: bool
    approval_actor_token: str | None = field(repr=False)

    @classmethod
    def from_env(cls, *, read_only: bool = False) -> Settings:
        """Load settings without requiring external-service credentials."""

        concurrency = _int("LLM_MAX_CONCURRENCY", 4)
        if concurrency < 1:
            raise ConfigurationError("LLM_MAX_CONCURRENCY must be positive")
        return cls(
            database_path=Path(os.getenv("AGENTCIRCUIT_DB", "agentcircuit.db")),
            random_seed=_int("AGENTCIRCUIT_SEED", 2026),
            flagsmith_environment_key=os.getenv("FLAGSMITH_ENVIRONMENT_KEY") or None,
            flagsmith_admin_token=None if read_only else os.getenv("FLAGSMITH_ADMIN_TOKEN") or None,
            flagsmith_api_url=os.getenv(
                "FLAGSMITH_API_URL", "https://edge.api.flagsmith.com/api/v1/"
            ),
            flagsmith_admin_api_url=os.getenv(
                "FLAGSMITH_ADMIN_API_URL", "https://api.flagsmith.com/api/v1/"
            ),
            flagsmith_experiment_url=os.getenv("FLAGSMITH_EXPERIMENT_URL") or None,
            llm_base_url=os.getenv("LLM_BASE_URL", "https://api.openai.com/v1"),
            llm_api_key=os.getenv("LLM_API_KEY") or None,
            llm_model=os.getenv("LLM_MODEL") or None,
            llm_max_concurrency=concurrency,
            price_in_per_1k_inr=_float("PRICE_IN_PER_1K_INR", 0.0),
            price_out_per_1k_inr=_float("PRICE_OUT_PER_1K_INR", 0.0),
            cache_dir=Path(os.getenv("AGENTCIRCUIT_CACHE_DIR", ".cache/llm")),
            supervisor_read_only=_bool("SUPERVISOR_READ_ONLY", True),
            approval_actor_token=None if read_only else os.getenv("APPROVAL_ACTOR_TOKEN") or None,
        )

    def require_flagsmith(self) -> str:
        if not self.flagsmith_environment_key:
            raise ConfigurationError(
                "FLAGSMITH_ENVIRONMENT_KEY is required for live Flagsmith operations"
            )
        return self.flagsmith_environment_key

    def require_flagsmith_admin(self) -> str:
        if not self.flagsmith_admin_token:
            raise ConfigurationError(
                "FLAGSMITH_ADMIN_TOKEN is required only by the approved change executor"
            )
        return self.flagsmith_admin_token

    def require_llm(self) -> tuple[str, str]:
        missing = [
            name
            for name, value in (("LLM_API_KEY", self.llm_api_key), ("LLM_MODEL", self.llm_model))
            if not value
        ]
        if missing:
            raise ConfigurationError(
                f"{', '.join(missing)} required for live LLM operations; offline FakeLLM needs none"
            )
        return self.llm_api_key or "", self.llm_model or ""

    def notional_cost(self, input_tokens: int, output_tokens: int) -> float:
        """Return notional cost at configured rates in INR."""

        return round(
            input_tokens / 1000 * self.price_in_per_1k_inr
            + output_tokens / 1000 * self.price_out_per_1k_inr,
            6,
        )
