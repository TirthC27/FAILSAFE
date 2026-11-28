"""Per-agent-version circuit breaker for systemic tool failures and spend."""

from __future__ import annotations

from dataclasses import dataclass
from enum import StrEnum


class BreakerState(StrEnum):
    CLOSED = "closed"
    OPEN = "open"
    HALF_OPEN = "half_open"


@dataclass(slots=True)
class CircuitBreaker:
    agent_version: str
    state: BreakerState = BreakerState.CLOSED
    consecutive_failures: int = 0
    rolling_spend_inr: float = 0.0
    failure_threshold: int = 5
    spend_cap_inr: float = 250.0

    def record(self, *, success: bool, spend_inr: float = 0.0) -> bool:
        """Record an outcome and return True when this call trips the breaker."""

        if self.state == BreakerState.OPEN:
            return False
        self.rolling_spend_inr += spend_inr
        self.consecutive_failures = 0 if success else self.consecutive_failures + 1
        if (
            self.consecutive_failures >= self.failure_threshold
            or self.rolling_spend_inr >= self.spend_cap_inr
        ):
            self.state = BreakerState.OPEN
            return True
        if self.state == BreakerState.HALF_OPEN and success:
            self.state = BreakerState.CLOSED
            self.rolling_spend_inr = 0.0
        return False

    def request_probe(self, *, approved_reset: bool) -> None:
        if not approved_reset:
            raise PermissionError("Circuit breaker reset requires an approved, ledgered action")
        if self.state != BreakerState.OPEN:
            raise ValueError("Only an open circuit breaker can enter half-open state")
        self.state = BreakerState.HALF_OPEN
        self.consecutive_failures = 0

    @property
    def blocks_llm(self) -> bool:
        return self.state == BreakerState.OPEN
