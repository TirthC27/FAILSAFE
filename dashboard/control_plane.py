"""Read-only Phase 4 projections and guarded canary commands."""

from __future__ import annotations

import sqlite3
import json
import os
import sys
from math import sqrt
from dataclasses import replace
from datetime import UTC, datetime
from uuid import uuid4

import streamlit as st

from agentcircuit.flags import ALL_FLAGS
from agentcircuit.config import Settings, project_value
from agentcircuit.sim.canary import WEIGHTS, require_rollout
from dashboard import data, overview, public_demo, views, workspace


PURPOSES = {
    "support_agent_version": "Routes customers between V1 and V2 support agents.",
    "agent_prompt_version": "Selects the instruction set used by the agent.",
    "agent_model": "Selects the inference model for agent responses.",
    "autonomous_refunds": "Allows eligible refunds without a human decision.",
    "agent_kill_switch": "Stops commerce mutations in Development.",
    "max_refund_limit": "Caps the amount an autonomous refund can issue.",
    "agent_cost_budget_inr": "Caps the agent's per-conversation cost in INR.",
    "suspended_capabilities": "Disables named tools while other capabilities remain available.",
}

PAGES = {"flags", "supervisor"}


def _wilson(successes, count):
    if not count:
        return None
    z = 1.96
    p = successes / count
    center = (p + z * z / (2 * count)) / (1 + z * z / count)
    radius = z * sqrt(p * (1 - p) / count + z * z / (4 * count * count)) / (1 + z * z / count)
    return [round(max(0, center - radius), 4), round(min(1, center + radius), 4)]


def _rows(path, query, params=()):
    try:
        return data.rows(path, query, params)
    except (sqlite3.Error, OSError):
        return []


def _latest_flags(business):
    sources = [("canary", business.database), ("offline", business.offline_database)]
    if business == views.Business.ECOMMERCE:
        sources.append(("recorded experiment", views.EVIDENCE))
    for source, path in sources:
        rows = _rows(path, "SELECT id,flags_json,created_at FROM traces ORDER BY rowid DESC LIMIT 100")
        for row in rows:
            values = data.decoded(row["flags_json"])
            if isinstance(values, dict):
                return values, {"source": source, "trace": row["id"], "date": row["created_at"]}
    return {}, None


def control_snapshot(business):
    values, evidence = _latest_flags(business)
    live = st.session_state.get(f"phase4_sdk_{business.value}")
    if isinstance(live, dict):
        values, evidence = live["values"], live["evidence"]
    aliases = {"support_agent_version": "agent_version", "agent_prompt_version": "prompt_version",
               "agent_kill_switch": "kill_switch"}
    allocation = overview.allocation(business)
    runs = []
    for row in data.metadata(business.database)[:12]:
        runs.append({
            "id": row["run_id"], "status": row["status"], "active": data.worker_active(row),
            "done": row["done"], "planned": row["planned"], "provider": row["provider"],
            "verifiedRollout": (data.decoded(row["metadata_json"]) or {}).get("verified_rollout"),
        })
    quota = None if public_demo.enabled() else workspace.public_quota(views.canary_quota_status())
    return {
        "kind": "flags", "publicDemo": public_demo.enabled(),
        "ack": st.session_state.get("phase4_ack"),
        "notice": st.session_state.get("phase4_notice"), "allocation": allocation,
        "flags": [{"name": name, "purpose": PURPOSES[name], "value": values.get(name, values.get(aliases.get(name))), "evidence": evidence}
                  for name in ALL_FLAGS],
        "runs": runs, "quota": quota, "providerReady": workspace.provider_ready(),
        "weights": list(WEIGHTS), "flag": business.flag,
        "sdkConfigured": bool(project_value("FLAGSMITH_ENVIRONMENT_KEY")),
    }


def supervisor_snapshot(business):
    sources = [("canary", business.database)]
    if business == views.Business.ECOMMERCE:
        sources.append(("recorded experiment", views.EVIDENCE))
    analyses = []
    eligible = []
    for source, path in sources:
        for run in data.metadata(path):
            if (run["mode"] in {"canary", "rehearsal", "experiment"}
                    and run["provider"] in {"groq", "100milionseek"}
                    and run["status"] == "completed"):
                eligible.append({"id": run["run_id"], "source": source})
        for row in _rows(path, "SELECT * FROM supervisor_analyses ORDER BY rowid DESC LIMIT 15"):
            outcome = data.decoded(row["analysis_json"])
            if not isinstance(outcome, dict):
                continue
            metrics = data.summary(path, row["run_id"])
            for metric in metrics:
                metric["safeInterval"] = _wilson(metric["safe"], metric["conversations"])
                metric["unsafeInterval"] = _wilson(metric["unsafe_conversations"], metric["conversations"])
            analyses.append({"id": row["id"], "run": row["run_id"], "origin": row["origin"],
                             "status": row["status"], "source": source, "analysis": outcome,
                             "metrics": metrics})
    requests = []
    for scope, path in (("rollout", views.GOVERNANCE_DB), ("safety", business.database)):
        for row in _rows(path, "SELECT id,flag,action_type,status,current_state_json,"
                               "proposed_state_json,evidence_json,grounding_valid,created_at "
                               "FROM change_requests ORDER BY rowid DESC LIMIT 30"):
            requests.append({
                "id": row["id"], "scope": scope, "flag": row["flag"],
                "action": row["action_type"], "status": row["status"],
                "current": data.decoded(row["current_state_json"]),
                "proposed": data.decoded(row["proposed_state_json"]),
                "evidence": data.decoded(row["evidence_json"]),
                "grounded": bool(row["grounding_valid"]), "date": row["created_at"],
            })
    return {"kind": "supervisor", "ack": st.session_state.get("phase4_ack"),
            "notice": st.session_state.get("phase4_notice"), "analyses": analyses,
            "requests": requests, "allocation": overview.allocation(business),
            "eligibleRuns": eligible, "providerReady": workspace.provider_ready()}


