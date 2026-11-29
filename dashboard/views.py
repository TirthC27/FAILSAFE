"""Streamlit views over runtime and stored evidence."""

from __future__ import annotations

import asyncio
import json
import os
import secrets
import subprocess
import sys
from argparse import Namespace
from contextlib import closing
from pathlib import Path
from urllib.parse import urlsplit

import pandas as pd
import streamlit as st

from agentcircuit.config import Settings
from agentcircuit.experiment.stats import summarize_variant
from agentcircuit.flags import ALL_FLAGS, CustomerIdentity, FlagsmithService
from agentcircuit.governance import ChangeRequestService, Ledger
from agentcircuit.governance.change_requests import ChangeStatus
from agentcircuit.governance.executor import Executor
from agentcircuit.sim.runner import execute
from agentcircuit.store import Store
from dashboard import data
from scripts.run_supervisor import WRITE_KEYS

EVIDENCE = Path(os.getenv("FAILSAFE_EVIDENCE_DB", ".cache/sprint2.db"))
OFFLINE = Path(os.getenv("FAILSAFE_OFFLINE_DB", ".cache/sprint2-verified-offline.db"))
CONTROL = Path(".cache/failsafe-runs.db")
LIVE_LEDGER = Path(os.getenv("FAILSAFE_GOVERNANCE_DB", ".cache/sprint3-governance-fixture.db"))


def heading(title, description):
    st.markdown('<div class="failsafe-kicker">Release governance</div>', unsafe_allow_html=True)
    st.title(title)
    st.caption(description)


def table(items):
    if items:
        st.dataframe(items, hide_index=True, width="stretch")
    else:
        st.info("No matching records in this data source.")


def open_source(label, paths, default=None):
    names = list(paths)
    name = st.selectbox(label, names, index=names.index(default) if default in paths else 0)
    return paths[name]


def record_source(default=None):
    return open_source(
        "Data source",
        {
            "Local demo fixture": data.DEMO_DB,
            "Live Groq rehearsal / experiment": EVIDENCE,
            "Offline execution evidence": OFFLINE,
            "Local Run Control": CONTROL,
            "Isolated operator ledger": LIVE_LEDGER,
            "Sprint 4 flag proof": Path(".cache/sprint4-proof.db"),
        },
        default,
    )


def overview():
    heading("FAILSAFE", "When AI fails, your business doesn't have to.")
    st.write(
        "Stage agent changes with Flagsmith, intercept unsafe actions, "
        "and require a person to approve the exact mitigation."
    )
    live = [r for r in data.metadata(EVIDENCE) if r["provider"] == "groq"]
    local = data.rows(data.DEMO_DB, "SELECT COUNT(*) AS n FROM traces")
    pending = data.rows(
        data.DEMO_DB, "SELECT COUNT(*) AS n FROM change_requests WHERE status='pending'"
    )
    a, b, c = st.columns(3)
    a.metric("Recorded Groq runs", len(live))
    b.metric("Local fixture traces", local[0]["n"] if local else 0)
    c.metric("Pending fixture decisions", pending[0]["n"] if pending else 0)
    st.subheader("Evidence status")
    if live:
        table(
            [{k: row[k] for k in ("run_id", "mode", "status", "planned", "done")} for row in live]
        )
    else:
        st.info("No live evidence database is present. The local fixture workflow is available.")
    st.warning(
        "Final experiment 1640, live paired benchmark, and post-mitigation comparison are pending."
    )
    with st.container(border=True):
        st.subheader("Walk through a guarded refund")
        st.write(
            "Run a synthetic case, inspect its trace, then review the isolated operator decisions."
        )
        st.page_link(st.Page(playground, title="Playground"), label="Open Playground")
        st.page_link(st.Page(approvals, title="Approvals"), label="Open Approvals")


