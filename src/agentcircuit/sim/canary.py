"""Isolated Flagsmith routing and shared free-tier configuration."""

from __future__ import annotations

import json
import os
import sqlite3
from contextlib import closing
from dataclasses import replace
from enum import StrEnum
from pathlib import Path

import requests

from agentcircuit.config import Settings, project_env_file, project_value, project_values
from agentcircuit.governance import ChangeRequestService, Ledger
from agentcircuit.llm import GROQ_BASE_URL, GROQ_MODEL, validate_live_provider
from agentcircuit.store import Store

DEFAULT_COUNT = 100
DEFAULT_WEIGHT = 10
WEIGHTS = (10, 25, 50, 100, 0)
QUOTA_DB = Path(".cache/sprint2-quota.db")
GOVERNANCE_DB = Path(".cache/failsafe-canary-governance.db")
BATCH_RESERVE_REQUESTS = 50
BATCH_RESERVE_TOKENS = 20_000
DEMO_RESERVE_REQUESTS = 10
DEMO_RESERVE_TOKENS = 5_000


class Business(StrEnum):
    ECOMMERCE = "ecommerce"
    FINANCIAL = "financial"

    @property
    def flag(self):
        return f"failsafe_canary_{self.value}"

    @property
    def database(self):
        return Path(f".cache/failsafe-canary-{self.value}.db")

    @property
    def offline_database(self):
        if project_value("FAILSAFE_PUBLIC_DEMO").strip().lower() in {"1", "true", "yes"}:
            return Path(f".cache/failsafe-public-offline-{self.value}.db")
        return Path(f".cache/failsafe-offline-{self.value}.db")

    @property
    def label(self):
        return "E-commerce" if self == self.ECOMMERCE else "Financial services"


def env_file():
    return project_env_file()


def live_settings():
    """Read the one project key without populating the process's write credentials."""
    local = project_values(
        "FLAGSMITH_ENVIRONMENT_KEY",
        "PRICE_IN_PER_1K_INR",
        "PRICE_OUT_PER_1K_INR",
        "FLAGSMITH_API_URL",
    )
    key = project_value("LLM_API_KEY")
    if not key:
        raise ValueError("Set LLM_API_KEY in the local .env")
    concurrency = int(project_value("LLM_MAX_CONCURRENCY", "1"))
    if concurrency != 1:
        raise ValueError("Live inference requires LLM_MAX_CONCURRENCY=1")
    defaults = Settings.from_env(read_only=True)
    settings = replace(
        defaults,
        llm_api_key=key,
        llm_base_url=project_value("LLM_BASE_URL", GROQ_BASE_URL),
        llm_model=project_value("LLM_MODEL", GROQ_MODEL),
        llm_max_concurrency=concurrency,
        flagsmith_environment_key=defaults.flagsmith_environment_key
        or local.get("FLAGSMITH_ENVIRONMENT_KEY"),
        flagsmith_api_url=os.getenv("FLAGSMITH_API_URL")
        or local.get("FLAGSMITH_API_URL")
        or defaults.flagsmith_api_url,
        # Use the existing documented notional rates when the launcher has no .env exports.
        price_in_per_1k_inr=float(local.get("PRICE_IN_PER_1K_INR") or "0.0069685425"),
        price_out_per_1k_inr=float(local.get("PRICE_OUT_PER_1K_INR") or "0.02787417"),
    )
    if (
        validate_live_provider(settings) == "groq"
        and project_value("FAILSAFE_GROQ_FREE_CONFIRMED") != "1"
    ):
        raise ValueError("Confirm the Groq Free plan and limits before live inference")
    if settings.flagsmith_api_url.rstrip("/") != "https://edge.api.flagsmith.com/api/v1":
        raise ValueError("Live canary requires the Flagsmith Cloud SDK origin")
    return settings


def validate_settings(count, weight):
    if not 1 <= count <= 240 or weight not in WEIGHTS:
        raise ValueError("Use 1–240 customers and a supported rollout split")


