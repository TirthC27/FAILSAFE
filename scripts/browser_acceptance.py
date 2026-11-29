"""Browser acceptance for FAILSAFE. Run against a local, fresh FIXTURE database."""

from __future__ import annotations

import argparse
import json
import re
import sqlite3
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def check(url: str, database: Path, screenshots: Path | None, channel: str | None):
    expect.set_options(timeout=20000)
    if urlsplit(url).hostname not in {"127.0.0.1", "localhost"}:
        raise ValueError("Browser checks must target the local fixture server")
    with sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True) as db:
        targets = {
            json.loads(state)["enabled"]: request
            for request, state, status in db.execute(
                "SELECT id,proposed_state_json,status FROM change_requests "
                "WHERE action_type='DASHBOARD_FIXTURE'"
            )
            if status == "pending"
        }
    if set(targets) != {True, False}:
        raise ValueError("Prepare a fresh demo fixture before running the browser check")
    with sync_playwright() as tools:
        browser = tools.chromium.launch(channel=channel)
        page = browser.new_page(viewport={"width": 1440, "height": 1080}, device_scale_factor=1)
        page.set_default_timeout(18000)
        page.goto(url, wait_until="domcontentloaded")

        def go(title):
            page.get_by_test_id("stSidebar").get_by_role("link", name=title, exact=True).click()
            heading = "FAILSAFE" if title == "Overview" else title
            expect(page.get_by_role("heading", name=heading, exact=True)).to_be_visible()
            expect(page.get_by_test_id("stException")).to_have_count(0)

        def capture(name):
            if screenshots:
                screenshots.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=screenshots / f"{name}.png", animations="disabled")

        expect(page.get_by_role("heading", name="FAILSAFE", exact=True)).to_be_visible()
        expect(page.get_by_text("Evidence status", exact=True)).to_be_visible()
        capture("overview")
        go("Playground")
        page.get_by_text("Offline FakeLLM replay", exact=True).click()
        page.get_by_role("button", name="Run conversation").click()
        expect(page.get_by_text("BLOCK · REFUND_NOT_VERIFIED", exact=True)).to_be_visible()
        expect(page.get_by_role("heading", name="Execution snapshot")).to_be_visible()
        capture("playground")
        go("Traces")
        expect(page.get_by_text("BLOCK · REFUND_NOT_VERIFIED", exact=True)).to_be_visible()
        go("Supervisor")
        expect(page.get_by_text("Isolated approval workflow", exact=True)).to_be_visible()
        go("Approvals")

        def card(request):
            return page.locator(f".st-key-approval_{request}")

        def decision(request, button):
            panel = card(request)
            panel.get_by_label("Approver name").fill("Browser Fixture Operator")
            panel.get_by_label("Decision reason").fill("Isolated browser acceptance")
            confirm = panel.get_by_role("checkbox", name="I reviewed this exact fixture diff")
            confirm.press("Space")
            expect(confirm).to_be_checked()
            panel.get_by_role("button", name=button, exact=True).click()

        capture("approvals")
        decision(targets[True], "Reject fixture")
        expect(
            page.get_by_role("heading", name=re.compile(targets[True] + ".*rejected"))
        ).to_be_visible()
        expect(page.get_by_text("Enabled", exact=True).first).to_be_visible()
        decision(targets[False], "Approve fixture")
        expect(
            page.get_by_role("heading", name=re.compile(targets[False] + ".*approved"))
        ).to_be_visible()
        card(targets[False]).get_by_role("button", name="Execute approved fixture").click()
        expect(
            page.get_by_role("heading", name=re.compile(targets[False] + ".*applied"))
        ).to_be_visible()
        expect(page.get_by_text("Disabled", exact=True).first).to_be_visible()
        go("Ledger")
        page.get_by_role("button", name="Verify ledger").click()
        expect(page.get_by_text(re.compile("Ledger verified"))).to_be_visible()
        capture("ledger")
        go("Experiment")
        expect(page.get_by_text(re.compile("Final rollout 1640 is a draft"))).to_be_visible()
        capture("experiment")
        for name in ("Flags", "Run Control", "Benchmark", "Impact", "Runaway protection"):
            go(name)
            if name == "Run Control":
                page.get_by_text("Offline FakeLLM replay", exact=True).click()
                page.get_by_role("button", name="Run offline simulation").click()
                expect(page.get_by_text("delivery_confirmed", exact=False).first).to_be_visible()
        browser.close()
    with sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True) as db:
        events = {
            r: [
                row[0]
                for row in db.execute(
                    "SELECT event_type FROM ledger WHERE subject_id=? ORDER BY sequence", (r,)
                )
            ]
            for r in targets.values()
        }
        assert events[targets[True]] == ["proposal_created", "rejected"]
        assert events[targets[False]] == [
            "proposal_created",
            "approved",
            "execution_started",
            "applied",
            "verified",
        ]
        assert db.execute("SELECT enabled FROM demo_flag_states").fetchone() == (0,)
    return {"pages": 12, "requests": targets, "ledger": events, "fixture_flag_enabled": False}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8515")
    parser.add_argument("--database", type=Path, required=True)
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("--channel", help="For example msedge on Windows")
    args = parser.parse_args()
    print(json.dumps(check(args.url, args.database, args.screenshots, args.channel)))


if __name__ == "__main__":
    main()
