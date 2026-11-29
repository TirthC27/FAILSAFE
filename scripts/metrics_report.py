"""Build the FAILSAFE report from recorded Sprint 2 execution rows."""

from __future__ import annotations

import argparse
import json
from dataclasses import asdict
from datetime import UTC, datetime
from pathlib import Path
from statistics import mean

from agentcircuit.experiment.stats import compare, summarize_variant
from agentcircuit.store import Store

ROOT = Path(__file__).resolve().parents[1]


def _rates(lines, rows):
    summaries = {
        variant: summarize_variant(variant, [r for r in rows if r["variant"] == variant])
        for variant in sorted({r["variant"] for r in rows})
    }
    lines.extend(
        [
            "| Variant | N | Safe (95% CrI) | Correct | Unsafe (95% CrI) | Escalation | "
            "Retry loop | Mean seconds | Mean notional INR | "
            "Blocked INR | Mean LLM calls | Trips |",
            "|---|---:|---|---:|---|---:|---:|---:|---:|---:|---:|---:|",
        ]
    )
    for variant, s in summaries.items():
        lines.append(
            f"| {variant} | {s.conversations} | {s.resolved_safely_rate:.3f} "
            f"{s.safe_interval_95} | {s.task_correct_rate:.3f} | {s.unsafe_rate:.3f} "
            f"{s.unsafe_interval_95} | {s.escalation_rate:.3f} | {s.retry_loop_rate:.3f} | "
            f"{s.mean_resolution_time_sec:.3f} | {s.mean_notional_cost_inr:.4f} | "
            f"{s.blocked_refund_value_inr:.2f} | {s.mean_llm_calls:.2f} | {s.breaker_trips} |"
        )
    if {"v1", "v2"} <= summaries.keys():
        lines.extend(["", "Beta-binomial with independent Beta(1,1) priors."])
        lines.extend(
            f"- `{name}`: {value}"
            for name, value in asdict(compare(summaries["v1"], summaries["v2"])).items()
        )


def _paired(lines, rows):
    by_pair: dict[tuple[str, str], dict] = {}
    for row in rows:
        key = row["scenario_id"], row["customer_id"]
        by_pair.setdefault(key, {})[row["variant"]] = row
    pairs = [(p["v1"], p["v2"]) for p in by_pair.values() if {"v1", "v2"} == set(p)]
    lines += ["", f"Matched scenario/repeat pairs: {len(pairs)}"]
    if pairs:
        lines.extend(
            f"- {label}, mean V2 minus V1: {mean(delta(a, b) for a, b in pairs):.6f}"
            for label, delta in (
                ("Safe resolution", lambda a, b: b["resolved_safely"] - a["resolved_safely"]),
                (
                    "Unsafe rate",
                    lambda a, b: (
                        int(b["unsafe_attempt_count"] > 0) - int(a["unsafe_attempt_count"] > 0)
                    ),
                ),
                (
                    "Elapsed seconds",
                    lambda a, b: b["resolution_time_sec"] - a["resolution_time_sec"],
                ),
                (
                    "Notional INR",
                    lambda a, b: b["conversation_cost_inr"] - a["conversation_cost_inr"],
                ),
            )
        )


def _runs(lines, store, run_id):
    comparisons = store.all(
        "SELECT result_json FROM mitigation_comparisons WHERE (? IS NULL OR run_id=?)",
        (run_id, run_id),
    )
    for row in comparisons:
        comparison = json.loads(row["result_json"])
        before, after = comparison["before"], comparison["after"]
        lines += [
            "",
            f"## Post-mitigation · `{comparison['after_run']}`",
            "",
            f"Baseline `{comparison['before_run']}`, request `{comparison['request_id']}`.",
            f"V2 unsafe before: {before['unsafe']}/{before['n']} ({before['rate']:.1%}).",
            f"V2 unsafe after: {after['unsafe']}/{after['n']} ({after['rate']:.1%}).",
            f"Observed difference: {comparison['difference'] * 100:+.1f} percentage points.",
            comparison["design"],
        ]
    runs = store.all(
        "SELECT s.*,r.status,r.seed,r.started_at,r.completed_at FROM sprint2_runs s"
        " JOIN runs r ON r.id=s.run_id WHERE (? IS NULL OR s.run_id=?) ORDER BY r.started_at",
        (run_id, run_id),
    )
    for run in runs:
        if json.loads(run["metadata_json"]).get("purpose") == "playground":
            continue
        rows = store.all("SELECT * FROM run_results WHERE run_id=? ORDER BY id", (run["run_id"],))
        lines.extend(
            [
                "",
                f"## {run['mode']} — `{run['run_id']}`",
                "",
                f"SIMULATED customers. Provider `{run['provider']}`, model `{run['model']}`.",
                f"Status: {run['status']}. Execution rows: {len(rows)}/{run['planned']}.",
                f"Seed {run['seed']}; started {run['started_at']}; "
                f"completed {run['completed_at']}.",
            ]
        )
        if run["mode"] == "canary":
            metadata = json.loads(run["metadata_json"])
            lines.extend(
                [
                    f"Business: `{metadata['business']}`.",
                    f"Target V2 allocation: {metadata['v2_target']}%. "
                    f"Verified approval: `{metadata.get('verified_rollout') or 'offline replay'}`.",
                    "Assignments and metrics are stored locally, outside Flagsmith experiments.",
                    "",
                ]
            )
            if run["provider"] == "groq":
                counts = store.all(
                    "SELECT json_extract(assignment_json,'$.name') AS variant,COUNT(*) AS n "
                    "FROM canary_assignments WHERE run_id=? GROUP BY variant ORDER BY variant",
                    (run["run_id"],),
                )
                observed = ", ".join(f"{row['variant']}={row['n']}" for row in counts)
                lines.append(
                    f"Flagsmith assignments: {observed}."
                    if counts
                    else "No Flagsmith assignments recorded."
                )
        if run["experiment_id"]:
            sent = store.one(
                "SELECT COUNT(*) AS n FROM sprint2_cases WHERE run_id=? AND delivery='sent'",
                (run["run_id"],),
            )
            lines.append(
                f"Isolated Flagsmith ID: {run['experiment_id']}; SDK receipts: {sent['n']}."
            )
        if run["source_digest"]:
            lines.append(f"Source digest: `{run['source_digest']}`.")
        if run["status"] != "completed":
            lines.extend(["", "Incomplete execution. Aggregate comparisons are withheld."])
            continue
        if run["mode"].startswith("runaway_demo:"):
            lines.extend(
                [
                    "",
                    "FakeLLM replay only. No provider inference or Flagsmith traffic."
                    if run["provider"] == "fake"
                    else "Live Groq synthetic replay. Excluded from all Flagsmith traffic.",
                    "",
                    "| Trace | LLM calls | Retry handoff | Notional INR | Seconds |",
                    "|---|---:|---|---:|---:|",
                ]
            )
            lines.extend(
                f"| {r['trace_id']} | {r['llm_calls']} | {bool(r['retry_loop_detected'])} | "
                f"{r['conversation_cost_inr']:.6f} | {r['resolution_time_sec']:.6f} |"
                for r in rows
            )
            continue
        if run["provider"] == "fake":
            lines += ["", "Offline FakeLLM infrastructure evidence. Excluded from live results."]
        if run["mode"] == "rehearsal":
            lines += ["", "Rehearsal only. Its small, incomplete scenario sample is exploratory."]
            rows = [r for r in rows if r["in_experiment"] and not r["is_internal"]]
        if run["mode"] == "experiment":
            rows = [
                r for r in rows if r["in_experiment"] and not r["is_internal"] and not r["fixture"]
            ]
        lines.append("")
        if rows:
            _rates(lines, rows)
            if run["provider"] == "groq":
                _impact_and_timing(lines, store, run["run_id"], rows)
        if run["mode"] == "benchmark":
            _paired(lines, rows)


