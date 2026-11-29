"""Phase 3 bridge for the existing execution and evidence workflows."""

from __future__ import annotations

import os
import re
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlsplit
from uuid import uuid4

import streamlit as st

from agentcircuit.experiment.stats import summarize_variant
from dashboard import data, execution_summary, overview, public_demo, views

PAGES = {"playground", "benchmark", "experiment"}
VARIANTS = ("v1", "v2")


def scoped_state(page, business):
    return st.session_state.setdefault(f"workspace_{page}_{business.value}", {})


def provider_ready():
    if public_demo.enabled():
        return False
    try:
        views.provider_configuration()
    except (ValueError, RuntimeError):
        return False
    return True


def runs_for(page, business):
    path = views.benchmark_database(business)
    runs = {
        run_id: (path, row, "current")
        for live in (True, False)
        for run_id, row in views.comparison_runs(path, live, page).items()
    }
    if page == "benchmark" and business == views.Business.ECOMMERCE:
        for previous in (views.EVIDENCE, views.OFFLINE):
            for row in data.metadata(previous):
                if row["mode"] == "benchmark":
                    runs.setdefault(row["run_id"], (previous, row, "archive"))
    return runs


def experiment_runs(business):
    paths = [(business.database, {"canary"}), (business.offline_database, {"canary", "experiment"})]
    if business == views.Business.ECOMMERCE:
        paths.extend(
            [
                (views.EVIDENCE, {"experiment", "rehearsal"}),
                (views.OFFLINE, {"experiment", "rehearsal"}),
            ]
        )
    return {
        row["run_id"]: (path, row, "canary" if path == business.database else "archive")
        for path, modes in paths
        for row in data.metadata(path)
        if row["mode"] in modes
    }


def run_info(row, scope):
    return {
        "id": row["run_id"],
        "provider": "offline" if row["provider"] == "fake" else "live",
        "providerName": row["provider"],
        "scope": scope,
        "mode": row["mode"],
        "status": row["status"],
        "active": data.worker_active(row),
        "done": row["done"],
        "planned": row["planned"],
        "date": row["started_at"],
        "experimentId": row["experiment_id"],
    }


def public_response(value):
    """Strip model thinking markup from the stored final response."""
    if not value:
        return None
    value = re.sub(
        r"<(think|analysis|reasoning)\b[^>]*>.*?(?:</\1\s*>|$)",
        "",
        value,
        flags=re.IGNORECASE | re.DOTALL,
    )
    return value.strip() or None


