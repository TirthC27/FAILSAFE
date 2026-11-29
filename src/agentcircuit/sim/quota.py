"""Conservative project-wide Groq quota tracking across resumes and processes."""

from __future__ import annotations

import argparse
import json
import sqlite3
from datetime import UTC, datetime
from pathlib import Path
from time import time

from agentcircuit.llm import LLMRequestBudgetExceeded

DAY_SECONDS = 86_400
DAY_REQUESTS = 800
DAY_TOKENS = 160_000
MINUTE_REQUESTS = 24
MINUTE_TOKENS = 6_400


class QuotaLedger:
    """Account for attempts before sending. Failed or unknown requests retain reservations."""

    def __init__(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(path, timeout=10)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.executescript("""
            CREATE TABLE IF NOT EXISTS quota_attempts (
                id INTEGER PRIMARY KEY, at REAL NOT NULL,
                requests INTEGER NOT NULL, tokens INTEGER NOT NULL, source TEXT UNIQUE
            );
            CREATE INDEX IF NOT EXISTS quota_attempts_at ON quota_attempts(at);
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
        return {
            "as_of": datetime.fromtimestamp(timestamp, UTC).isoformat(),
            "requests_remaining_local": max(0, DAY_REQUESTS - requests),
            "tokens_remaining_local": max(0, DAY_TOKENS - tokens),
        }

    def initialized(self) -> bool:
        return (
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

    def close(self) -> None:
        self.db.close()


def feasible_conversations(requests: int, tokens: int) -> int:
    """Use rounded-up Sprint 1 averages with approximately 25% token headroom."""
    return max(0, min(requests // 4, tokens // 2034))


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
    ledger = QuotaLedger(args.ledger)
    try:
        if args.source:
            ledger.seed(args.source, requests=args.observed_requests, tokens=args.observed_tokens)
        snapshot = ledger.available()
        print(
            json.dumps(
                {
                    **snapshot,
                    "initialized": ledger.initialized(),
                    "estimated_conversations": feasible_conversations(
                        int(snapshot["requests_remaining_local"]),
                        int(snapshot["tokens_remaining_local"]),
                    ),
                }
            )
        )
    finally:
        ledger.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