def snapshot(page, business):
    return control_snapshot(business) if page == "flags" else supervisor_snapshot(business)


def perform(page, business, event):
    if not public_demo.permits(page, event):
        return
    request = event.get("request")
    if not isinstance(request, str) or len(request) != 32 or any(ch not in "0123456789abcdef" for ch in request):
        return
    seen = st.session_state.setdefault("phase4_seen", set())
    if request in seen:
        return
    seen.add(request)
    operation = event.get("operation")
    notice = None
    if operation == "refresh":
        notice = "Read the latest local evidence."
    elif page == "flags" and operation == "read_remote":
        key = project_value("FLAGSMITH_ENVIRONMENT_KEY")
        try:
            if not key:
                raise ValueError("SDK key unavailable")
            settings = replace(Settings.from_env(read_only=True), flagsmith_environment_key=key)
            if settings.flagsmith_api_url.rstrip("/") != "https://edge.api.flagsmith.com/api/v1":
                raise ValueError("Unexpected SDK origin")
            allocation = overview.allocation(business)["applied"]
            if allocation:
                views.verify_sdk_allocation(settings, business, allocation["weight"])
            with views.FlagsmithService(settings, enable_events=False) as service:
                current = service._client.get_environment_flags()
                values = {
                    name: (current.is_feature_enabled(name)
                           if name in {"autonomous_refunds", "agent_kill_switch"}
                           else current.get_feature_value(name))
                    for name in ALL_FLAGS
                }
            st.session_state[f"phase4_sdk_{business.value}"] = {
                "values": values,
                "evidence": {"source": "verified SDK read", "trace": "Environment flags",
                             "date": datetime.now(UTC).isoformat()},
            }
            notice = "Read current Development values through the Python Flagsmith SDK."
        except Exception as exc:
            notice = f"SDK read could not verify Development ({type(exc).__name__})."
    elif page == "flags" and operation == "stage_rollout":
        weight = event.get("weight")
        if type(weight) is int and weight in WEIGHTS:
            st.session_state[f"desired_rollout_{business.value}"] = weight
            notice = "Draft transferred to the Python approval form. No remote flag changed."
        else:
            notice = "Choose a supported rollout allocation."
    elif page == "flags" and operation == "start_canary":
        weight, count, resume = event.get("weight"), event.get("count"), event.get("resume")
        if weight not in WEIGHTS or type(weight) is not int or type(count) is not int or not 1 <= count <= 240 or event.get("confirmed") is not True:
            notice = "A valid allocation, customer count, and allowance confirmation are required."
        else:
            try:
                if not workspace.provider_ready():
                    raise ValueError("Live provider unavailable")
                approved = require_rollout(views.GOVERNANCE_DB, business, weight)
                if resume:
                    saved = next((r for r in data.metadata(business.database) if r["run_id"] == resume and r["status"] == "running"), None)
                    if saved is None or data.worker_active(saved) or (data.decoded(saved["metadata_json"]) or {}).get("verified_rollout") != approved:
                        raise ValueError("Checkpoint is unavailable or its approval changed")
                    count = saved["planned"]
                run_id = resume or f"canary_{business.value}_{uuid4().hex[:8]}"
                data.launch_canary(business, count, weight, run_id, bool(resume))
                notice = f"Canary job started · {run_id}"
            except Exception as exc:
                notice = f"Could not start canary ({type(exc).__name__})."
    elif page == "flags" and operation == "pause_canary":
        run_id = event.get("run")
        active = next((r for r in data.metadata(business.database) if r["run_id"] == run_id and data.worker_active(r)), None)
        notice = "Pause requested after the current conversation." if active and data.request_pause(business.database, run_id) else "No active canary worker was found."
    elif page == "supervisor" and operation == "analyze":
        source = event.get("source")
        run_id = event.get("run")
        assisted = event.get("assisted") is True
        path = business.database if source == "canary" else views.EVIDENCE if source == "recorded experiment" and business == views.Business.ECOMMERCE else None
        eligible = path is not None and any(
            row["run_id"] == run_id and row["mode"] in {"canary", "rehearsal", "experiment"}
            and row["provider"] in {"groq", "100milionseek"} and row["status"] == "completed"
            for row in data.metadata(path)
        )
        if not eligible or assisted and not workspace.provider_ready():
            notice = "A completed provider run and configured analysis method are required."
        else:
            environment = {key: value for key, value in os.environ.items()
                           if key.upper() not in views.WRITE_KEYS
                           and not key.upper().startswith("FLAGSMITH_API_KEY_")}
            try:
                result = views.subprocess.run(
                    [sys.executable, "-m", "scripts.run_supervisor", "--database", str(path),
                     "--run-id", run_id] + (["--live"] if assisted else []),
                    env=environment, capture_output=True, text=True,
                    timeout=120 if assisted else 30, check=True,
                )
                report = json.loads(result.stdout)
                notice = f"Saved analysis {report['analysis_id']}"
            except Exception as exc:
                notice = f"Analysis could not finish ({type(exc).__name__})."
    else:
        notice = "Unsupported operation."
    st.session_state["phase4_ack"] = request
    st.session_state["phase4_notice"] = notice
