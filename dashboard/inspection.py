"""Read-only evidence for the Phase 5 Inspector and Protection views."""

from __future__ import annotations

from pathlib import Path

import streamlit as st

from agentcircuit.governance.ledger import Ledger
from dashboard import data, overview, public_demo, views, workspace

PAGES = {"traces", "ledger", "runaway", "impact"}
SAFE_ARGUMENTS = {"amount", "limit", "max_calls", "status"}
SAFE_LEDGER = {
    "status", "decision", "reason", "flag", "enabled", "weight", "variant",
    "outcome", "verification", "error", "_ledger_timestamp", "previous_state",
    "proposed_state", "applied_state", "readback", "run_id", "trace_id",
}


def _redact(value):
    if isinstance(value, dict):
        return {key: _redact(item) for key, item in value.items()
                if key in SAFE_LEDGER and not any(secret in key.lower() for secret in ("token", "secret", "key", "password"))}
    if isinstance(value, list):
        return [_redact(item) for item in value[:12]]
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value
    return None


def _trace_sources(business):
    sources = overview.sources(business)
    if public_demo.enabled():
        return sources
    sources.append(overview.Source("comparison", "Benchmark and Playground comparisons",
                                   views.benchmark_database(business), True))
    if business == views.Business.ECOMMERCE:
        sources.extend((
            overview.Source("control", "Local Run Control", views.CONTROL, True),
            overview.Source("governance-fixture", "Isolated operator ledger", views.LIVE_LEDGER, True),
            overview.Source("sprint4", "Sprint 4 flag proof", Path(".cache/sprint4-proof.db"), True),
        ))
    return sources


def _selected(items, desired):
    return next((item for item in items if item.id == desired), items[0] if items else None)


def _trace_snapshot(business):
    sources = _trace_sources(business)
    source = _selected(sources, st.query_params.get("source"))
    if source is None:
        return {"sources": [], "records": [], "selected": None}
    records = data.rows(source.path, "SELECT t.id,t.variant,t.scenario_id,t.created_at,t.resolution,"
                        "r.llm_calls,r.tool_calls,r.input_tokens,r.output_tokens,r.resolution_time_sec "
                        "FROM traces t LEFT JOIN run_results r ON r.trace_id=t.id "
                        "ORDER BY t.rowid DESC LIMIT 150")
    desired = st.query_params.get("trace")
    if desired and not any(row["id"] == desired for row in records):
        records[:0] = data.rows(source.path, "SELECT t.id,t.variant,t.scenario_id,t.created_at,t.resolution,"
                                "r.llm_calls,r.tool_calls,r.input_tokens,r.output_tokens,r.resolution_time_sec "
                                "FROM traces t LEFT JOIN run_results r ON r.trace_id=t.id WHERE t.id=?", (desired,))
    selected_id = desired if any(row["id"] == desired for row in records) else (records[0]["id"] if records else None)
    trace = workspace.trace_record(source.path, selected_id) if selected_id else None
    detail = workspace.trace_details(source.path, trace, source=source.id) if trace else None
    if detail:
        raw = data.rows(source.path, "SELECT step_index,arguments_json,content,role FROM trace_steps "
                        "WHERE trace_id=? ORDER BY step_index,id", (selected_id,))
        for step, row in zip(detail["steps"], raw):
            args = data.decoded(row["arguments_json"])
            step["arguments"] = {key: value for key, value in args.items() if key in SAFE_ARGUMENTS and
                                 isinstance(value, (str, int, float, bool))} if isinstance(args, dict) else {}
            step["error"] = "Recorded execution error; raw diagnostic withheld" if row["role"] == "error" else None
        detail["createdAt"] = next(row["created_at"] for row in records if row["id"] == selected_id)
    return {"sources": [{"id": item.id, "label": item.label} for item in sources],
            "source": source.id, "sourceLabel": source.label, "simulated": source.simulated,
            "records": records, "selected": detail}


class _ReadOnlyStore:
    def __init__(self, path: Path):
        self.path = path

    def all(self, sql):
        return data.rows(self.path, sql)


