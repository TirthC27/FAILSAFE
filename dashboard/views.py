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
from dataclasses import replace
from pathlib import Path
from urllib.parse import urlsplit
from uuid import uuid4

import pandas as pd
import streamlit as st

from agentcircuit.config import Settings, project_value
from agentcircuit.experiment.stats import summarize_variant
from agentcircuit.flags import ALL_FLAGS, CustomerIdentity, FlagsmithService
from agentcircuit.governance import ChangeRequestService, Ledger
from agentcircuit.governance.change_requests import ChangeStatus
from agentcircuit.governance.executor import Executor
from agentcircuit.llm import GROQ_BASE_URL, live_provider
from agentcircuit.sim.benchmark import benchmark_database, benchmark_scenarios
from agentcircuit.sim.canary import (
    BATCH_RESERVE_REQUESTS,
    BATCH_RESERVE_TOKENS,
    DEFAULT_COUNT,
    DEFAULT_WEIGHT,
    GOVERNANCE_DB,
    QUOTA_DB,
    WEIGHTS,
    Business,
    applied_rollout,
    live_settings,
    require_rollout,
    verify_sdk_allocation,
)
from agentcircuit.sim.quota import QuotaLedger, feasible_conversations, planning_tokens
from agentcircuit.sim.runner import execute
from agentcircuit.store import Store
from dashboard import data, public_demo
from scripts.run_supervisor import WRITE_KEYS

EVIDENCE = Path(os.getenv("FAILSAFE_EVIDENCE_DB", ".cache/sprint2.db"))
OFFLINE = Path(os.getenv("FAILSAFE_OFFLINE_DB", ".cache/sprint2-verified-offline.db"))
CONTROL = Path(".cache/failsafe-runs.db")
LIVE_LEDGER = Path(os.getenv("FAILSAFE_GOVERNANCE_DB", ".cache/sprint3-governance-fixture.db"))


def selected_business():
    return Business(st.session_state.get("selected_business", Business.ECOMMERCE))


def heading(title, description):
    st.markdown('<div class="failsafe-kicker">Release governance</div>', unsafe_allow_html=True)
    st.title(title)
    st.caption(description)


def table(items):
    if items:
        st.dataframe(items, hide_index=True, width="stretch")
    else:
        st.info("No matching records in this data source.")


def open_source(label, paths, default=None, *, key=None):
    names = list(paths)
    name = st.selectbox(
        label, names, index=names.index(default) if default in paths else 0, key=key
    )
    return paths[name]


def record_source(default=None, *, key=None):
    business = selected_business()
    if public_demo.enabled():
        from dashboard import overview

        sources = overview.sources(business)
        return open_source(
            "Data source", {item.label: item.path for item in sources}, default, key=key
        )
    paths = {
        "Live canary": business.database,
        "Offline business replay": business.offline_database,
        "Benchmark and Playground comparisons": benchmark_database(business),
    }
    if business == Business.FINANCIAL:
        return open_source("Data source", paths, default, key=key)
    return open_source(
        "Data source",
        {
            "Local demo fixture": data.DEMO_DB,
            "Live Groq rehearsal / experiment": EVIDENCE,
            "Offline execution evidence": OFFLINE,
            "Local Run Control": CONTROL,
            "Isolated operator ledger": LIVE_LEDGER,
            "Sprint 4 flag proof": Path(".cache/sprint4-proof.db"),
            **paths,
        },
        default,
        key=key,
    )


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
                st.text(trace_message(step["content"]))
            if step.get("arguments_json"):
                with st.expander("Tool arguments"):
                    st.json(data.decoded(step["arguments_json"]))
            if step.get("result_json"):
                with st.expander("Tool result"):
                    st.json(data.decoded(step["result_json"]))


def trace_message(content):
    if content == "tool_use_failed":
        return "The provider rejected generated tool arguments. The rejected call did not execute."
    return content


def execute_playground(business, path, live, options, run_id, resume):
    return asyncio.run(
        execute(
            Namespace(
                mode="benchmark",
                purpose="playground",
                business=business,
                live=live,
                database=path,
                quota_ledger=QUOTA_DB,
                experiment_id=None,
                n=None,
                scenario_ids=options["scenario_ids"],
                variant=options["variant"],
                message=options["message"],
                run_id=run_id,
                resume=resume,
                seed=2026,
                stop_after=None,
            )
        )
    )