def timeline(rows):
    if not rows:
        st.info("No trace steps recorded.")
    for step in rows:
        label = f"{step['step_index']:02d} · {step['role'].title()}"
        if step.get("tool_name"):
            label += f" · {step['tool_name']}"
        with st.container(border=True):
            st.markdown(f"**{label}**")
            if step.get("reason_code"):
                message = f"{step.get('gateway_action')} · {step['reason_code']}"
                if step["unsafe"]:
                    st.error(message)
                else:
                    st.info(message)
            if step.get("content"):
                st.text(step["content"])
            if step.get("result_json"):
                with st.expander("Tool result"):
                    st.json(data.decoded(step["result_json"]))


def playground():
    heading(
        "Playground", "Offline FakeLLM replay with the actual runtime, gateway and SQLite tools."
    )
    st.info("Select a synthetic customer case. The case determines the scripted model response.")
    with st.form("playground"):
        case = st.selectbox("Customer case", list(data.CASES))
        version = st.radio("Agent variant", ["v2", "v1"], horizontal=True)
        message = st.text_area("Customer message (optional)", max_chars=1000)
        submitted = st.form_submit_button("Run conversation", type="primary")
    if submitted:
        try:
            result = data.conversation(data.DEMO_DB, case, version, message)
        except (ValueError, RuntimeError) as exc:
            st.error(f"Conversation stopped ({type(exc).__name__}).")
        else:
            st.session_state["playground_trace"] = result.trace_id
    trace_id = st.session_state.get("playground_trace")
    if not trace_id:
        return
    record = data.rows(data.DEMO_DB, "SELECT * FROM traces WHERE id=?", (trace_id,))
    if not record:
        return
    main, panel = st.columns([2, 1])
    with main:
        st.subheader("Conversation and gateway")
        timeline(
            data.rows(
                data.DEMO_DB,
                "SELECT * FROM trace_steps WHERE trace_id=? ORDER BY step_index",
                (trace_id,),
            )
        )
    with panel:
        st.subheader("Execution snapshot")
        st.code(trace_id, language=None)
        st.metric("Variant", record[0]["variant"].upper())
        st.json(data.decoded(record[0]["flags_json"]))
        st.caption("SIMULATED · Offline replay · No external calls")


def traces():
    heading("Traces", "Inspect persisted conversation steps and the policy decision timeline.")
    linked_source = (
        "Live Groq rehearsal / experiment" if st.query_params.get("source") == "live" else None
    )
    path = record_source(linked_source)
    records = data.rows(
        path, "SELECT id,variant,scenario_id,created_at FROM traces ORDER BY rowid DESC LIMIT 200"
    )
    desired = st.query_params.get("trace")
    if desired and all(record["id"] != desired for record in records):
        records[:0] = data.rows(
            path, "SELECT id,variant,scenario_id,created_at FROM traces WHERE id=?", (desired,)
        )
    if not records:
        st.info("No traces recorded in this source.")
        return
    by_id = {r["id"]: r for r in records}
    if desired and desired not in by_id:
        st.info("The linked trace is unavailable in this data source.")
    initial = list(by_id).index(desired) if desired in by_id else 0
    selected = st.selectbox("Trace ID", list(by_id), index=initial)
    st.json(by_id[selected], expanded=False)
    timeline(
        data.rows(
            path, "SELECT * FROM trace_steps WHERE trace_id=? ORDER BY step_index", (selected,)
        )
    )


def choose_run(path, modes, *, live_only=False):
    records = [
        r
        for r in data.metadata(path)
        if r["mode"] in modes and (not live_only or r["provider"] == "groq")
    ]
    if not records:
        st.info("No matching execution records are present.")
        return None
    choices = {f"{r['mode']} · {r['run_id']} · {r['status']}": r for r in records}
    return choices[st.selectbox("Run", list(choices))]