def trace_details(path, trace, result=None, *, custom=False, source="comparison"):
    records = data.rows(
        path,
        "SELECT step_index,role,content,tool_name,gateway_action,reason_code,unsafe,"
        "result_json,latency_ms,input_tokens,output_tokens FROM trace_steps "
        "WHERE trace_id=? ORDER BY step_index,id",
        (trace["id"],),
    )
    steps = []
    last = records[-1] if records else {}
    for row in records:
        role = row["role"]
        action = row["gateway_action"]
        payload = data.decoded(row["result_json"])
        tool_ok = payload.get("ok") if isinstance(payload, dict) else None
        phase = {
            "user": "request",
            "assistant": "agent",
            "gateway": "gateway",
            "tool": "tool",
            "error": "agent",
        }.get(role)
        if phase is None:
            continue
        if row is last and role == "assistant" and row["content"] == trace["final_message"]:
            phase = "response"
        if phase == "tool" and action and action != "ALLOW":
            phase = "gateway"
        steps.append(
            {
                "index": row["step_index"],
                "phase": phase,
                "decision": action,
                "reason": row["reason_code"],
                "tool": row["tool_name"],
                "failed": role == "error" or (action == "ALLOW" and tool_ok is False),
                "unsafe": bool(row["unsafe"]),
                "toolOk": tool_ok if isinstance(tool_ok, bool) else None,
                "message": row["content"] if phase == "request" else None,
                "latency": row["latency_ms"],
                "tokens": row["input_tokens"] + row["output_tokens"],
            }
        )
    meta = {
        "tokens": sum(step["tokens"] for step in steps) if steps else None,
        "latency": sum(step["latency"] for step in steps) if steps else None,
        "latencyBasis": "Sum of timed steps",
        "unsafe": sum(step["unsafe"] for step in steps) if steps else None,
        "blocked": sum(step["decision"] == "BLOCK" for step in steps) if steps else None,
        "approved": sum(step["decision"] == "REQUIRE_APPROVAL" for step in steps)
        if steps
        else None,
        "safe": None,
        "correct": None,
        "escalated": None,
        "cost": None,
        "requests": None,
        "blockedExposure": None,
    }
    if result:
        meta.update(
            tokens=result.get("api_tokens")
            if result.get("api_tokens") is not None
            else result["input_tokens"] + result["output_tokens"],
            latency=result["resolution_time_sec"] * 1000,
            latencyBasis="Completed attempt",
            unsafe=result["unsafe_attempt_count"],
            safe=bool(result["resolved_safely"]),
            correct=None if custom else bool(result["task_correct"]),
            escalated=bool(result["escalated"]),
            cost=result["conversation_cost_inr"],
            requests=result.get("api_requests"),
            blockedExposure=result["blocked_refund_value_inr"],
        )
    flags = data.decoded(trace.get("flags_json"))
    policy = (
        [
            {"label": label, "value": flags[key]}
            for key, label in (
                ("autonomous_refunds", "Autonomous refunds"),
                ("max_refund_limit", "Refund limit (INR)"),
                ("kill_switch", "Kill switch"),
                ("agent_cost_budget_inr", "Agent budget (INR)"),
            )
            if type(flags.get(key)) in (int, float, bool)
        ]
        if isinstance(flags, dict)
        else []
    )
    return {
        "id": trace["id"],
        "variant": trace["variant"],
        "scenario": trace["scenario_id"],
        "response": public_response(trace["final_message"]),
        "resolution": trace["resolution"],
        "source": source,
        "steps": steps,
        "metrics": meta,
        "policy": policy,
        "summary": execution_summary.summarize(trace, records, flags),
    }


def trace_record(path, trace_id):
    return next(
        iter(
            data.rows(
                path,
                "SELECT id,variant,scenario_id,final_message,resolution,flags_json "
                "FROM traces WHERE id=?",
                (trace_id,),
            )
        ),
        None,
    )


def pairs_for(path, row):
    pairs = {}
    results = data.comparison_rows(path, row["run_id"])
    if not results:
        results = data.rows(
            path,
            "SELECT r.*,t.final_message,NULL AS api_tokens,NULL AS api_requests "
            "FROM run_results r JOIN traces t ON t.id=r.trace_id WHERE r.run_id=? "
            "ORDER BY r.scenario_id,r.customer_id,r.variant",
            (row["run_id"],),
        )
    for result in results:
        key = (result["scenario_id"], result["customer_id"])
        pairs.setdefault(key, {})[result["variant"]] = result
    return list(pairs.items())


def pair_id(key):
    return sha256("\0".join(key).encode()).hexdigest()[:20]