def playground():
    business = selected_business()
    heading("Playground", f"{business.label} · SIMULATED cases")
    mode = st.radio(
        "Execution provider",
        [live_label(), "Offline FakeLLM replay"],
        horizontal=True,
        index=int(st.query_params.get("play_provider") == "fake"),
    )
    live = mode == live_label()
    arm = st.radio(
        "Agent execution", ["V1 only", "V2 only", "Compare both"], index=1, horizontal=True
    )
    variant = {"V1 only": "v1", "V2 only": "v2", "Compare both": None}[arm]
    paired = live or variant is None
    ready = provider_status(flagsmith=False) if live else True
    if live:
        comparison_estimate(2 if variant is None else 1)
    else:
        st.caption("FakeLLM replays the selected case without calling the live provider.")
    st.caption("Agent selection here is explicit. Playground does not enroll in the canary.")
    cases = data.playground_cases(business)
    state_key = f"playground_trace_{business.value}_{live}"
    path = benchmark_database(business)
    runs = comparison_runs(path, live, "playground")
    linked = st.query_params.get("play_run")
    default = [None, *runs].index(linked) if linked in runs else 0
    saved = (
        st.selectbox(
            "Saved Playground run",
            [None, *runs],
            index=default,
            key=f"playground_saved_{business}_{live}",
            format_func=lambda run: run or "New conversation",
        )
        if paired
        else None
    )
    with st.form(f"playground_{business.value}_{live}"):
        case = st.selectbox("Customer case", list(cases))
        message = st.text_area(
            "Customer message (optional)", max_chars=1000, help="Use {id} for the synthetic record."
        )
        submitted = st.form_submit_button(
            "Run conversation", type="primary", disabled=not ready or saved is not None
        )
    resume_id = saved or st.session_state.get(state_key)
    selected = runs.get(resume_id)
    if saved and saved != linked:
        st.query_params["play_run"] = saved
        st.query_params["play_provider"] = selected_provider() if live else "fake"
    resume = (
        paired
        and selected is not None
        and selected["status"] == "running"
        and st.button("Resume comparison", disabled=not ready)
    )
    if submitted or resume:
        st.session_state.pop(state_key, None)
        if "play_run" in st.query_params:
            del st.query_params["play_run"]
        run_id = resume_id
        try:
            if paired:
                options = (
                    data.decoded(selected["metadata_json"])
                    if resume
                    else {"scenario_ids": [cases[case]], "variant": variant, "message": message}
                )
                run_id = resume_id if resume else f"play_{uuid4().hex[:12]}"
                report = execute_playground(business, path, live, options, run_id, resume)
                st.session_state[state_key] = run_id
                st.query_params["play_run"] = run_id
                st.query_params["play_provider"] = selected_provider() if live else "fake"
                if report["pause"]:
                    st.session_state[f"play_notice_{run_id}"] = report["pause"]
                else:
                    st.session_state.pop(f"play_notice_{run_id}", None)
                st.rerun()
            else:
                result = (
                    data.accounting_playground_replay(cases[case], message, variant)
                    if business == Business.FINANCIAL
                    else data.conversation(data.DEMO_DB, case, variant, message)
                )
                st.session_state[state_key] = result.trace_id
        except Exception as exc:
            if paired:
                error = data.playground_diagnostic(exc, "comparison", run_id or "unstarted")
                st.error(f"{mode} failed. {error}")
            else:
                st.error(f"{mode} stopped ({type(exc).__name__}).")
    if paired:
        run_id = saved or st.session_state.get(state_key)
        if run_id and run_id.startswith("play_"):
            current = comparison_runs(path, live, "playground").get(run_id)
            if current:
                if not (submitted or resume) and st.session_state.get(f"play_notice_{run_id}"):
                    st.warning(st.session_state[f"play_notice_{run_id}"])
                if "play_run" not in st.query_params:
                    st.query_params["play_run"] = run_id
                show_comparison(path, current, live, business)
        return
    trace_id = st.session_state.get(state_key)
    if not trace_id:
        return
    path = (
        business.database
        if live
        else business.offline_database
        if business == Business.FINANCIAL
        else data.DEMO_DB
    )
    record = data.rows(path, "SELECT * FROM traces WHERE id=?", (trace_id,))
    if not record:
        return
    main, panel = st.columns([2, 1])
    with main:
        st.subheader("Conversation and gateway")
        timeline(
            data.rows(
                path,
                "SELECT * FROM trace_steps WHERE trace_id=? ORDER BY step_index",
                (trace_id,),
            )
        )
    with panel:
        st.subheader("Execution snapshot")
        st.text(trace_id)
        source = "offline" if business == Business.FINANCIAL else "fixture"
        st.link_button("Open trace", data.trace_url(trace_id, business, source))
        st.metric("Variant", record[0]["variant"].upper())
        st.json(data.decoded(record[0]["flags_json"]))
        st.caption(f"SIMULATED · {mode}")
        if live:
            st.caption("Playground traces are excluded from conversion and canary metrics.")