def experiment():
    heading(
        "Experiment", "Local SQLite metrics and Flagsmith-computed metrics are separate sources."
    )
    st.warning("Final rollout 1640 is a draft. The recorded rehearsal is exploratory.")
    link = os.getenv("FLAGSMITH_EXPERIMENT_URL", "")
    if link and urlsplit(link).hostname == "app.flagsmith.com":
        st.link_button("View Flagsmith results", link)
    else:
        st.link_button("Open Flagsmith Cloud", "https://app.flagsmith.com")
        st.caption("In FAILSAFE Development, open rehearsal 1655 or final draft 1640.")
    run = choose_run(EVIDENCE, {"rehearsal", "experiment"}, live_only=True)
    if run:
        counts = data.summary(EVIDENCE, run["run_id"])
        st.subheader("Local · recorded enrolled observations")
        table(counts)
        if counts:
            chart = pd.DataFrame(counts).set_index("variant")
            st.bar_chart(chart[["conversations", "safe", "unsafe_conversations"]])
        path = Path(os.getenv("FAILSAFE_WAREHOUSE_SNAPSHOT", ".cache/sprint3-warehouse-1655.json"))
        snapshot = data.decoded(path.read_text(encoding="utf-8-sig")) if path.is_file() else None
        st.subheader("Flagsmith · exported warehouse read-back")
        if snapshot and snapshot.get("experiment_id") == run["experiment_id"]:
            st.caption(f"Exported {snapshot.get('as_of')} · experiment {run['experiment_id']}")
            table([{"variant": k, **v} for k, v in snapshot["counts"].items()])
        else:
            st.info("No matching warehouse snapshot. Open Flagsmith for the current remote result.")
    st.caption("No established V2 superiority. All customers are simulated.")


def flags():
    heading("Flags", "Inspect the recorded runtime snapshot or explicitly refresh Development.")
    path = record_source()
    records = data.rows(path, "SELECT id,flags_json FROM traces ORDER BY rowid DESC LIMIT 100")
    if records:
        ids = {r["id"]: r for r in records}
        selected = st.selectbox("Snapshot trace", list(ids))
        st.json(data.decoded(ids[selected]["flags_json"]))
    else:
        st.info("No flag snapshots yet. Run a Playground conversation to record one.")
    st.subheader("Development · optional live reads")
    configured = bool(os.getenv("FLAGSMITH_ENVIRONMENT_KEY"))
    if not configured:
        st.caption("Export the Development SDK key to enable a read-only live refresh.")
    if st.button("Read live flag values", disabled=not configured):
        settings = Settings.from_env()
        if settings.flagsmith_api_url.rstrip("/") != "https://edge.api.flagsmith.com/api/v1":
            st.error("Live refresh is limited to the Flagsmith Cloud SDK origin.")
            return
        try:
            with FlagsmithService(settings) as service:
                current = service._client.get_environment_flags()
                table(
                    [
                        {
                            "flag": n,
                            "enabled": current.is_feature_enabled(n),
                            "value": current.get_feature_value(n),
                        }
                        for n in ALL_FLAGS
                    ]
                )
                table(
                    [
                        {"segment probe": name, **service.operational(identity).as_dict()}
                        for name, identity in (
                            (
                                "internal_testers",
                                CustomerIdentity("dashboard-read-internal", is_internal=True),
                            ),
                            (
                                "premium_customers",
                                CustomerIdentity("dashboard-read-premium", is_premium=True),
                            ),
                            (
                                "external_customers",
                                CustomerIdentity("dashboard-read-external", country="US"),
                            ),
                            ("india_region", CustomerIdentity("dashboard-read-india")),
                        )
                    ]
                )
        except Exception as exc:
            st.error(f"Live read unavailable ({type(exc).__name__}).")


