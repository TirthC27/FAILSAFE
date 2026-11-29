"""Conservative provider quota tracking across resumes and processes."""

from __future__ import annotations

import argparse
import json
import re
import sqlite3
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from time import time

from agentcircuit.config import project_value
from agentcircuit.llm import GROQ_BASE_URL, LLMRequestBudgetExceeded, live_provider

DAY_SECONDS = 86_400
DAY_REQUESTS = 800
DAY_TOKENS = 160_000
MINUTE_REQUESTS = 24
MINUTE_TOKENS = 6_400


def _reset_seconds(raw: str) -> float:
    if re.fullmatch(r"(?:\d+(?:\.\d+)?[hms])+", raw or "") is None:
        return 0
    units = {"h": 3600, "m": 60, "s": 1}
    return sum(float(n) * units[unit] for n, unit in re.findall(r"(\d+(?:\.\d+)?)([hms])", raw))


class QuotaLedger:
    """Account for attempts before sending. Failed or unknown requests retain reservations."""

    @staticmethod
    def provider_path(path: Path, provider: str) -> Path:
        return path.with_name(f"{path.stem}-100milionseek{path.suffix}") if (
            provider == "100milionseek"
        ) else path

    def __init__(
        self, path: Path, *, reserve_requests: int = 0, reserve_tokens: int = 0,
        provider: str = "groq",
    ) -> None:
        self.provider = provider
        path = self.provider_path(path, provider)
        path.parent.mkdir(parents=True, exist_ok=True)
        self.path = path
        self.reserve_requests = reserve_requests
        self.reserve_tokens = reserve_tokens
        self.scope = (
            "project-100milionseek" if provider == "100milionseek"
            else project_value("FAILSAFE_GROQ_QUOTA_SCOPE", "project-groq")
        )
        self.db = sqlite3.connect(path, timeout=10)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.executescript("""
            CREATE TABLE IF NOT EXISTS quota_attempts (
                id INTEGER PRIMARY KEY, at REAL NOT NULL,
                requests INTEGER NOT NULL, tokens INTEGER NOT NULL, source TEXT UNIQUE
            );
            CREATE INDEX IF NOT EXISTS quota_attempts_at ON quota_attempts(at);
            CREATE TABLE IF NOT EXISTS quota_provider_windows (
                scope TEXT PRIMARY KEY, ticket INTEGER NOT NULL, observed_at REAL NOT NULL,
                headers_json TEXT NOT NULL
            );
        """)

    def seed(self, source: str, *, requests: int, tokens: int, at: float | None = None) -> None:
        if requests < 0 or tokens < 0 or not source:
            raise ValueError("Observed usage must be nonnegative and have a source")
        with self.db:
            self.db.execute(
                "INSERT OR IGNORE INTO quota_attempts(at,requests,tokens,source) VALUES(?,?,?,?)",
                (time() if at is None else at, requests, tokens, source),
            )

    def available(self, now: float | None = None) -> dict[str, int | str]:
        timestamp = time() if now is None else now
        requests, tokens = self.db.execute(
            "SELECT COALESCE(SUM(requests),0),COALESCE(SUM(tokens),0)"
            " FROM quota_attempts WHERE at>?",
            (timestamp - DAY_SECONDS,),
        ).fetchone()
        limit = max(0, DAY_REQUESTS - requests - self.reserve_requests)
        report = self.provider_windows(timestamp)
        if remaining := report.get("daily_requests"):
            limit = min(limit, max(0, remaining["remaining"] - self.reserve_requests))
        tokens_left = max(0, DAY_TOKENS - tokens - self.reserve_tokens)
        if daily_tokens := report.get("daily_tokens"):
            tokens_left = min(tokens_left, max(0, daily_tokens["remaining"] - self.reserve_tokens))
        return {
            "as_of": datetime.fromtimestamp(timestamp, UTC).isoformat(),
            "requests_remaining_local": limit,
            "tokens_remaining_local": tokens_left,
            "tracked_requests_24h": requests,
            "tracked_tokens_24h": tokens,
        }

    def observe_headers(self, ticket: int, headers) -> None:
        safe = {
            key: str(value)
            for key, value in headers.items()
            if re.fullmatch(r"x-ratelimit-(limit|remaining|reset)-(tokens|requests)", key)
            and re.fullmatch(r"[0-9.hms]+", str(value))
        }
        if self.provider == "100milionseek":
            safe = {
                name: str(headers[name])
                for name in ("x-quota-limit", "x-quota-remaining", "x-quota-reset")
                if name in headers
            }
        if safe:
            with self.db:
                self.db.execute(
                    "INSERT INTO quota_provider_windows VALUES(?,?,?,?) "
                    "ON CONFLICT(scope) DO UPDATE SET ticket=excluded.ticket, "
                    "observed_at=excluded.observed_at,headers_json=excluded.headers_json "
                    "WHERE excluded.ticket>=quota_provider_windows.ticket",
                    (self.scope, ticket, time(), json.dumps(safe)),
                )

    def provider_windows(self, now=None):
        now = time() if now is None else now
        row = self.db.execute(
            "SELECT ticket,observed_at,headers_json FROM quota_provider_windows WHERE scope=?",
            (self.scope,),
        ).fetchone()
        if not row:
            return {}
        ticket, observed, raw = row
        headers = json.loads(raw)
        later = self.db.execute(
            "SELECT COALESCE(SUM(requests),0), COALESCE(SUM(tokens),0) FROM quota_attempts "
            "WHERE id>? AND source IS NULL",
            (ticket,),
        ).fetchone()
        windows = {"observed_at": datetime.fromtimestamp(observed, UTC).isoformat()}
        if self.provider == "100milionseek":
            raw_limit = headers.get("x-quota-limit", "")
            raw_remaining = headers.get("x-quota-remaining", "")
            try:
                reset = datetime.fromisoformat(headers.get("x-quota-reset", "")).timestamp()
            except (ValueError, OverflowError, OSError):
                reset = 0
            if raw_limit.isdigit():
                windows["daily_tokens_limit"] = int(raw_limit)
            if raw_remaining.isdigit() and observed <= now < reset:
                windows["daily_tokens"] = {
                    "remaining": max(0, int(raw_remaining) - later[1]),
                    "limit": windows.get("daily_tokens_limit"),
                }
            return windows
        for suffix, name, used in (
            ("requests", "daily_requests", later[0]),
            ("tokens", "minute_tokens", later[1]),
        ):
            prefix = "x-ratelimit-"
            limit = headers.get(f"{prefix}limit-{suffix}", "")
            left = headers.get(f"{prefix}remaining-{suffix}", "")
            reset = _reset_seconds(headers.get(f"{prefix}reset-{suffix}", ""))
            if limit.isdigit():
                windows[f"{name}_limit"] = int(limit)
            if left.isdigit() and 0 <= now - observed < reset:
                windows[name] = {
                    "remaining": max(0, int(left) - used),
                    "limit": windows.get(f"{name}_limit"),
                }
        return windows

    def initialized(self) -> bool:
        # The free-only endpoint reports its remaining quota on the first bounded request.
        return self.provider == "100milionseek" or (
            self.db.execute(
                "SELECT 1 FROM quota_attempts WHERE source IS NOT NULL LIMIT 1"
            ).fetchone()
            is not None
        )

    def reserve(self, estimated_tokens: int) -> int:
        with self.db:
            self.db.execute("BEGIN IMMEDIATE")
            now = time()
            limits = self.available(now)
            if (
                int(limits["requests_remaining_local"]) < 1
                or int(limits["tokens_remaining_local"]) < estimated_tokens
            ):
                raise LLMRequestBudgetExceeded("Persistent daily budget reached. Resume later.")
            minute_requests, minute_tokens = self.db.execute(
                "SELECT COALESCE(SUM(requests),0),COALESCE(SUM(tokens),0)"
                " FROM quota_attempts WHERE at>? AND source IS NULL",
                (now - 60,),
            ).fetchone()
            if (
                minute_requests >= MINUTE_REQUESTS
                or minute_tokens + estimated_tokens > MINUTE_TOKENS
            ):
                raise LLMRequestBudgetExceeded("Shared minute budget reached. Resume later.")
            minute = self.provider_windows(now).get("minute_tokens")
            if minute and minute["remaining"] < estimated_tokens:
                raise LLMRequestBudgetExceeded("Groq minute token window reached. Resume later.")
            row = self.db.execute(
                "INSERT INTO quota_attempts(at,requests,tokens) VALUES(?,1,?)",
                (now, estimated_tokens),
            )
            return int(row.lastrowid)

    def record(self, ticket: int, actual_tokens: int) -> None:
        with self.db:
            self.db.execute(
                "UPDATE quota_attempts SET tokens=? WHERE id=?", (actual_tokens, ticket)
            )

    @contextmanager
    def execution_slot(self):
        """File-backed concurrency limit across participating processes."""
        gate = sqlite3.connect(self.path.with_name(self.path.name + ".gate.db"), timeout=0)
        try:
            try:
                gate.execute("BEGIN IMMEDIATE")
            except sqlite3.OperationalError as exc:
                if "locked" not in str(exc):
                    raise
                raise LLMRequestBudgetExceeded(
                    "Another live inference request is in flight"
                ) from None
            yield
        finally:
            gate.close()

    def close(self) -> None:
        self.db.close()


