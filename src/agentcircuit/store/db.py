"""Store access and schema initialization."""

from __future__ import annotations

import json
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Any

SCHEMA_VERSION = 1


def connect(database: str | Path = "agentcircuit.db") -> sqlite3.Connection:
    """Open a row-aware SQLite connection with foreign keys enabled."""

    path = str(database)
    if path != ":memory:":
        Path(path).parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=10, isolation_level="DEFERRED")
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA busy_timeout = 10000")
    return connection


class Store:
    """Convenience API for the transactional mock commerce database."""

    def __init__(self, database: str | Path = "agentcircuit.db") -> None:
        self.database = str(database)
        self.connection = connect(database)
        self.initialize()

    def initialize(self) -> None:
        schema = Path(__file__).with_name("schema.sql").read_text(encoding="utf-8")
        self.connection.executescript(schema)
        versions = self.connection.execute("SELECT MAX(version) FROM schema_migrations").fetchone()
        if versions[0] is None:
            self.connection.execute(
                "INSERT INTO schema_migrations(version) VALUES (?)", (SCHEMA_VERSION,)
            )
        elif versions[0] > SCHEMA_VERSION:
            raise RuntimeError(
                f"Database schema {versions[0]} is newer than supported {SCHEMA_VERSION}"
            )
        self.connection.commit()

    @contextmanager
    def transaction(self) -> Iterator[sqlite3.Connection]:
        """Commit a complete operation or roll back all of its changes."""

        try:
            with self.connection:
                yield self.connection
        except Exception:
            raise

    def execute(self, sql: str, parameters: tuple[Any, ...] = ()) -> sqlite3.Cursor:
        return self.connection.execute(sql, parameters)

    def one(self, sql: str, parameters: tuple[Any, ...] = ()) -> dict[str, Any] | None:
        row = self.connection.execute(sql, parameters).fetchone()
        return dict(row) if row else None

    def all(self, sql: str, parameters: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
        return [dict(row) for row in self.connection.execute(sql, parameters).fetchall()]

    def close(self) -> None:
        self.connection.close()

    def snapshot_order(self, order_id: str) -> dict[str, Any] | None:
        row = self.one("SELECT * FROM orders WHERE id = ?", (order_id,))
        if row:
            row["items"] = json.loads(row.pop("items_json"))
        return row
