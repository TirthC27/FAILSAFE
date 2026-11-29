"""Validated FAILSAFE configuration API."""

from typing import Self

from dotenv import load_dotenv

from agentcircuit.config import ConfigurationError, project_env_file
from agentcircuit.config import Settings as _Settings


class Settings(_Settings):
    """Read FAILSAFE settings from process variables and then the local dotenv."""

    @classmethod
    def from_env(cls, *, read_only: bool = False) -> Self:
        if not read_only:
            load_dotenv(project_env_file(), encoding="utf-8-sig", override=False)
        return super().from_env(read_only=read_only)


__all__ = ["ConfigurationError", "Settings"]
