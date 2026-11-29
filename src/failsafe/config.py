"""Validated FAILSAFE configuration API."""

from typing import Self

from dotenv import load_dotenv

from agentcircuit.config import ConfigurationError
from agentcircuit.config import Settings as _Settings


class Settings(_Settings):
    """Read FAILSAFE settings from process variables and then the local dotenv."""

    @classmethod
    def from_env(cls) -> Self:
        load_dotenv(".env", encoding="utf-8-sig", override=False)
        return super().from_env()

__all__ = ["ConfigurationError", "Settings"]