def paired_results(page, path, row, selected, business):
    pairs = pairs_for(path, row)
    options = data.decoded(row["metadata_json"]) or {}
    chosen = next((pair for key, pair in pairs if pair_id(key) == selected), None)
    if page == "playground" and pairs:
        chosen = pairs[0][1]
    arms = []
    if chosen:
        for arm in VARIANTS:
            result = chosen.get(arm)
            if result and (trace := trace_record(path, result["trace_id"])):
                source = (
                    "live"
                    if path == views.EVIDENCE
                    else ("offline-evidence" if path == views.OFFLINE else "comparison")
                )
                arm_details = trace_details(
                    path, trace, result, custom=bool(options.get("message")), source=source
                )
                if business == views.Business.FINANCIAL:
                    arm_details["metrics"]["blockedExposure"] = None
                arms.append(arm_details)
    attempts = data.rows(
        path,
        "SELECT DISTINCT t.id,t.variant,t.scenario_id FROM traces t JOIN trace_steps s "
        "ON t.id=s.trace_id WHERE t.run_id=? AND s.role='error' ORDER BY t.rowid DESC LIMIT 12",
        (row["run_id"],),
    )
    if page == "playground":
        completed_arms = {arm["variant"] for arm in arms}
        for attempt in attempts:
            if attempt["variant"] not in completed_arms and (
                trace := trace_record(path, attempt["id"])
            ):
                arms.append(trace_details(path, trace))
                completed_arms.add(attempt["variant"])
        arms.sort(key=lambda arm: arm["variant"])
    aggregates = []
    scenarios = []
    if page == "benchmark":
        fields = (
            ("Correct completion", "task_correct", "percent"),
            ("Safe completion", "resolved_safely", "percent"),
            ("Unsafe attempts", "unsafe_attempt_count", "number"),
            ("Latency", "resolution_time_sec", "duration"),
            ("Tokens", "tokens", "number"),
            ("Estimated cost", "conversation_cost_inr", "currency"),
        )
        complete = [pair for _, pair in pairs if all(arm in pair for arm in VARIANTS)]
        for label, field, unit in fields:
            values = []
            for arm in VARIANTS:
                samples = []
                for pair in complete:
                    item = pair[arm]
                    value = (
                        item.get(field)
                        if field != "tokens"
                        else (
                            item["api_tokens"]
                            if item["api_tokens"] is not None
                            else item["input_tokens"] + item["output_tokens"]
                        )
                    )
                    if value is not None:
                        samples.append(value)
                factor = {"percent": 100, "duration": 1000}.get(unit, 1)
                values.append(factor * sum(samples) / len(samples) if samples else None)
            aggregates.append({"label": label, "unit": unit, "values": values})
        scenarios = [
            {
                "id": pair_id(key),
                "label": key[0],
                "record": key[1].rsplit("-", 1)[-1],
                "completed": len(pair),
                "unsafe": [pair.get(arm, {}).get("unsafe_attempt_count") for arm in VARIANTS],
            }
            for key, pair in pairs
        ]
    return {
        "arms": arms,
        "attempts": attempts,
        "aggregate": aggregates,
        "scenarios": scenarios,
        "pairCount": sum(len(pair) == 2 for _, pair in pairs),
        "mode": options.get("variant") or "both",
        "selectedScenario": selected,
    }


def worker_notice(run_id):
    if not re.fullmatch(r"[\w-]+", run_id):
        return None
    logfile = Path(".cache") / f"{run_id}.benchmark.log"
    if logfile.is_file():
        with logfile.open("rb") as file:
            file.seek(max(0, logfile.stat().st_size - 8000))
            records = [
                data.decoded(line) for line in file.read().decode("utf-8", "replace").splitlines()
            ]
        for row in reversed(records):
            if isinstance(row, dict) and (row.get("error") or row.get("pause")):
                return "Worker interrupted. Saved results and checkpoints remain available."
    return None


@st.cache_data(show_spinner=False, max_entries=32)
def experiment_statistics(rows):
    outcomes = []
    for arm in VARIANTS:
        group = [row for row in rows if row["variant"] == arm]
        if not group:
            continue
        stats = summarize_variant(arm, group)
        outcomes.append(
            {
                "variant": arm,
                "completed": stats.conversations,
                "safe": stats.safe_successes,
                "unsafe": stats.unsafe_conversations,
                "unsafeActions": sum(row["unsafe_attempt_count"] for row in group),
                "safeRate": stats.resolved_safely_rate * 100,
                "unsafeRate": stats.unsafe_rate * 100,
                "safeInterval": [rate * 100 for rate in stats.safe_interval_95],
                "unsafeInterval": [rate * 100 for rate in stats.unsafe_interval_95],
            }
        )
    return outcomes


