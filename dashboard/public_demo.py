"""Server-side boundary for an anonymous, evidence-only demonstration."""

from agentcircuit.config import project_value


def enabled() -> bool:
    return project_value("FAILSAFE_PUBLIC_DEMO").strip().lower() in {"1", "true", "yes"}


def permits(page: str, event: dict) -> bool:
    """Allow only navigation of already recorded evidence in public mode."""
    if not enabled():
        return True
    operation = event.get("operation")
    return (
        page in {"playground", "benchmark", "experiment"}
        and operation in {"refresh", "select", "scenario"}
    ) or (page in {"flags", "supervisor"} and operation == "refresh") or (
        page == "ledger" and operation == "verify"
    )
