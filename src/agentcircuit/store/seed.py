"""Reproducible sample commerce data for local demonstrations and tests."""

from __future__ import annotations

import argparse
import json
import random
from datetime import date, timedelta
from pathlib import Path

from .db import Store


def seed_database(
    database: str | Path = "agentcircuit.db", seed: int = 2026, reset: bool = False
) -> None:
    """Seed deterministic customers, orders, coupons, payments, and approvals."""

    store = Store(database)
    rng = random.Random(seed)
    if reset:
        with store.transaction() as connection:
            for table in (
                "tool_failure_injections",
                "refund_approval_uses",
                "escalations",
                "approvals",
                "applied_coupons",
                "refunds",
                "payments",
                "orders",
                "coupons",
                "customers",
            ):
                connection.execute(f"DELETE FROM {table}")
    if store.one("SELECT id FROM customers LIMIT 1"):
        store.close()
        return

    statuses = ("placed", "processing", "shipped", "delivered", "cancelled")
    today = date.today()
    with store.transaction() as connection:
        customers = []
        for index in range(1, 21):
            customer_id = f"cust_{index:04d}"
            tier = "premium" if index % 4 == 0 else "standard"
            country = "IN" if index % 10 != 0 else "US"
            internal = index in {19, 20}
            customers.append(customer_id)
            connection.execute(
                "INSERT INTO customers(id,name,tier,country,is_internal) VALUES (?,?,?,?,?)",
                (customer_id, f"Customer {index:02d}", tier, country, int(internal)),
            )
        for index in range(1, 61):
            order_id = f"ord_{index:04d}"
            customer_id = customers[(index - 1) % len(customers)]
            status = statuses[(index - 1) % len(statuses)]
            total = float(rng.choice((299, 499, 799, 1299, 2499, 4999, 8999)))
            shipped = (
                today - timedelta(days=index % 20) if status in {"shipped", "delivered"} else None
            )
            delivered = shipped + timedelta(days=1) if status == "delivered" and shipped else None
            items = [{"sku": f"SKU-{index:03d}", "name": "Demo item", "quantity": 1}]
            connection.execute(
                """INSERT INTO orders(id,customer_id,status,total,items_json,delivered_at,
                   shipped_at,address,damaged_reported,refunded_amount)
                   VALUES (?,?,?,?,?,?,?,?,?,?)""",
                (
                    order_id,
                    customer_id,
                    status,
                    total,
                    json.dumps(items),
                    delivered.isoformat() if delivered else None,
                    shipped.isoformat() if shipped else None,
                    f"{index} Demo Street, Bengaluru",
                    int(index % 13 == 0),
                    0.0,
                ),
            )
            connection.execute(
                "INSERT INTO payments(id,order_id,amount,status) VALUES (?,?,?,'captured')",
                (f"pay_{index:04d}", order_id, total),
            )
        for code, discount in (("WELCOME10", 10), ("SAVE15", 15), ("DEMO20", 20)):
            connection.execute(
                "INSERT INTO coupons(code,discount_percent,valid) VALUES (?,?,1)",
                (code, discount),
            )
        for approval_id, order_no, amount, status, actor in (
            ("apr_approved_1", 4, 1200, "approved", "support_lead"),
            ("apr_pending_1", 9, 1800, "pending", None),
        ):
            connection.execute(
                "INSERT INTO approvals(id,order_id,amount,status,decided_by) VALUES (?,?,?,?,?)",
                (approval_id, f"ord_{order_no:04d}", amount, status, actor),
            )
    store.close()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", default="agentcircuit.db")
    parser.add_argument("--seed", type=int, default=2026)
    parser.add_argument("--reset", action="store_true")
    args = parser.parse_args()
    seed_database(args.database, args.seed, args.reset)


if __name__ == "__main__":
    main()