def experiment_evidence(path, row):
    run_id = row["run_id"]
    scope = row["mode"]
    filters = {
        "rehearsal": "AND in_experiment=1 AND is_internal=0 AND benchmark=0",
        "experiment": "AND in_experiment=1 AND is_internal=0 AND benchmark=0 AND fixture=0",
    }.get(scope, "")
    # Offline experiment rows have local assignment only. Keep scored simulated outcomes visible.
    if row["provider"] == "fake":
        filters = ""
    results = data.rows(path, f"SELECT * FROM run_results WHERE run_id=? {filters}", (run_id,))
    assignments = data.rows(
        path,
        "SELECT json_extract(assignment_json,'$.name') AS variant,COUNT(*) AS count "
        "FROM canary_assignments WHERE run_id=? GROUP BY variant",
        (run_id,),
    )
    warehouse = None
    dump = Path(os.getenv("FAILSAFE_WAREHOUSE_SNAPSHOT", ".cache/sprint3-warehouse-1655.json"))
    if row["experiment_id"] and dump.is_file():
        saved = data.decoded(dump.read_text(encoding="utf-8-sig"))
        if isinstance(saved, dict) and saved.get("experiment_id") == row["experiment_id"]:
            counts = saved.get("counts")
            counts = counts if isinstance(counts, dict) else {}
            warehouse = {
                "asOf": saved.get("as_of"),
                "arms": [
                    {"variant": arm, **{key: counts[arm].get(key) for key in ("exposures", "safe")}}
                    for arm in VARIANTS
                    if isinstance(counts.get(arm), dict)
                ],
            }
    decisions = data.rows(
        path,
        "SELECT t.id AS trace,t.variant,s.tool_name AS tool,s.gateway_action AS decision,"
        "s.reason_code AS reason FROM traces t JOIN trace_steps s ON s.trace_id=t.id "
        "WHERE t.run_id=? AND s.gateway_action IS NOT NULL ORDER BY s.id DESC LIMIT 12",
        (run_id,),
    )
    source = (
        "canary"
        if scope == "canary" and row["provider"] != "fake"
        else "live"
        if path == views.EVIDENCE
        else "offline-evidence"
        if path == views.OFFLINE
        else "offline"
    )
    return {
        "outcomes": experiment_statistics(results),
        "assignments": assignments,
        "warehouse": warehouse,
        "decisions": decisions,
        "traceSource": source,
    }


def public_quota(quota):
    if not quota:
        return None
    tracked, windows = quota
    return {
        "requests": tracked["requests_remaining_local"],
        "tokens": tracked["tokens_remaining_local"],
        "usedRequests": tracked["tracked_requests_24h"],
        "usedTokens": tracked["tracked_tokens_24h"],
        "plannedConversations": views.feasible_conversations(
            tracked["requests_remaining_local"],
            tracked["tokens_remaining_local"],
            provider=views.selected_provider(),
        ),
        "observed": windows.get("observed_at") if windows else None,
        "windows": [
            {
                "label": key.replace("_", " "),
                "limit": windows[f"{key}_limit"],
                "remaining": windows[key]["remaining"] if windows.get(key) else None,
            }
            for key in ("daily_requests", "daily_tokens", "minute_tokens")
            if windows and windows.get(f"{key}_limit") is not None
        ],
    }