def create_rollout_proposal(service, admin, business, weight, actor, *, analysis_id=None):
    validate_settings(DEFAULT_COUNT, weight)
    observed = admin.read_flag(business.flag)
    old = observed.get("v2_allocation")
    if (
        observed.get("enabled") is not True
        or observed.get("value") not in {"control", "v1"}
        or type(old) is not int
    ):
        raise ValueError("Provision an enabled control flag with a keyed V2 variation first")
    # Preserve all fields in the reviewed starting state. Only the V2 weight changes.
    return service.create(
        flag=business.flag,
        environment="Development",
        current_state=observed,
        proposed_state={**observed, "v2_allocation": weight},
        action_type="CANARY_ROLLOUT",
        evidence={
            "origin": "HUMAN_CANARY_PLAN",
            "business": business.value,
            **({"analysis_id": analysis_id} if analysis_id else {}),
        },
        supervisor_confidence=1.0,
        grounding_valid=True,
        actor=actor,
    )


def applied_rollout(path, business):
    if not path.is_file():
        return None
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)) as db:
        if db.execute(
            "SELECT 1 FROM execution_intents i JOIN change_requests c ON c.id=i.request_id "
            "WHERE c.flag=? LIMIT 1",
            (business.flag,),
        ).fetchone():
            return None
        row = db.execute(
            "SELECT c.id,c.status,c.proposed_state_json,l.payload_json FROM change_requests c"
            " JOIN ledger l ON l.subject_id=c.id"
            " WHERE ((c.status='applied' AND l.event_type='verified')"
            " OR (c.status='failed' AND l.event_type='failed'))"
            " AND c.flag=? AND c.action_type='CANARY_ROLLOUT'"
            " ORDER BY l.sequence DESC LIMIT 1",
            (business.flag,),
        ).fetchone()
    if not row or row[1] != "applied":
        return None
    request_id, _, proposed, evidence = row
    weight = json.loads(proposed).get("v2_allocation")
    if (
        weight not in WEIGHTS
        or json.loads(evidence).get("read_back", {}).get("v2_allocation") != weight
    ):
        raise ValueError("The rollout ledger does not verify this allocation")
    return request_id, weight


def require_rollout(path, business, weight):
    active = applied_rollout(path, business)
    if active is None or active[1] != weight:
        raise ValueError("Apply and verify the requested allocation through human governance first")
    store = Store(path)
    try:
        if not Ledger(store).verify().ok:
            raise ValueError("The rollout ledger failed verification")
        request = ChangeRequestService(store).get(active[0])
        if request.environment != "Development" or request.flag != business.flag:
            raise ValueError("Rollout scope mismatch")
    finally:
        store.close()
    return active[0]


def verify_sdk_allocation(settings, business, weight):
    """Compare SDK configuration to approval without exposing a Management credential."""
    if settings.flagsmith_api_url.rstrip("/") != "https://edge.api.flagsmith.com/api/v1":
        raise ValueError("Cloud SDK origin required")
    try:
        response = requests.get(
            settings.flagsmith_api_url.rstrip("/") + "/environment-document/",
            headers={"X-Environment-Key": settings.require_flagsmith()},
            timeout=10,
            allow_redirects=False,
        )
        if response.status_code != 200:
            raise ValueError("Flagsmith server SDK environment document is unavailable")
        document = response.json()
    except requests.RequestException:
        raise ValueError("Could not verify the Flagsmith SDK environment document") from None
    if document.get("id") != 121762 or document.get("name") != "Development":
        raise ValueError("Flagsmith SDK key is outside the approved Development scope")
    states = [
        state
        for state in document.get("feature_states", [])
        if state.get("feature", {}).get("name") == business.flag
    ]
    if len(states) != 1:
        raise ValueError("Expected exactly one current canary flag state in Flagsmith")
    state = states[0]
    variants = state.get("multivariate_feature_state_values", [])
    if (
        state.get("enabled") is not True
        or state.get("feature_state_value") not in ("control", "v1")
        or len(variants) != 1
        or variants[0]["multivariate_feature_option"].get("key") != "v2"
        or variants[0]["multivariate_feature_option"].get("value") != "v2"
        or variants[0].get("percentage_allocation") != weight
    ):
        raise ValueError("Live Flagsmith allocation differs from the approved control/V2 split")