def planning_tokens(provider: str) -> int:
    # Groq uses Sprint 1 averages with headroom. DeepSeek has a larger output cap.
    return 4500 if provider == "100milionseek" else 2034


def feasible_conversations(requests: int, tokens: int, *, provider: str = "groq") -> int:
    return max(0, min(requests // 4, tokens // planning_tokens(provider)))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ledger", type=Path, default=Path(".cache/sprint2-quota.db"))
    parser.add_argument("--source", help="Unique label for an operator-verified usage observation")
    parser.add_argument("--observed-requests", type=int)
    parser.add_argument("--observed-tokens", type=int)
    args = parser.parse_args()
    observation = args.source, args.observed_requests, args.observed_tokens
    if any(x is not None for x in observation) and (not args.source or None in observation):
        parser.error("provide the source and both observed usage counts")
    ledger = QuotaLedger(
        args.ledger, provider=live_provider(project_value("LLM_BASE_URL", GROQ_BASE_URL))
    )
    try:
        if args.source:
            ledger.seed(args.source, requests=args.observed_requests, tokens=args.observed_tokens)
        snapshot = ledger.available()
        print(
            json.dumps(
                {
                    **snapshot,
                    "initialized": ledger.initialized(),
                    "provider_windows": ledger.provider_windows(),
                    "estimated_conversations": feasible_conversations(
                        int(snapshot["requests_remaining_local"]),
                        int(snapshot["tokens_remaining_local"]),
                        provider=ledger.provider,
                    ),
                }
            )
        )
    finally:
        ledger.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