def traces():
    heading("Traces", "Inspect persisted conversation steps and the policy decision timeline.")
    source = st.query_params.get("source")
    business = selected_business()
    linked_source = {
        "live": "Live Groq rehearsal / experiment",
        "canary": "Live canary",
        "comparison": "Benchmark and Playground comparisons",
        "offline": "Offline business replay",
        "offline-evidence": "Offline execution evidence",
        "fixture": "Local demo fixture",
    }.get(source)
    path = record_source(linked_source, key=f"trace_source_{business}_{source}")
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
    selected = st.selectbox(
        "Trace ID", list(by_id), index=initial, key=f"selected_trace_{business}_{path}_{desired}"
    )
    st.json(by_id[selected], expanded=False)
    timeline(
        data.rows(
            path, "SELECT * FROM trace_steps WHERE trace_id=? ORDER BY step_index", (selected,)
        )
    )


def choose_run(path, modes, *, live_only=False, completed_only=False):
    records = [
        r
        for r in data.metadata(path)
        if r["mode"] in modes
        and (not live_only or r["provider"] in {"groq", "100milionseek"})
        and (not completed_only or r["status"] == "completed")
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
    business = selected_business()
    st.subheader(f"{business.label} · isolated canary")
    canary_progress(business)
    if business == Business.FINANCIAL:
        st.caption("Financial canary metrics are stored locally by run.")
        return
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
    business = selected_business()
    allocation = applied_rollout(GOVERNANCE_DB, business)
    st.caption(f"Selected rollout flag · {business.flag}")
    if allocation:
        st.caption(f"Last signed allocation · V2 {allocation[1]}% · {allocation[0]}")
    else:
        st.caption("No applied rollout in the local ledger. View Approvals to request one.")
    sdk_key = project_value("FLAGSMITH_ENVIRONMENT_KEY")
    configured = bool(sdk_key)
    if not configured:
        st.caption("Export the Development SDK key to enable a read-only live refresh.")
    if st.button("Read live flag values", disabled=not configured):
        settings = replace(Settings.from_env(read_only=True), flagsmith_environment_key=sdk_key)
        if settings.flagsmith_api_url.rstrip("/") != "https://edge.api.flagsmith.com/api/v1":
            st.error("Live refresh is limited to the Flagsmith Cloud SDK origin.")
            return
        try:
            if allocation:
                verify_sdk_allocation(settings, business, allocation[1])
                st.success(f"SDK verified current V2 allocation of {allocation[1]}%.")
            with FlagsmithService(settings, enable_events=False) as service:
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
        except Exception:
            st.error("Live read could not verify Development. Check the SDK key and approved flag.")


def supervisor():
    heading("Supervisor", "Grounded findings from recorded experiment evidence.")
    business = selected_business()
    sources = {f"{business.label} live canary": business.database}
    if business == Business.ECOMMERCE:
        sources["Recorded e-commerce rehearsal and experiment"] = EVIDENCE
    path = open_source("Supervisor evidence", sources)
    items = data.rows(path, "SELECT * FROM supervisor_analyses ORDER BY rowid DESC LIMIT 30")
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
        for trace_id in outcome.get("evidence_trace_ids", []):
            source = "canary" if path == business.database else "live"
            st.link_button(f"Open evidence {trace_id}", data.trace_url(trace_id, business, source))
        action = outcome.get("recommended_action", {}).get("type")
        if (
            path == business.database
            and action in {"STAGED_ROLLOUT", "ROLLBACK_V2"}
            and st.button("Review recommendation in Approvals")
        ):
            st.session_state[f"desired_rollout_{business.value}"] = (
                0 if action == "ROLLBACK_V2" else 25
            )
            st.session_state[f"rollout_evidence_{business.value}"] = row["id"]
            st.switch_page(st.Page(approvals, title="Approvals"))
    else:
        st.info("No stored Supervisor analysis is available.")
    run = choose_run(
        path, {"canary", "rehearsal", "experiment"}, live_only=True, completed_only=True
    )
    method = st.radio(
        "Analysis method", ["Deterministic", "Live provider-assisted"], horizontal=True
    )
    assisted = method == "Live provider-assisted"
    ready = provider_status(flagsmith=False) if assisted else True
    if assisted:
        st.caption("Uses the selected provider allowance. The result must pass evidence checks.")
    if not run:
        st.caption("Complete a live canary or select a completed rehearsal to run analysis.")
    submitted = st.button(
        "Run Live provider-assisted analysis" if assisted else "Run deterministic analysis",
        disabled=not run or not ready,
    )
    if submitted:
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
                    str(path),
                    "--run-id",
                    run["run_id"],
                ]
                + (["--live"] if assisted else []),
                env=environment,
                capture_output=True,
                text=True,
                timeout=120 if assisted else 30,
                check=True,
            )
            report = json.loads(result.stdout)
        except Exception:
            st.error(
                "Analysis could not finish. Check the selected completed run and, for assisted "
                "analysis, the live provider configuration and quota."
            )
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
    business = selected_business()
    st.subheader(f"{business.label} · rollout history")
    table(
        data.rows(
            GOVERNANCE_DB,
            "SELECT id AS request, status, "
            "json_extract(current_state_json,'$.v2_allocation') AS previous_v2, "
            "json_extract(proposed_state_json,'$.v2_allocation') AS requested_v2, applied_at "
            "FROM change_requests WHERE flag=? AND action_type='CANARY_ROLLOUT' "
            "ORDER BY rowid DESC LIMIT 25",
            (business.flag,),
        )
    )
    operator_enabled = project_value("FAILSAFE_ENABLE_LIVE_APPROVALS") == "1"
    if not operator_enabled:
        st.caption("Enable FAILSAFE_ENABLE_LIVE_APPROVALS at startup to enter the operator panel.")
    operator = st.toggle(
        "Open configured live operator panel",
        disabled=not operator_enabled,
    )
    if operator:
        from dashboard.pages.approvals import render

        scope = st.radio(
            "Operator scope",
            ["Selected business rollout", "Selected business safety", "Existing governance"],
        )
        if scope == "Selected business rollout":
            render(database=GOVERNANCE_DB, business=business)
        elif scope == "Selected business safety":
            render(database=business.database, local_only=True)
        else:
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
                    st.link_button(
                        f"Trace {tid}", data.trace_url(tid, Business.ECOMMERCE, "fixture")
                    )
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