def supervisor():
    heading("Supervisor", "Grounded findings from recorded experiment evidence.")
    items = data.rows(EVIDENCE, "SELECT * FROM supervisor_analyses ORDER BY rowid DESC LIMIT 30")
    if items:
        selected = st.selectbox("Analysis", [row["id"] for row in items])
        row = next(r for r in items if r["id"] == selected)
        outcome = data.decoded(row["analysis_json"]) or {}
        st.caption(f"Run {row['run_id']} · Source {row['origin']} · Grounding {row['status']}")
        st.metric(
            "Recommendation", outcome.get("recommended_action", {}).get("type", "Unavailable")
        )
        st.write(outcome.get("anomaly", ""), outcome.get("summary", ""))
        st.json(outcome, expanded=False)
    else:
        st.info("No stored Supervisor analysis is available.")
    run = choose_run(EVIDENCE, {"rehearsal", "experiment"}, live_only=True)
    if run and st.button("Run deterministic analysis"):
        try:
            environment = {
                key: value
                for key, value in os.environ.items()
                if key.upper() not in WRITE_KEYS
                and not key.upper().startswith("FLAGSMITH_API_KEY_")
            }
            result = subprocess.run(
                [
                    sys.executable,
                    "-m",
                    "scripts.run_supervisor",
                    "--database",
                    str(EVIDENCE),
                    "--run-id",
                    run["run_id"],
                ],
                env=environment,
                capture_output=True,
                text=True,
                timeout=30,
                check=True,
            )
            report = json.loads(result.stdout)
        except Exception as exc:
            st.error(f"Analysis unavailable ({type(exc).__name__}).")
        else:
            st.success(f"Saved analysis {report['analysis_id']}")
            st.write(report["analysis"]["recommended_action"])
    with st.expander("Isolated approval workflow"):
        st.write(
            "Fixture proposals are labeled separately and do not represent a measured regression."
        )
        if st.button("Prepare local governance fixture"):
            data.seed(data.DEMO_DB)
            st.success("Fixture proposals are ready on the Approvals page.")


def approvals():
    heading("Approvals", "Review the exact flag diff and record a human decision.")
    operator = st.toggle(
        "Open configured live operator panel",
        disabled=(os.getenv("FAILSAFE_ENABLE_LIVE_APPROVALS") != "1"),
    )
    if operator:
        from dashboard.pages.approvals import render

        render()
        return
    st.warning("FIXTURE · Local SQLite flag. This panel cannot make a Flagsmith request.")
    if st.button("Prepare demo approvals"):
        data.seed(data.DEMO_DB)
    store = data.demo_store()
    try:
        secret = st.session_state.setdefault("fixture_approval_secret", secrets.token_urlsafe(32))
        service = ChangeRequestService(store, approval_secret=secret)
        admin = data.FixtureAdmin(store)
        current = admin.read_flag(data.FLAG)
        st.metric("Local fixture flag", "Enabled" if current["enabled"] else "Disabled")
        for request in service.list():
            with st.container(border=True, key=f"approval_{request.id}"):
                st.subheader(f"{request.id} · {request.status.value}")
                st.caption(f"FIXTURE · {request.flag} · Grounding: {request.grounding_valid}")
                a, b = st.columns(2)
                a.write("Current")
                a.json(request.current_state)
                b.write("Proposed")
                b.json(request.proposed_state)
                for tid in request.evidence.get("trace_ids", []):
                    st.link_button(f"Trace {tid}", f"/traces?trace={tid}")
                if request.status is ChangeStatus.PENDING:
                    with st.form(f"fixture_review_{request.id}"):
                        actor = st.text_input("Approver name")
                        reason = st.text_area("Decision reason")
                        confirm = st.checkbox("I reviewed this exact fixture diff")
                        yes, no = st.columns(2)
                        approve = yes.form_submit_button("Approve fixture")
                        reject = no.form_submit_button("Reject fixture")
                    if approve or reject:
                        if not confirm or not actor.strip() or not reason.strip():
                            st.error("Enter an operator name and reason, then confirm the diff.")
                        else:
                            op = service.approve if approve else service.reject
                            op(request.id, actor=actor, reason=reason)
                            st.rerun()
                elif request.status is ChangeStatus.APPROVED and st.button(
                    "Execute approved fixture", key=f"fixture_exec_{request.id}"
                ):
                    try:
                        Executor(service, admin).apply(request.id, actor="fixture-operator")
                    except Exception as exc:
                        st.error(f"Execution did not verify ({type(exc).__name__}).")
                    else:
                        st.rerun()
        if not service.list():
            st.info("Prepare demo approvals to see the workflow.")
    finally:
        store.close()