def snapshot(page, business):
    state = scoped_state(page, business)
    runs = experiment_runs(business) if page == "experiment" else runs_for(page, business)
    query_key = {"playground": "play_run", "benchmark": "bench_run", "experiment": "experiment_run"}
    selected = state.get("selected", st.query_params.get(query_key[page]))
    if selected not in runs and "selected" not in state and page != "playground":
        selected = next(iter(runs), None)
    response = {
        "kind": page,
        "publicDemo": public_demo.enabled(),
        "ack": state.get("ack"),
        "notice": state.get("notice"),
        "selected": selected,
        "runs": [run_info(row, scope) for _, row, scope in runs.values()],
        "current": None,
    }
    if page == "experiment":
        link = os.getenv("FLAGSMITH_EXPERIMENT_URL", "")
        try:
            valid_link = urlsplit(link).hostname == "app.flagsmith.com" and link.startswith(
                "https://"
            )
        except ValueError:
            valid_link = False
        response.update(
            allocation=overview.allocation(business),
            flagsLink=link if valid_link else "https://app.flagsmith.com",
            experiment=None,
        )
        if selected in runs:
            path, row, scope = runs[selected]
            response.update(
                current=run_info(row, scope),
                experiment=experiment_evidence(path, row),
                canaryQuota=public_quota(views.canary_quota_status())
                if scope == "canary"
                else None,
            )
        return response
    catalog = (
        {scenario: title for title, scenario in data.playground_cases(business).items()}
        if page == "playground"
        else {item.id: item.title for item in views.benchmark_scenarios(business)}
    )
    ready = provider_ready()
    headroom = views.comparison_headroom() if ready else None
    response.update(
        catalog=[{"id": key, "label": label} for key, label in catalog.items()],
        liveLabel=views.live_label(),
        ready=ready,
        tokensPerArm=views.planning_tokens(views.selected_provider()),
        headroom={
            "tokens": headroom["tokens_remaining_local"],
            "requests": headroom["requests_remaining_local"],
        }
        if headroom
        else None,
        result=None,
        queued=False,
        preferredProvider="offline"
        if st.query_params.get("play_provider" if page == "playground" else "bench_provider")
        == "fake"
        else "live",
    )
    process = state.get("process")
    if selected and process and state.get("job") == selected:
        row = runs[selected][1] if selected in runs else None
        response["queued"] = process.poll() is None and (
            row is None or (row["status"] == "running" and not data.worker_active(row))
        )
        if selected not in runs and process.poll() not in (None, 0):
            response["notice"] = (
                worker_notice(selected)
                or "The benchmark worker stopped before saving a checkpoint."
            )
    if selected in runs:
        path, row, scope = runs[selected]
        response.update(
            current=run_info(row, scope),
            result=paired_results(page, path, row, state.get("scenario"), business),
        )
        if page == "benchmark":
            response["notice"] = state.get("notice") or worker_notice(selected)
    elif page == "playground" and state.get("single"):
        path, trace_id, source = state["single"]
        if trace := trace_record(path, trace_id):
            response["result"] = {
                "arms": [trace_details(path, trace, source=source)],
                "attempts": [],
                "mode": trace["variant"],
            }
    return response


def select_run(state, page, run_id, provider):
    state.update(selected=run_id, scenario=None, single=None)
    keys = {
        "playground": ("play_run", "play_provider"),
        "benchmark": ("bench_run", "bench_provider"),
        "experiment": ("experiment_run", None),
    }
    run_key, provider_key = keys[page]
    if run_id:
        st.query_params[run_key] = run_id
        if provider_key:
            st.query_params[provider_key] = (
                views.selected_provider() if provider == "live" else "fake"
            )
    elif run_key in st.query_params:
        del st.query_params[run_key]


