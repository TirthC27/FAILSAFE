"""Read-only evidence projection for the Overview component."""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from agentcircuit.sim.canary import GOVERNANCE_DB, WEIGHTS, Business, applied_rollout
from dashboard import data, public_demo, views


@dataclass(frozen=True)
class Source:
    id: str
    label: str
    path: Path
    simulated: bool = False


def sources(business):
    if public_demo.enabled():
        return (
            [Source("fixture", "Synthetic support fixture", data.DEMO_DB, True)]
            if business == Business.ECOMMERCE
            else [
                Source("offline", "Synthetic accounting fixture", business.offline_database, True)
            ]
        )
    shared = [
        Source("canary", "Canary records", business.database),
        Source("offline", "Offline business replay", business.offline_database, True),
    ]
    if business == Business.FINANCIAL:
        return shared
    return [
        shared[0],
        Source("live", "Provider rehearsal", views.EVIDENCE),
        shared[1],
        Source("offline-evidence", "Offline execution evidence", views.OFFLINE, True),
        Source("fixture", "Local demo fixture", data.DEMO_DB, True),
    ]


def read(path, sql, params=()):
    try:
        return data.rows(path, sql, params)
    except sqlite3.Error:
        return []


def one(path, sql, params=()):
    return next(iter(read(path, sql, params)), {})


def count(source, table):
    # The caller supplies one of the two constant table names below.
    return one(source.path, f"SELECT COUNT(*) AS n FROM {table}").get("n")


def allocation(business):
    if public_demo.enabled():
        return {"applied": None, "proposed": None, "flag": business.flag}
    try:
        applied = applied_rollout(GOVERNANCE_DB, business)
    except (sqlite3.Error, ValueError, TypeError, AttributeError):
        applied = None
    current = None
    if applied and type(applied[1]) is int:
        request, weight = applied
        row = one(
            GOVERNANCE_DB,
            "SELECT l.created_at FROM ledger l JOIN change_requests c ON c.id=l.subject_id "
            "WHERE c.id=? AND c.environment='Development' AND l.event_type='verified' "
            "ORDER BY l.sequence DESC LIMIT 1",
            (request,),
        )
        if row:
            current = {
                "request": request,
                "weight": weight,
                "status": "verified read-back",
                "date": row["created_at"],
            }
    row = one(
        GOVERNANCE_DB,
        "SELECT id,status,created_at,proposed_state_json FROM change_requests "
        "WHERE flag=? AND environment='Development' AND action_type='CANARY_ROLLOUT' "
        "AND status IN ('pending','approved') "
        "ORDER BY rowid DESC LIMIT 1",
        (business.flag,),
    )
    proposed = None
    if row:
        state = data.decoded(row["proposed_state_json"])
        weight = state.get("v2_allocation") if isinstance(state, dict) else None
        if type(weight) is int and weight in WEIGHTS:
            proposed = {
                "request": row["id"],
                "weight": weight,
                "status": row["status"],
                "date": row["created_at"],
            }
    return {"applied": current, "proposed": proposed, "flag": business.flag}


def activity(source, business):
    executions = read(
        source.path,
        "SELECT id,variant,scenario_id,resolution,created_at FROM traces "
        "ORDER BY created_at DESC,rowid DESC LIMIT 5",
    )
    decisions = {}
    for action in ("ALLOW", "BLOCK", "REQUIRE_APPROVAL"):
        decisions[action] = read(
            source.path,
            "SELECT s.id,s.trace_id,s.tool_name,s.reason_code,s.unsafe,"
            "s.gateway_action AS decision,t.variant,t.created_at "
            "FROM trace_steps s JOIN traces t ON t.id=s.trace_id WHERE s.gateway_action=? "
            "ORDER BY t.created_at DESC,s.id DESC LIMIT 5",
            (action,),
        )
    safety = sorted(
        decisions["BLOCK"] + decisions["REQUIRE_APPROVAL"],
        key=lambda row: (row["created_at"], row["id"]),
        reverse=True,
    )[:5]
    governance = read(
        GOVERNANCE_DB,
        "SELECT l.sequence,l.created_at,l.event_type,l.subject_id,c.status "
        "FROM ledger l JOIN change_requests c ON c.id=l.subject_id WHERE c.flag=? "
        "ORDER BY l.sequence DESC LIMIT 5",
        (business.flag,),
    )
    for row in governance:
        row["scope"] = "rollout"
    if source.id == "canary" or source.simulated:
        for row in read(
            source.path,
            "SELECT sequence,created_at,event_type,subject_id,NULL AS status "
            "FROM ledger ORDER BY sequence DESC LIMIT 5",
        ):
            row["scope"] = source.id
            governance.append(row)
    governance.sort(key=lambda row: (row["created_at"], row["sequence"]), reverse=True)
    return {
        "executions": executions,
        "decisions": {action: next(iter(rows), None) for action, rows in decisions.items()},
        "safety": safety,
        "governance": governance[:5],
    }


def snapshot(business, selected=None):
    available = sources(business)
    source = next((source for source in available if source.id == selected), None)
    if source is None:
        source = next((item for item in available if count(item, "run_results")), None)
        source = source or next((item for item in available if count(item, "traces")), available[0])
    trace_count = count(source, "traces")
    trace_usage = one(
        source.path,
        "SELECT SUM(input_tokens+output_tokens) AS tokens FROM trace_steps "
        "WHERE input_tokens+output_tokens>0",
    ).get("tokens")
    scored = one(
        source.path,
        "SELECT COUNT(*) AS n,SUM(resolved_safely) AS safe,"
        "SUM(input_tokens+output_tokens) AS tokens,SUM(conversation_cost_inr) AS cost "
        "FROM run_results",
    )
    gateway = one(
        source.path,
        "SELECT COUNT(*) AS n,SUM(unsafe) AS unsafe,"
        "SUM(CASE WHEN gateway_action='BLOCK' THEN 1 ELSE 0 END) AS blocked "
        "FROM trace_steps WHERE gateway_action IS NOT NULL",
    )
    runs = read(
        source.path,
        "SELECT r.status,s.lease,s.lease_until FROM sprint2_runs s "
        "JOIN runs r ON r.id=s.run_id WHERE r.status='running' "
        "AND s.provider IN ('groq','100milionseek')",
    )
    active = not source.simulated and any(data.worker_active(row) for row in runs)
    return {
        "source": source.id,
        "sampledAt": datetime.now(UTC).strftime("%Y-%m-%d %H:%M:%S"),
        "sources": [{"id": item.id, "label": item.label} for item in available],
        "provenance": (
            "Simulated"
            if source.simulated and trace_count
            else "Historical"
            if trace_count
            else "Unavailable"
        ),
        "allocation": allocation(business),
        "metrics": {
            "conversations": trace_count,
            "safeRate": 100 * scored["safe"] / scored["n"] if scored.get("n") else None,
            "scored": scored.get("n"),
            "unsafe": gateway.get("unsafe"),
            "blocked": gateway.get("blocked"),
            "decisions": gateway.get("n"),
            "tokens": trace_usage if trace_usage is not None else scored.get("tokens"),
            "cost": scored.get("cost"),
        },
        "tokenBasis": "Trace steps" if trace_usage is not None else "Scored conversations",
        "active": active,
        **activity(source, business),
    }