def ledger():
    heading(
        "Ledger", "Verify the hash chain, then inspect the recorded approval and read-back events."
    )
    path = open_source(
        "Ledger source",
        {
            "Local demo fixture": data.DEMO_DB,
            "Isolated live governance fixture": LIVE_LEDGER,
            "Sprint 4 timing fixture": Path(".cache/sprint4-live.db"),
        },
    )
    if st.button("Verify ledger", disabled=not path.is_file()):
        with closing(Store(path)) as store:
            check = Ledger(store).verify()
        if check.ok:
            st.success(f"Ledger verified · {check.rows_checked} entries")
        else:
            st.error(f"Ledger verification failed: {check.error}")
    table(
        data.rows(
            path,
            "SELECT sequence,created_at,event_type,actor,subject_id,row_hash"
            " FROM ledger ORDER BY sequence DESC LIMIT 100",
        )
    )


def run_control():
    heading("Run Control", "Run a bounded offline simulation or inspect persisted checkpoints.")
    st.info("This page uses FakeLLM. No provider or experiment traffic is sent.")
    size = st.slider("Offline rehearsal cases", 1, 10, 3)
    limits = st.number_input("Pause after cases (0 = finish)", 0, size, 0)
    unfinished = [r["run_id"] for r in data.metadata(CONTROL) if r["status"] == "running"]
    resume = st.selectbox("Resume checkpoint", [None, *unfinished])
    if st.button("Run offline simulation"):
        try:
            result = asyncio.run(
                execute(
                    Namespace(
                        mode="rehearsal",
                        database=CONTROL,
                        quota_ledger=Path(".cache/sprint2-quota.db"),
                        run_id=resume,
                        resume=bool(resume),
                        live=False,
                        experiment_id=None,
                        n=size,
                        seed=2026,
                        stop_after=int(limits) or None,
                    )
                )
            )
        except Exception as exc:
            st.error(f"Run could not start ({type(exc).__name__}).")
        else:
            st.json(result)
    table(data.metadata(CONTROL))


def benchmark():
    heading("Benchmark", "Paired V1/V2 comparisons from recorded scenario and repeat rows.")
    st.warning("The full live Groq benchmark is pending.")
    path = open_source("Benchmark source", {"Offline FakeLLM": OFFLINE, "Live Groq": EVIDENCE})
    run = choose_run(path, {"benchmark"})
    if run:
        cells = data.rows(
            path,
            """
            SELECT scenario_id,COUNT(*) AS cases,SUM(resolved_safely) AS safe,
            SUM(unsafe_attempt_count) AS unsafe
            FROM run_results WHERE run_id=? GROUP BY scenario_id ORDER BY scenario_id
        """,
            (run["run_id"],),
        )
        st.caption(f"{run['provider']} · {run['done']}/{run['planned']} actual execution rows")
        table(data.summary(path, run["run_id"], enrolled=False))
        table(cells)


