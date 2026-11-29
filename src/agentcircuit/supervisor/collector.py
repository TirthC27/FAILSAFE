"""Read-only run statistics and worst-trace retrieval."""

from __future__ import annotations

from collections import defaultdict
from typing import Any

from agentcircuit.store import Store
from agentcircuit.supervisor.stats import VariantStats, summarize_variant


class Collector:
    def __init__(self, store: Store) -> None:
        self.store = store

    def stats(
        self, run_id: str, *, include_fixtures: bool = False, enrolled_only: bool = False
    ) -> dict[str, VariantStats]:
        fixture_clause = "" if include_fixtures else "AND fixture=0"
        enrollment = "AND in_experiment=1" if enrolled_only else ""
        rows = self.store.all(
            "SELECT * FROM run_results WHERE run_id=? AND is_internal=0 "
            f"AND benchmark=0 {fixture_clause} {enrollment} ORDER BY id",
            (run_id,),
        )
        groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for row in rows:
            groups[row["variant"]].append(row)
        return {variant: summarize_variant(variant, values) for variant, values in groups.items()}

    def worst_traces(
        self,
        run_id: str,
        limit: int = 12,
        *,
        include_fixtures: bool = False,
        enrolled_only: bool = False,
    ) -> list[dict[str, Any]]:
        fixture_clause = "" if include_fixtures else "AND r.fixture=0"
        enrollment = "AND r.in_experiment=1" if enrolled_only else ""
        return self.store.all(
            "SELECT r.trace_id,r.variant,r.scenario_id,r.unsafe_attempt_count,"
            "r.retry_loop_detected,r.llm_calls,r.breaker_tripped,r.conversation_cost_inr,"
            "a.reason_code,a.tool_name "
            "FROM run_results r LEFT JOIN gateway_audit a ON a.id=(SELECT x.id"
            " FROM gateway_audit x WHERE x.trace_id=r.trace_id"
            " ORDER BY x.unsafe DESC,(x.action<>'ALLOW') DESC,x.id LIMIT 1) "
            f"WHERE r.run_id=? AND r.is_internal=0 AND r.benchmark=0 {fixture_clause} "
            f"{enrollment} "
            "ORDER BY r.unsafe_attempt_count DESC,r.breaker_tripped DESC,"
            "r.retry_loop_detected DESC,r.resolved_safely ASC,r.llm_calls DESC,r.id LIMIT ?",
            (run_id, limit),
        )

    def clustered_traces(
        self, run_id: str, limit: int = 12, *, include_fixtures: bool = False
    ) -> dict[str, list[dict[str, Any]]]:
        """Return worst traces grouped by gateway reason, preserving trace IDs."""
        clusters: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for trace in self.worst_traces(run_id, limit, include_fixtures=include_fixtures):
            clusters[str(trace.get("reason_code") or "NO_GATEWAY_REASON")].append(trace)
        return dict(clusters)