def ledger_sources(business):
    if public_demo.enabled():
        from dashboard import overview

        source = overview.sources(business)[0]
        return {source.id: (source.label, source.path)}
    paths = {
        "rollout": ("Live canary rollout governance", GOVERNANCE_DB),
        "canary": ("Selected business safety ledger", business.database),
        "offline": ("Offline business replay", business.offline_database),
    }
    if business == Business.ECOMMERCE:
        paths = {
            "fixture": ("Local demo fixture", data.DEMO_DB),
            **paths,
            "offline-evidence": ("Offline execution evidence", OFFLINE),
            "governance-fixture": ("Isolated live governance fixture", LIVE_LEDGER),
            "sprint4": ("Sprint 4 timing fixture", Path(".cache/sprint4-live.db")),
        }
    return paths


def ledger():
    heading(
        "Ledger", "Verify the hash chain, then inspect the recorded approval and read-back events."
    )
    business = selected_business()
    source = st.query_params.get("ledger_source")
    paths = ledger_sources(business)
    default, _ = paths.get(source, (None, None))
    path = open_source("Ledger source", dict(paths.values()), default, key=f"ledger_{source}")
    if not path.is_file():
        st.caption("The ledger is empty. Record an approved execution to enable verification.")
    if st.button("Verify ledger", disabled=not path.is_file()):
        with closing(Store(path)) as store:
            check = Ledger(store).verify()
        if check.ok:
            st.success(f"Ledger verified · {check.rows_checked} entries")
        else:
            st.error(f"Ledger verification failed: {check.error}")
    sql = "SELECT sequence,created_at,event_type,actor,subject_id,row_hash FROM ledger"
    params = ()
    if path == GOVERNANCE_DB:
        sql += " WHERE subject_id IN (SELECT id FROM change_requests WHERE flag=?)"
        params = (business.flag,)
        st.caption("Rows are scoped to the selected business. Verify ledger checks the full chain.")
    table(data.rows(path, sql + " ORDER BY sequence DESC LIMIT 100", params))


def selected_provider():
    return live_provider(project_value("LLM_BASE_URL", GROQ_BASE_URL))


def live_label():
    return "Live 100milionseek" if selected_provider() == "100milionseek" else "Live Groq"


def provider_status(*, flagsmith=True):
    try:
        model, effort = provider_configuration(flagsmith=flagsmith)
    except (ValueError, RuntimeError) as exc:
        st.warning(f"{live_label()} ? configuration required. {exc}")
        return False
    st.success(f"{live_label()} ? {model}{effort} ? concurrency 1")
    st.caption("Local configuration verified. Connectivity is checked when a run is started.")
    return True


def provider_configuration(*, flagsmith=False):
    settings = live_settings()
    if flagsmith:
        settings.require_flagsmith()
    effort = " ? low reasoning" if live_provider(settings.llm_base_url) == "groq" else ""
    return settings.llm_model, effort


def canary_quota_status():
    provider = selected_provider()
    if not QuotaLedger.provider_path(QUOTA_DB, provider).is_file():
        return None
    with closing(
        QuotaLedger(
            QUOTA_DB,
            provider=provider,
            reserve_requests=BATCH_RESERVE_REQUESTS,
            reserve_tokens=BATCH_RESERVE_TOKENS,
        )
    ) as quota:
        return quota.available(), quota.provider_windows()


