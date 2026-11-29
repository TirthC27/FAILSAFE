"""Operator-only Sprint 3 governance interface. No imports from the Supervisor."""

from __future__ import annotations

import argparse
import getpass
import hmac
import json
import os
from dataclasses import asdict, replace
from pathlib import Path

import requests

from agentcircuit.config import Settings, project_value
from agentcircuit.flagsmith_admin import FlagsmithAdmin
from agentcircuit.governance import ChangeRequestService
from agentcircuit.governance.executor import Executor
from agentcircuit.store import Store

FLAG = "failsafe_sprint3_governance"
HOST = "https://api.flagsmith.com"


def adapter():
    settings = replace(
        Settings.from_env(read_only=True),
        flagsmith_admin_token=project_value("FLAGSMITH_ADMIN_TOKEN"),
    )
    try:
        result = requests.get(
            HOST + "/api/v1/projects/56913/environments/",
            headers={"Authorization": f"Api-Key {settings.require_flagsmith_admin()}"},
            timeout=10,
            allow_redirects=False,
        )
        if result.status_code != 200:
            raise RuntimeError(f"Environment lookup HTTP {result.status_code}")
        payload = result.json()
        rows = payload["results"] if isinstance(payload, dict) else payload
    except requests.RequestException:
        raise RuntimeError("Environment lookup failed") from None
    selected = [r for r in rows if r["id"] == 121762 and r["name"] == "Development"]
    if len(selected) != 1 or selected[0].get("project") != 56913:
        raise RuntimeError("Development environment scope did not match")
    return FlagsmithAdmin(
        settings,
        executable=project_value("FLAGSMITH_CLI_EXECUTABLE", "flagsmith"),
        project_id="56913",
        environment_name="Development",
        environment_key=selected[0]["api_key"],
        environ={**os.environ, "FLAGSMITH_API_URL": HOST},
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--database", type=Path, default=Path(".cache/sprint3-governance-fixture.db")
    )
    parser.add_argument(
        "operation", choices=("show", "approve", "reject", "execute", "read", "reconcile")
    )
    parser.add_argument("--request-id")
    parser.add_argument("--actor")
    parser.add_argument("--reason")
    args = parser.parse_args()
    store = Store(args.database)
    secret = os.environ.get("APPROVAL_ACTOR_TOKEN")
    service = ChangeRequestService(store, approval_secret=secret)
    try:
        if args.operation == "read":
            print(json.dumps(adapter().read_flag(FLAG)))
            return 0
        if not args.request_id:
            parser.error("--request-id is required")
        obj = service.get(args.request_id)
        if (
            obj.flag != FLAG
            or obj.environment != "Development"
            or obj.evidence.get("origin") != "FIXTURE"
        ):
            raise PermissionError("This command is restricted to the isolated governance fixture")
        if args.operation in {"approve", "reject"}:
            if not args.actor or not args.reason:
                parser.error("a human actor and reason are required")
            if (
                not secret
                or len(secret) < 24
                or not hmac.compare_digest(
                    getpass.getpass("Operator token: ").encode(), secret.encode()
                )
            ):
                raise PermissionError("An authenticated operator is required")
            op = service.approve if args.operation == "approve" else service.reject
            obj = op(obj.id, actor=args.actor, reason=args.reason)
        if args.operation in {"execute", "reconcile"}:
            executor = Executor(service, adapter())
            operation = executor.apply if args.operation == "execute" else executor.reconcile
            print(json.dumps(operation(obj.id)))
            obj = service.get(obj.id)
        print(json.dumps({"request": asdict(obj), "ledger": asdict(service.ledger.verify())}))
        return 0
    except Exception as exc:
        print(json.dumps({"error": type(exc).__name__}))
        return 2
    finally:
        store.close()


if __name__ == "__main__":
    raise SystemExit(main())