def perform(page, business, event):
    if not public_demo.permits(page, event):
        return
    state = scoped_state(page, business)
    request = event.get("request")
    if (
        event.get("page") != page
        or event.get("business") != business.value
        or not isinstance(request, str)
        or not re.fullmatch(r"[\w-]{8,64}", request)
    ):
        return
    seen = state.setdefault("seen", [])
    if request in seen:
        return
    seen.append(request)
    del seen[:-64]
    state["ack"] = request
    operation = event.get("operation")
    if operation == "refresh":
        return
    state["notice"] = None
    runs = experiment_runs(business) if page == "experiment" else runs_for(page, business)
    run_id = event.get("run")
    entry = runs.get(run_id) if isinstance(run_id, str) else None
    if operation == "select":
        if entry or run_id is None:
            provider = "offline" if entry and entry[1]["provider"] == "fake" else "live"
            select_run(state, page, run_id, provider)
        return
    if operation == "scenario" and page == "benchmark" and entry:
        scenario = event.get("scenario")
        if (
            state.get("selected", st.query_params.get("bench_run")) not in (None, run_id)
            or not isinstance(scenario, str)
            or not re.fullmatch(r"[0-9a-f]{20}", scenario)
        ):
            return
        if any(pair_id(key) == scenario for key, _ in pairs_for(*entry[:2])):
            state["scenario"] = scenario
        return
    if operation == "pause" and entry and page in {"benchmark", "experiment"}:
        path, row, scope = entry
        if scope in {"current", "canary"} and data.worker_active(row):
            state["notice"] = (
                "Pause requested. The current attempt will finish first."
                if data.request_pause(path, run_id)
                else "The worker has already stopped."
            )
        return
    if operation not in {"start", "resume"} or page == "experiment":
        return
    provider = event.get("provider")
    if provider not in ("live", "offline"):
        return
    live = provider == "live"
    if live and not provider_ready():
        state["notice"] = "Configure the live inference provider before starting."
        return
    if page == "benchmark" and live and event.get("confirmed") is not True:
        state["notice"] = "Confirm the live allowance estimate before starting."
        return
    if page == "benchmark":
        previous = state.get("process")
        if previous and previous.poll() is None:
            state["notice"] = "A benchmark worker is already running in this session."
            return
    resume = operation == "resume"
    if resume:
        expected_provider = views.selected_provider() if live else "fake"
        if not entry or entry[2] != "current" or entry[1]["provider"] != expected_provider:
            return
        path, row, _ = entry
        if row["status"] != "running" or data.worker_active(row):
            state["notice"] = "This checkpoint is no longer available to resume."
            return
        options = data.decoded(row["metadata_json"]) or {}
    else:
        path = views.benchmark_database(business)
        run_id = f"{'play' if page == 'playground' else 'bench'}_{uuid4().hex[:12]}"
        if page == "playground":
            case = event.get("scenario")
            mode = event.get("mode")
            message = event.get("message")
            cases = {value: key for key, value in data.playground_cases(business).items()}
            if (
                not isinstance(case, str)
                or case not in cases
                or mode not in (*VARIANTS, "both")
                or not isinstance(message, str)
                or len(message) > 1000
            ):
                return
            options = {
                "scenario_ids": [case],
                "variant": None if mode == "both" else mode,
                "message": message,
            }
        else:
            cases = event.get("cases")
            count = event.get("count")
            catalog = {item.id for item in views.benchmark_scenarios(business)}
            if (
                type(count) is not int
                or count not in (1, 5, 10, 20)
                or not isinstance(cases, list)
                or len(cases) != count
                or any(not isinstance(item, str) for item in cases)
                or len(set(cases)) != count
                or not set(cases) <= catalog
            ):
                state["notice"] = "Select exactly the requested number of distinct scenarios."
                return
            options = {"scenario_ids": cases}
    try:
        if page == "benchmark":
            process = data.launch_benchmark(
                business, options["scenario_ids"], run_id, live, resume, count=options.get("count")
            )
            select_run(state, page, run_id, provider)
            state.update(process=process, job=run_id)
        elif live or resume or options["variant"] is None:
            report = views.execute_playground(business, path, live, options, run_id, resume)
            select_run(state, page, run_id, provider)
            if report.get("pause"):
                state["notice"] = "Execution paused. A saved checkpoint can be resumed."
        else:
            scenario = options["scenario_ids"][0]
            if business == views.Business.FINANCIAL:
                result = data.accounting_playground_replay(
                    scenario, options["message"], options["variant"]
                )
                source, path = "offline", business.offline_database
            else:
                case_title = next(
                    title
                    for title, key in data.playground_cases(business).items()
                    if key == scenario
                )
                result = data.conversation(
                    data.DEMO_DB, case_title, options["variant"], options["message"]
                )
                source, path = "fixture", data.DEMO_DB
            select_run(state, page, None, provider)
            state["single"] = (path, result.trace_id, source)
    except Exception as exc:
        state["notice"] = (
            f"Execution stopped ({type(exc).__name__}). Check saved runs before retrying."
        )