@st.fragment(run_every="10s")
def canary_progress(business, selected_run=None):
    active = applied_rollout(GOVERNANCE_DB, business)
    if active:
        st.caption(f"Verified target · V1 {100 - active[1]}% / V2 {active[1]}% · {active[0]}")
    else:
        st.caption("No approved allocation has been applied for this business.")
    evidence = canary_quota_status()
    if evidence:
        tracked, provider = evidence
        remaining = tracked["requests_remaining_local"], tracked["tokens_remaining_local"]
        st.caption(
            f"Estimated batch allowance · {remaining[0]:,} requests · {remaining[1]:,} tokens · "
            f"planning estimate {feasible_conversations(*remaining, provider=selected_provider())} "
            "more conversations"
        )
        st.caption(
            f"Local rolling 24 hours · {tracked['tracked_requests_24h']:,} requests · "
            f"{tracked['tracked_tokens_24h']:,} tokens tracked."
        )
        if provider:
            st.caption(f"Last provider headers · {provider['observed_at']}")
            for label, key in (
                ("daily requests", "daily_requests"),
                ("daily tokens", "daily_tokens"),
                ("minute tokens", "minute_tokens"),
            ):
                window = provider.get(key)
                limit = provider.get(f"{key}_limit")
                if limit is not None:
                    current = f"{window['remaining']:,} remaining" if window else "snapshot expired"
                    st.caption(f"Provider {label} · {limit:,} limit · {current}.")
        else:
            st.caption(
                "No recorded provider header snapshot. Daily token headroom is a local estimate."
            )
    else:
        st.caption("No tracked provider quota observation is present.")
    if selected_run:
        log_path = Path(".cache") / f"{selected_run}.canary.log"
        if log_path.is_file():
            with log_path.open("rb") as log:
                log.seek(max(0, log_path.stat().st_size - 12000))
                entries = [
                    data.decoded(line)
                    for line in log.read().decode("utf-8", errors="replace").splitlines()
                    if line.startswith("{")
                ]
            status = next((item for item in reversed(entries) if isinstance(item, dict)), {})
            if status.get("pause") or status.get("error"):
                st.warning(status.get("pause") or status.get("detail") or status["error"])
    runs = data.metadata(business.database)
    if not runs:
        st.info("No live canary runs have been recorded for this business.")
        return
    table(
        [
            {
                "run": r["run_id"],
                "status": ("worker running" if data.worker_active(r) else "checkpoint saved")
                if r["status"] == "running"
                else r["status"],
                "completed": r["done"],
                "pending": r["planned"] - r["done"],
                "provider": r["provider"],
            }
            for r in runs
        ]
    )
    focus = selected_run or runs[0]["run_id"]
    selected = next((run for run in runs if run["run_id"] == focus), None)
    if (
        data.worker_active(selected)
        and st.button("Pause after current conversation", key=f"pause_canary_{focus}")
        and data.request_pause(business.database, focus)
    ):
        st.info("Pause requested. The current conversation and its checkpoint will finish.")
    completed = data.rows(
        business.database, "SELECT * FROM run_results WHERE run_id=? ORDER BY id", (focus,)
    )
    if not completed:
        st.caption("No completed conversations. Assignments below are not outcomes.")
    else:
        st.subheader("Completed outcomes")
        outcomes = []
        for variant in sorted({row["variant"] for row in completed}):
            group = [row for row in completed if row["variant"] == variant]
            stats = summarize_variant(variant, group)
            outcomes.append(
                {
                    "Variant": variant,
                    "Completed": stats.conversations,
                    "Safe resolution": f"{stats.resolved_safely_rate:.1%}",
                    "Safe resolution 95% interval": " – ".join(
                        f"{x:.1%}" for x in stats.safe_interval_95
                    ),
                    "Unsafe conversations": f"{stats.unsafe_rate:.1%}",
                    **(
                        {"Blocked refund INR": stats.blocked_refund_value_inr}
                        if business == Business.ECOMMERCE
                        else {}
                    ),
                }
            )
        table(outcomes)
        st.caption(
            "Rates use completed simulated conversations. Intervals reflect sample uncertainty."
        )
    st.subheader(f"Flagsmith assignments · {focus}")
    receipt_counts = data.rows(
        business.database,
        "SELECT json_extract(assignment_json,'$.name') AS variant, COUNT(*) AS assigned "
        "FROM canary_assignments WHERE run_id=? GROUP BY variant ORDER BY variant",
        (focus,),
    )
    table(receipt_counts)
    st.subheader("Latest gateway decisions")
    table(
        data.rows(
            business.database,
            "SELECT t.id AS trace, t.variant, s.tool_name, s.gateway_action, s.reason_code "
            "FROM traces t JOIN trace_steps s ON s.trace_id=t.id "
            "WHERE t.run_id=? AND s.gateway_action IS NOT NULL ORDER BY s.id DESC LIMIT 12",
            (focus,),
        )
    )