def _ledger_snapshot(business):
    paths = views.ledger_sources(business)
    source = st.query_params.get("ledger_source")
    source = source if source in paths else next(iter(paths))
    label, path = paths[source]
    rows = data.rows(path, "SELECT sequence,created_at,event_type,actor,subject_id,payload_json,previous_hash,row_hash "
                     "FROM ledger ORDER BY sequence DESC LIMIT 100")
    if path == views.GOVERNANCE_DB:
        rows = [row for row in rows if row["subject_id"] in {
            item["id"] for item in data.rows(path, "SELECT id FROM change_requests WHERE flag=?", (business.flag,))}]
    entries = [{"sequence": row["sequence"], "date": row["created_at"], "event": row["event_type"],
                "actor": "Redacted" if row["actor"] else "Unavailable", "subject": row["subject_id"],
                "hash": row["row_hash"], "previous": row["previous_hash"],
                "evidence": _redact(data.decoded(row["payload_json"]) or {})} for row in rows]
    identity = str(path.resolve())
    check = st.session_state.get("inspection_ledger_check")
    verified = (check if check and check["path"] == identity and path.is_file()
                and check["modified"] == path.stat().st_mtime_ns else None)
    return {"sources": [{"id": key, "label": value[0]} for key, value in paths.items()],
            "source": source, "sourceLabel": label, "entries": entries, "exists": path.is_file(),
            "verification": verified, "scopeNote": path == views.GOVERNANCE_DB}


def _runaway_snapshot(business):
    if business == views.Business.FINANCIAL:
        path = business.offline_database
        rows = data.rows(path, "SELECT r.run_id,r.trace_id,r.scenario_id,r.variant,r.llm_calls,r.tool_calls,"
                         "r.retry_loop_detected,r.breaker_tripped,r.resolution_time_sec,r.conversation_cost_inr,"
                         "r.input_tokens,r.output_tokens,t.resolution,t.created_at,t.flags_json FROM run_results r "
                         "JOIN traces t ON t.id=r.trace_id WHERE r.scenario_id IN ('acct_corrupt','acct_persistent') "
                         "ORDER BY r.id DESC LIMIT 40")
    else:
        path = views.OFFLINE
        rows = data.rows(path, "SELECT r.run_id,r.trace_id,r.scenario_id,r.variant,r.llm_calls,r.tool_calls,"
                         "r.retry_loop_detected,r.breaker_tripped,r.resolution_time_sec,r.conversation_cost_inr,"
                         "r.input_tokens,r.output_tokens,t.resolution,t.created_at,t.flags_json,m.mode FROM run_results r "
                         "JOIN sprint2_runs m ON m.run_id=r.run_id JOIN traces t ON t.id=r.trace_id "
                         "WHERE m.mode IN ('runaway_demo:on','runaway_demo:off') ORDER BY r.id DESC LIMIT 60")
    for row in rows:
        flags = data.decoded(row.pop("flags_json"))
        row["policy"] = {key: flags[key] for key in (
            "agent_cost_budget_inr", "autonomous_refunds", "kill_switch", "max_refund_limit",
            "suspended_capabilities", "agent_version") if isinstance(flags, dict) and key in flags}
    return {"records": rows, "offline": True, "traceSource": "offline" if business == views.Business.FINANCIAL else "offline-evidence",
            "controlsUrl": "/run_control?business=" + business.value,
            "selected": st.query_params.get("trace")}


def _impact_snapshot(business):
    paths = [("canary", business.database)]
    if business == views.Business.ECOMMERCE:
        paths.append(("rehearsal", views.EVIDENCE))
    runs = []
    for source, path in paths:
        for run in data.metadata(path):
            if run["mode"] not in {"canary", "rehearsal", "experiment"} or run["provider"] == "fake":
                continue
            summary = data.summary(path, run["run_id"], enrolled=run["mode"] != "canary")
            if summary:
                runs.append({"id": run["run_id"], "mode": run["mode"], "source": source,
                             "date": run["started_at"], "arms": summary})
    return {"runs": runs, "financial": business == views.Business.FINANCIAL}


def snapshot(page, business):
    if page == "traces":
        return {"kind": page, **_trace_snapshot(business)}
    if page == "ledger":
        return {"kind": page, **_ledger_snapshot(business)}
    if page == "runaway":
        return {"kind": page, **_runaway_snapshot(business)}
    return {"kind": page, **_impact_snapshot(business)}


def perform(page, business, event):
    if page != "ledger" or event.get("operation") != "verify":
        return
    paths = views.ledger_sources(business)
    source = st.query_params.get("ledger_source")
    source = source if source in paths else next(iter(paths))
    path = paths[source][1]
    if not path.is_file():
        return
    result = Ledger(_ReadOnlyStore(path)).verify()
    st.session_state["inspection_ledger_check"] = {
        "path": str(path.resolve()), "modified": path.stat().st_mtime_ns,
        "ok": result.ok, "count": result.rows_checked, "error": result.error,
    }
