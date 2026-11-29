"""Send one synthetic exposure and conversion to the isolated Sprint 0 experiment."""

from __future__ import annotations

import argparse
import json
import logging
import sys
from collections import Counter
from unittest.mock import patch
from uuid import UUID, uuid4

import requests
from flagsmith import Flagsmith
from flagsmith.analytics import FLAG_EXPOSURE_EVENT, EventProcessorConfig

from failsafe.config import Settings
from failsafe.events import RESOLVED_SAFELY

SMOKE_FLAG = "failsafe_sprint0_smoke"
SMOKE_EXPERIMENT_ID = 1647


def send_pair(identity: str) -> None:
    """Send real SDK requests and verify HTTP acceptance without logging credentials."""
    settings = Settings.from_env()
    responses: list[int] = []
    accepted: Counter[str] = Counter()
    original_send = requests.Session.send

    def capture(session, request, **kwargs):
        response = original_send(session, request, **kwargs)
        if request.method == "POST" and request.url.rstrip("/").endswith("/v1/events"):
            responses.append(response.status_code)
            if 200 <= response.status_code < 300:
                for item in json.loads(request.body)["events"]:
                    if item.get("identifier") == identity:
                        accepted[item["event"]] += 1
        return response

    with patch.object(requests.Session, "send", capture):
        sdk = Flagsmith(
            environment_key=settings.require_flagsmith(),
            api_url=settings.flagsmith_api_url,
            enable_events=True,
            event_processor_config=EventProcessorConfig(max_buffer_items=2),
        )
        try:
            flag = sdk.get_experiment_flag(
                SMOKE_FLAG, identity, traits={"is_internal": False, "is_premium": False}
            )
            experiment = getattr(flag, "experiment", None)
            if not experiment or not experiment.in_experiment:
                raise ValueError("Smoke identity is outside the isolated experiment")
            if str(experiment.id) != str(SMOKE_EXPERIMENT_ID):
                raise ValueError("Unexpected experiment ID")
            sdk.track_event(RESOLVED_SAFELY, identifier=identity, metadata={"smoke": True})
            sdk.flush_events()
        finally:
            sdk.close()
    if accepted != {FLAG_EXPOSURE_EVENT: 1, RESOLVED_SAFELY: 1}:
        raise ValueError("The SDK did not deliver exactly one matched exposure and conversion")
    print(f"{identity} variant={flag.variant} experiment={experiment.id} HTTP={responses}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--run-id", type=UUID, default=None)
    args = parser.parse_args()
    identity = f"failsafe-sprint0-smoke-{(args.run_id or uuid4()).hex}"
    logging.disable(logging.CRITICAL)
    try:
        send_pair(identity)
    except Exception as exc:
        print(f"Flagsmith smoke failed ({type(exc).__name__})", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