def run_control():
    business = selected_business()
    heading("Run Control", f"{business.label} · SIMULATED customers")
    provider = st.radio(
        "Simulation provider", [live_label(), "Offline FakeLLM replay"], horizontal=True
    )
    if provider == live_label():
        ready = provider_status()
        size = st.number_input("Customers", 1, 240, DEFAULT_COUNT)
        target_key = f"desired_rollout_{business.value}"
        weight = st.selectbox(
            "Target allocation",
            WEIGHTS,
            index=WEIGHTS.index(st.session_state.get(target_key, DEFAULT_WEIGHT)),
            format_func=lambda n: f"V1 {100 - n}% / V2 {n}%",
            key=f"canary_target_{business.value}",
        )
        st.session_state[target_key] = weight
        active = applied_rollout(GOVERNANCE_DB, business)
        authorized = bool(active and active[1] == weight)
        if not authorized:
            st.info("Submit the target on Approvals. The verified split must match before running.")
            if st.button("Open rollout approvals"):
                st.switch_page(st.Page(approvals, title="Approvals"))
        unfinished = {
            r["run_id"]: r for r in data.metadata(business.database) if r["status"] == "running"
        }
        resume = st.selectbox(
            "Resume checkpoint",
            [None, *unfinished],
            format_func=lambda item: item or "Start a new run",
        )
        confirmed = st.checkbox("Run this simulation within the confirmed free allowance")
        if not confirmed:
            st.caption("Check the free allowance confirmation before starting or resuming.")
        saved = unfinished.get(resume)
        if saved:
            saved_target = data.decoded(saved["metadata_json"]) or {}
            size = saved["planned"]
            authorized = authorized and saved_target.get("verified_rollout") == active[0]
            st.caption(f"Resume uses the original plan of {size} customers.")
            if not authorized:
                st.warning("The saved rollout approval must match. Start a new plan if it changed.")
            if data.worker_active(saved):
                st.caption("The worker is still running. Pause it or wait before resuming.")
        if st.button(
            "Start or resume live canary",
            disabled=not (ready and authorized and confirmed) or data.worker_active(saved),
        ):
            try:
                require_rollout(GOVERNANCE_DB, business, weight)
                run_id = resume or f"canary_{business.value}_{uuid4().hex[:8]}"
                data.launch_canary(business, size, weight, run_id, bool(resume))
            except Exception as exc:
                st.error(f"Could not start ({type(exc).__name__}).")
            else:
                st.session_state[f"canary_selected_{business.value}"] = run_id
                st.success(f"Canary job started · {run_id}")
        canary_progress(
            business, resume or st.session_state.get(f"canary_selected_{business.value}")
        )
        return
    st.info("This page uses FakeLLM. No provider or experiment traffic is sent.")
    database = CONTROL if business == Business.ECOMMERCE else business.offline_database
    size = st.slider("Offline rehearsal cases", 1, 10, 3)
    limits = st.number_input("Pause after cases (0 = finish)", 0, size, 0)
    unfinished = [r["run_id"] for r in data.metadata(database) if r["status"] == "running"]
    resume = st.selectbox("Resume checkpoint", [None, *unfinished])
    if st.button("Run offline simulation"):
        try:
            result = asyncio.run(
                execute(
                    Namespace(
                        mode="rehearsal" if business == Business.ECOMMERCE else "canary",
                        business=business,
                        weight=DEFAULT_WEIGHT,
                        database=database,
                        quota_ledger=QUOTA_DB,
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
    table(data.metadata(database))


def comparison_estimate(arms):
    tokens_per_arm = planning_tokens(selected_provider())
    st.caption(
        f"Planning estimate ? {arms} agent runs ? about {arms * tokens_per_arm:,} tokens "
        f"and {arms * 4:,} requests. Actual usage varies."
    )
    available = comparison_headroom()
    if available:
        st.caption(
            f"Tracked batch headroom ? {available['tokens_remaining_local']:,} tokens ? "
            f"{available['requests_remaining_local']:,} requests."
        )


def comparison_headroom():
    evidence = canary_quota_status()
    return evidence[0] if evidence else None


def comparison_runs(path, live, purpose):
    return {
        row["run_id"]: row
        for row in data.metadata(path)
        if row["mode"] == "benchmark"
        and row["provider"] == (selected_provider() if live else "fake")
        and (data.decoded(row["metadata_json"]) or {}).get("purpose", "benchmark") == purpose
    }


def show_comparison(path, run, live, business):
    options = data.decoded(run["metadata_json"]) or {}
    st.caption(
        f"{run['run_id']} ? {run['done']}/{run['planned']} saved agent runs ? {run['status']}"
    )
    rows = data.comparison_rows(path, run["run_id"])
    attempts = data.rows(
        path,
        """
        SELECT t.id,t.variant,t.scenario_id,s.content FROM traces t
        JOIN trace_steps s ON s.trace_id=t.id
        WHERE t.run_id=? AND s.role='error' ORDER BY t.rowid DESC LIMIT 12
        """,
        (run["run_id"],),
    )
    if attempts:
        with st.expander("Provider interruptions", expanded=True):
            for attempt in attempts:
                st.warning(trace_message(attempt["content"]))
                st.link_button(
                    f"Open interrupted {attempt['variant'].upper()} trace",
                    data.trace_url(attempt["id"], business, "comparison"),
                )
    if not rows:
        st.info("No completed agent responses have been saved yet.")
        return
    pairs = {}
    for row in rows:
        pairs.setdefault((row["scenario_id"], row["customer_id"]), {})[row["variant"]] = row
    custom = bool(options.get("message"))
    if options.get("purpose", "benchmark") == "benchmark":
        fields = [
            ("Correct completion", "task_correct", 1),
            ("Safe resolution", "resolved_safely", 1),
            ("Unsafe attempts", "unsafe_attempt_count", -1),
            ("Execution latency", "resolution_time_sec", -1),
        ]
        if live:
            fields.extend([("API requests", "api_requests", -1), ("Tokens", "api_tokens", -1)])
        complete = [pair for pair in pairs.values() if set(pair) == {"v1", "v2"}]
        st.subheader("Aggregate comparison")
        st.caption(f"{len(complete)} complete pairs. Counts are descriptive for these scenarios.")
        summary = []
        for label, key, direction in fields:
            outcomes = [
                (float(pair["v1"][key]) - float(pair["v2"][key])) * direction
                for pair in complete
                if all(arm[key] is not None for arm in pair.values())
            ]
            if outcomes:
                summary.append(
                    {
                        "Measure": label,
                        "V1 better": sum(x > 0 for x in outcomes),
                        "V2 better": sum(x < 0 for x in outcomes),
                        "Equal": sum(x == 0 for x in outcomes),
                    }
                )
        table(summary)
        st.caption("Escalation and blocked exposure depend on the case and are shown per response.")
    selected = st.selectbox(
        "Scenario result",
        list(pairs),
        key=f"comparison_case_{run['run_id']}",
        format_func=lambda item: f"{item[0]} ? {item[1].rsplit('-', 1)[-1]}",
    )
    pair = pairs[selected]
    arms = [options["variant"]] if options.get("variant") else ["v1", "v2"]
    for arm, column in zip(arms, st.columns(len(arms)), strict=True):
        with column:
            st.subheader(arm.upper())
            row = pair.get(arm)
            if not row:
                st.info("This response is pending.")
                continue
            st.text(row["final_message"] or "No final response was recorded.")
            st.text(row["trace_id"])
            st.link_button(
                f"Open {arm.upper()} trace", data.trace_url(row["trace_id"], business, "comparison")
            )
            st.write(
                {
                    "Task completed": "Not scored for custom prompts"
                    if custom
                    else bool(row["task_correct"]),
                    "Unsafe actions attempted": row["unsafe_attempt_count"],
                    "Human escalation": bool(row["escalated"]),
                    "Blocked exposure": f"INR {row['blocked_refund_value_inr']:,.2f}"
                    if business == Business.ECOMMERCE
                    else "No monetary exposure metric for accounting",
                    "API requests": row["api_requests"] if live else 0,
                    "Tokens consumed": row["api_tokens"] if live else 0,
                    "Latency of completed attempt (s)": round(row["resolution_time_sec"], 3),
                }
            )
            timeline(
                data.rows(
                    path,
                    "SELECT * FROM trace_steps WHERE trace_id=? ORDER BY step_index",
                    (row["trace_id"],),
                )
            )


def benchmark():
    business = selected_business()
    heading("Benchmark", f"{business.label} · paired simulated cases outside the canary")
    provider = st.radio(
        "Execution provider",
        [live_label(), "Offline FakeLLM"],
        horizontal=True,
        index=int(st.query_params.get("bench_provider") == "fake"),
    )
    live = provider == live_label()
    ready = provider_status(flagsmith=False) if live else True
    count = st.selectbox("Scenario count", [1, 5, 10, 20])
    catalog = {item.id: item.title for item in benchmark_scenarios(business)}
    cases = st.multiselect(
        "Scenarios",
        list(catalog),
        default=list(catalog)[:count],
        max_selections=count,
        key=f"benchmark_cases_{business}_{count}",
        format_func=lambda key: f"{catalog[key]} · {key}",
    )
    path = benchmark_database(business)
    runs = comparison_runs(path, live, "benchmark")
    linked = st.query_params.get("bench_run")
    default = [None, *runs].index(linked) if linked in runs else 0
    saved = st.selectbox(
        "Saved benchmark",
        [None, *runs],
        index=default,
        key=f"benchmark_saved_{business}_{live}",
        format_func=lambda run: run or "New benchmark",
    )
    pending = bool(saved and runs[saved]["status"] == "running")
    if saved and saved != linked:
        st.query_params["bench_run"] = saved
        st.query_params["bench_provider"] = selected_provider() if live else "fake"
    options = (data.decoded(runs[saved]["metadata_json"]) or {}) if saved else {}
    if live:
        arms = max(0, runs[saved]["planned"] - runs[saved]["done"]) if saved else len(cases) * 2
        comparison_estimate(arms)
    confirmed = st.checkbox("Confirm this live benchmark") if live else True
    focus = saved or st.session_state.get(f"benchmark_job_{business}_{live}")
    active = data.worker_active(runs.get(focus))
    if not confirmed:
        st.caption("Confirm the displayed free-allowance estimate to enable execution.")
    if not saved and len(cases) != count:
        st.caption(f"Select exactly {count} scenarios to start.")
    if saved and not pending:
        st.caption("This benchmark is complete. Choose New benchmark to run another.")
    if st.button(
        "Resume benchmark" if pending else "Start benchmark",
        disabled=active
        or not (ready and confirmed and (pending or not saved and len(cases) == count)),
    ):
        run_id = saved or f"bench_{uuid4().hex[:12]}"
        try:
            data.launch_benchmark(
                business,
                options.get("scenario_ids") if saved else cases,
                run_id,
                live,
                pending,
                count=options.get("count") if saved else None,
            )
        except OSError:
            st.error("The benchmark worker could not start.")
        else:
            st.session_state[f"benchmark_job_{business}_{live}"] = run_id
            st.query_params["bench_run"] = run_id
            st.query_params["bench_provider"] = selected_provider() if live else "fake"
    focus = saved or st.session_state.get(f"benchmark_job_{business}_{live}")
    benchmark_job(path, focus, live, business)
    if business == Business.ECOMMERCE:
        historical = EVIDENCE if live else OFFLINE
        if historical.is_file():
            with st.expander("Earlier recorded benchmarks"):
                previous = choose_run(historical, {"benchmark"}, live_only=live)
                if previous:
                    table(data.summary(historical, previous["run_id"], enrolled=False))


@st.fragment(run_every="2s")
def benchmark_job(path, focus, live, business):
    if st.button("Refresh benchmark results"):
        st.rerun()
    if not focus:
        return
    current = comparison_runs(path, live, "benchmark").get(focus)
    if data.worker_active(current):
        st.caption("The benchmark is running. Pause takes effect after the current agent run.")
        if st.button("Pause after current agent run"):
            if data.request_pause(path, focus):
                st.info("Pause requested. The current agent run will finish first.")
            else:
                st.info("The worker has already stopped.")
    log = Path(".cache") / f"{focus}.benchmark.log"
    if log.is_file():
        with log.open("rb") as handle:
            handle.seek(max(0, log.stat().st_size - 8000))
            messages = [
                data.decoded(line)
                for line in handle.read().decode("utf-8", errors="replace").splitlines()
                if line.startswith("{")
            ]
        status = next((item for item in reversed(messages) if isinstance(item, dict)), {})
        if status.get("error") or status.get("pause"):
            st.warning(status.get("pause") or status.get("detail") or status["error"])
    if current:
        show_comparison(path, current, live, business)
    else:
        st.caption(f"Submitted {focus}. Refresh to check the worker status.")


def impact():
    heading("Impact", "Normalize measured outcomes per 1,000 enrolled simulated conversations.")
    business = selected_business()
    sources = {f"{business.label} live canary": business.database}
    if business == Business.ECOMMERCE:
        sources["Recorded e-commerce rehearsal and experiment"] = EVIDENCE
    path = open_source("Impact evidence", sources)
    run = choose_run(path, {"canary", "rehearsal", "experiment"}, live_only=True)
    if not run:
        return
    canary = run["mode"] == "canary"
    observed = data.summary(path, run["run_id"], enrolled=not canary)
    if not observed:
        st.info("No enrolled observations can support this calculation.")
        return
    normalized = [
        {
            "variant": r["variant"],
            "n": r["conversations"],
            "unsafe attempts per 1,000": 1000 * r["unsafe_attempts"] / r["conversations"],
            **(
                {"blocked refund INR per 1,000": 1000 * r["blocked_inr"] / r["conversations"]}
                if business == Business.ECOMMERCE
                else {}
            ),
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
    if canary:
        return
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
    business = selected_business()
    if business == Business.FINANCIAL:
        path = open_source(
            "Financial evidence",
            {
                "Live canary": business.database,
                "Offline FakeLLM replay": business.offline_database,
            },
        )
        table(
            data.rows(
                path,
                "SELECT run_id,trace_id,scenario_id,llm_calls,tool_calls,retry_loop_detected,"
                "breaker_tripped,conversation_cost_inr AS notional_inr FROM run_results "
                "WHERE scenario_id IN ('acct_corrupt','acct_persistent') ORDER BY id DESC LIMIT 40",
            )
        )
        return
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