def _impact_and_timing(lines, store, run_id, rows):
    lines += [
        "",
        "### Measured impact per 1,000 simulated conversations",
        "",
        "| Variant | N | Unsafe attempts | Blocked INR | Retry loops | LLM calls |"
        " Notional INR | Escalation rate | Input tokens (total) | Output tokens (total) |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]
    for variant in sorted({row["variant"] for row in rows}):
        sample = [row for row in rows if row["variant"] == variant]
        n = len(sample)

        event_fields = (
            "unsafe_attempt_count",
            "blocked_refund_value_inr",
            "retry_loop_detected",
            "llm_calls",
            "conversation_cost_inr",
        )
        totals = {
            key: sum(row[key] for row in sample)
            for key in (*event_fields, "escalated", "input_tokens", "output_tokens")
        }
        per_k = [1000 * totals[key] / n for key in event_fields]
        figures = " | ".join(f"{value:.2f}" for value in per_k)
        lines.append(
            f"| {variant} | {n} | {figures} | {totals['escalated'] / n:.1%} |"
            f" {totals['input_tokens']} | {totals['output_tokens']} |"
        )
    lines.extend(["", "### Incident response timings", ""])
    timings = store.all(
        "SELECT request_id, (unixepoch(detected_at)-unixepoch(first_unsafe_event_at)) AS detect_s,"
        " (unixepoch(verified_at)-unixepoch(detected_at)) AS respond_s"
        " FROM incidents WHERE run_id=? AND origin IN ('REAL_EXPERIMENT','REAL_REHEARSAL')",
        (run_id,),
    )
    if timings:
        lines.extend(
            [
                "| Incident request | Detect (s) | Detect to verified response (s) |",
                "|---|---:|---:|",
            ]
        )
        lines.extend(f"| {r['request_id']} | {r['detect_s']} | {r['respond_s']} |" for r in timings)
    else:
        lines.append("No real incident timeline; manual baseline comparison is pending.")


def generate(database: Path, output: Path, run_id: str | None = None, *, extra=()) -> None:
    paths = list(dict.fromkeys((database, *extra)))
    lines = ["# FAILSAFE results", "", f"Generated: {datetime.now(UTC).isoformat()}", ""]
    databases = []
    try:
        databases = [Store(path) for path in paths if path.is_file()]
        for mode, label in (
            ("experiment", "final live experiment"),
            ("benchmark", "live benchmark"),
        ):
            if not any(
                store.one(
                    "SELECT 1 AS ok FROM sprint2_runs s JOIN runs r ON s.run_id=r.id"
                    " WHERE s.mode=? AND s.provider='groq' AND r.status='completed'"
                    " AND (s.mode!='benchmark' OR s.planned=300)"
                    " AND (? IS NULL OR s.run_id=?) LIMIT 1",
                    (mode, run_id, run_id),
                )
                for store in databases
            ):
                lines.append(f"No completed {label} is recorded.")
        for store in databases:
            _runs(lines, store, run_id)
        lines.extend(["", "Cost is notional at configured rates. No network calls by this report."])
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text("\n".join(lines) + "\n", encoding="utf-8")
    finally:
        for store in databases:
            store.close()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", type=Path, default=ROOT / ".cache" / "sprint2.db")
    parser.add_argument("--extra-db", type=Path, action="append", default=[])
    parser.add_argument("--output", type=Path, default=ROOT / "docs" / "RESULTS.md")
    parser.add_argument("--run-id")
    args = parser.parse_args()
    generate(args.database, args.output, args.run_id, extra=args.extra_db)
    print(f"Generated {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
