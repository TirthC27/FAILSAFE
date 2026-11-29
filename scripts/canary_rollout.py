"""Plan, approve and apply exact Development canary allocations."""

from __future__ import annotations

import argparse
import json
from contextlib import closing
from pathlib import Path

from agentcircuit.config import project_value
from agentcircuit.governance import ChangeRequestService, Ledger
from agentcircuit.governance.executor import Executor
from agentcircuit.sim.canary import (
    DEFAULT_WEIGHT,
    GOVERNANCE_DB,
    WEIGHTS,
    Business,
    create_rollout_proposal,
)
from agentcircuit.store import Store
from scripts.governance_fixture import adapter


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "action", choices=("provision", "propose", "approve", "reject", "apply", "verify")
    )
    parser.add_argument("--business", choices=list(Business), default=Business.ECOMMERCE)
    parser.add_argument("--v2-percent", type=int, choices=WEIGHTS, default=DEFAULT_WEIGHT)
    parser.add_argument("--database", type=Path, default=GOVERNANCE_DB)
    parser.add_argument("--request")
    parser.add_argument("--actor")
    parser.add_argument("--reason")
    parser.add_argument("--confirm", action="store_true", help="Attest to review of the exact diff")
    args = parser.parse_args()
    if args.action != "verify" and not args.actor:
        parser.error("--actor is required")
    if args.action in {"approve", "reject"} and (not args.confirm or not args.reason):
        parser.error("Review the proposed diff and provide --confirm and --reason")
    if args.action in {"approve", "reject", "apply"} and not args.request:
        parser.error("--request is required")
    if args.action == "provision":
        if not args.confirm:
            parser.error("Confirm creation of a control-only canary flag with --confirm")
        state = provision_flag(adapter(), Business(args.business))
        print(json.dumps({"flag": Business(args.business).flag, "state": state}))
        return 0
    secret = project_value("APPROVAL_ACTOR_TOKEN")
    if args.action in {"approve", "apply"} and len(secret) < 24:
        parser.error("Set a local APPROVAL_ACTOR_TOKEN of at least 24 characters")
    with closing(Store(args.database)) as store:
        service = ChangeRequestService(store, approval_secret=secret or None)
        if args.action == "verify":
            result = Ledger(store).verify()
            print(json.dumps({"verified": result.ok, "rows": result.rows_checked}))
            return 0 if result.ok else 2
        if args.action == "propose":
            req = create_rollout_proposal(
                service, adapter(), Business(args.business), args.v2_percent, args.actor
            )
        else:
            req = service.get(args.request)
            if req.action_type != "CANARY_ROLLOUT" or req.flag != Business(args.business).flag:
                parser.error("Request is outside the selected canary rollout scope")
            if args.action == "apply":
                Executor(service, adapter()).apply(req.id, actor=args.actor)
                req = service.get(req.id)
            else:
                decide = service.approve if args.action == "approve" else service.reject
                req = decide(req.id, actor=args.actor, reason=args.reason)
        print(
            json.dumps(
                {
                    "request": req.id,
                    "flag": req.flag,
                    "status": req.status.value,
                    "current": req.current_state,
                    "proposed": req.proposed_state,
                }
            )
        )
    return 0


def provision_flag(admin, business):
    """Bootstrap missing resources at zero V2 traffic, without changing existing weights."""
    flag = business.flag
    rows = admin._rows(
        admin._direct(
            "GET",
            f"/api/v1/projects/{admin.project_id}/features/",
            params={"name": flag, "page_size": 100},
        )
    )
    if not any(row["name"] == flag for row in rows):
        admin._run(
            ["--no-input", "--yes", "feature", "create", flag, "--value", "control", "--enabled"]
        )
    observed = admin.read_flag(flag)
    if observed.get("enabled") is not True or observed.get("value") != "control":
        raise ValueError("Existing flag does not have the control baseline")
    if "v2_allocation" not in observed:
        admin._run(
            [
                "--no-input",
                "--yes",
                "feature",
                "variant",
                "add",
                flag,
                "--key",
                "v2",
                "--value",
                "v2",
                "--weight",
                "0",
            ]
        )
        observed = admin.read_flag(flag)
        if observed.get("v2_allocation") != 0:
            raise ValueError("Initial zero V2 allocation did not verify")
    return observed


if __name__ == "__main__":
    raise SystemExit(main())
