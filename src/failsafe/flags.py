"""FAILSAFE Flagsmith integration API."""
from agentcircuit.flags import (
    CustomerIdentity,
    FlagsmithService,
    OperationalFlags,
    VariantAssignment,
)

__all__ = [name for name in globals() if name.isupper()] + [
    "CustomerIdentity", "FlagsmithService", "OperationalFlags", "VariantAssignment"
]