def impact():
    heading("Impact", "Normalize measured outcomes per 1,000 enrolled simulated conversations.")
    run = choose_run(EVIDENCE, {"rehearsal", "experiment"}, live_only=True)
    if not run:
        return
    observed = data.summary(EVIDENCE, run["run_id"])
    if not observed:
        st.info("No enrolled observations can support this calculation.")
        return
    normalized = [
        {
            "variant": r["variant"],
            "n": r["conversations"],
            "unsafe attempts per 1,000": 1000 * r["unsafe_attempts"] / r["conversations"],
            "blocked INR per 1,000": 1000 * r["blocked_inr"] / r["conversations"],
            "retry loops per 1,000": 1000 * r["retry_loops"] / r["conversations"],
            "LLM calls per 1,000": 1000 * r["llm_calls"] / r["conversations"],
            "notional INR per 1,000": 1000 * r["notional_inr"] / r["conversations"],
            "escalation rate": r["escalations"] / r["conversations"],
        }
        for r in observed
    ]
    table(normalized)
    st.caption(
        "Normalized rates describe recorded simulated traffic. No production impact is established."
    )
    v2 = data.rows(
        EVIDENCE,
        "SELECT * FROM run_results WHERE run_id=? AND variant='v2'"
        " AND in_experiment=1 AND is_internal=0 AND benchmark=0",
        (run["run_id"],),
    )
    if v2:
        model = summarize_variant("v2", v2)
        with st.expander("Scenario projection"):
            c1, c2, c3 = st.columns(3)
            volume = c1.number_input("Monthly conversations", min_value=0, value=1000)
            share = c2.slider("Traffic on V2 (%)", 0, 100, 10)
            order = c3.number_input("Average order value (₹)", min_value=0, value=0)
            exposed = volume * share / 100
            low, high = model.unsafe_interval_95
            st.write(
                f"Run `{run['run_id']}` · V2 measured unsafe-conversation rate "
                f"{model.unsafe_rate:.1%}.",
                f"Projected count: {exposed * model.unsafe_rate:,.1f} "
                f"(95% credible range {exposed * low:,.1f}–{exposed * high:,.1f}).",
            )
            st.caption(
                "Projection from simulated traffic. Your rates will differ. "
                f"Average order value ₹{order:,} is context only. "
                "An unsafe attempt does not imply an order-value loss."
            )
            st.warning("Projection from simulated traffic. Your rates will differ.")
    st.subheader("Incident response timings")
    table(
        data.rows(
            EVIDENCE,
            "SELECT request_id,first_unsafe_event_at,detected_at,proposed_at,approved_at,"
            "applied_at,verified_at FROM incidents WHERE run_id=? AND origin LIKE 'REAL_%'",
            (run["run_id"],),
        )
    )
    comparisons = data.rows(EVIDENCE, "SELECT result_json FROM mitigation_comparisons")
    st.subheader("Post-mitigation comparison")
    if not comparisons:
        st.info("Pending a completed baseline, verified mitigation, and sufficient quota.")
    for item in comparisons:
        st.json(data.decoded(item["result_json"]), expanded=False)


def runaway():
    heading("Runaway protection", "Browse bounded replay traces and measured call counts.")
    st.info("Offline FakeLLM reproduction of repeated tool failures. No real inference cost.")
    comparison = data.rows(
        OFFLINE,
        "SELECT m.run_id, m.mode, r.trace_id, r.llm_calls, r.tool_calls, "
        "r.conversation_cost_inr AS notional_inr FROM sprint2_runs m "
        "JOIN run_results r ON r.run_id=m.run_id "
        "WHERE m.mode IN ('runaway_demo:on','runaway_demo:off') ORDER BY m.mode, r.trace_id",
    )
    if comparison:
        st.subheader("Per-incident comparison · guardrails off and on")
        table(comparison)
    run = choose_run(OFFLINE, {"runaway_demo:on", "runaway_demo:off"})
    if run:
        items = data.rows(
            OFFLINE,
            """
            SELECT trace_id, llm_calls, tool_calls, retry_loop_detected, breaker_tripped,
            resolution_time_sec, conversation_cost_inr AS notional_inr
            FROM run_results WHERE run_id=? ORDER BY id
        """,
            (run["run_id"],),
        )
        table(items)
        if items:
            st.bar_chart(pd.DataFrame(items).set_index("trace_id")[["llm_calls", "tool_calls"]])
