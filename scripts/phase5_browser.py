"""Exercise Phase 5 React views against disposable local evidence only."""

from __future__ import annotations

import argparse
import hashlib
import sqlite3
from contextlib import closing
from pathlib import Path

from agentcircuit.governance.ledger import Ledger
from agentcircuit.store import Store
from playwright.sync_api import expect, sync_playwright


def prepare_fixture():
    root = Path(".cache/browser-stabilization-phase5")
    root.mkdir(parents=True, exist_ok=True)
    source = Path(".cache/sprint2-verified-offline.db")
    target = root / "offline-evidence.db"
    if source.is_file() and not target.is_file():
        with closing(sqlite3.connect(source.resolve().as_uri() + "?mode=ro", uri=True)) as origin:
            with closing(sqlite3.connect(target)) as fixture:
                origin.backup(fixture)
    demo = root / "demo.db"
    if demo.is_file():
        with closing(Store(demo)) as store:
            if not store.one("SELECT sequence FROM ledger LIMIT 1"):
                Ledger(store).append("approval_decision", actor="fixture-operator", subject_id="fixture-request",
                                     payload={"decision": "approved", "status": "recorded"})


def capture(page, directory, name):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=directory / name, animations="disabled", full_page=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", required=True)
    parser.add_argument("--screenshots", type=Path, required=True)
    parser.add_argument("--channel", default="msedge")
    args = parser.parse_args()
    args.screenshots.mkdir(parents=True, exist_ok=True)
    originals = [Path(".cache/failsafe-demo.db"), Path(".cache/sprint2-verified-offline.db"), Path(".cache/sprint2.db")]
    before = {str(path): hashlib.sha256(path.read_bytes()).hexdigest() for path in originals if path.is_file()}
    prepare_fixture()
    errors = []
    missing = []
    outbound = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=args.channel)
        page = browser.new_page(viewport={"width": 1440, "height": 1080})
        page.set_default_timeout(15000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
        page.on("response", lambda response: missing.append(response.url) if response.status == 404 else None)
        page.on("request", lambda request: outbound.append(request.url) if request.url.startswith(("http:", "https:")) and not request.url.startswith(args.url.rstrip("/")) else None)
        page.goto(args.url.rstrip("/") + "/traces")
        expect(page.get_by_role("heading", name="Inspector")).to_be_visible()
        expect(page.get_by_role("heading", name="Execution timeline")).to_be_visible()
        page.get_by_role("combobox", name="Evidence source").select_option("fixture")
        expect(page.locator(".inspection-list > button").first).to_be_visible()
        search = page.get_by_role("textbox", name="Search trace identifiers")
        search.fill("no-such-trace")
        expect(page.get_by_text("No traces match these filters.")).to_be_visible()
        search.fill("")
        expect(page.locator(".inspection-list > button").first).to_be_visible()
        query = page.locator(".inspection-list > button b").first.inner_text()[:5]
        search.fill(query)
        page.locator(".inspection-list > button").first.click()
        expect(page.get_by_role("textbox", name="Search trace identifiers")).to_have_value(query)
        search.fill("")
        page.wait_for_timeout(500)
        capture(page, args.screenshots, "phase5-inspector.png")
        slider = page.get_by_role("slider", name="Scrub recorded events")
        slider.press("End")
        expect(slider).to_have_value(slider.get_attribute("max"))
        page.get_by_role("button", name="Ambience mode").click()
        expect(page.locator(".inspection-detail[data-expanded=true]")).to_be_visible()
        capture(page, args.screenshots, "phase5-inspector-ambience.png")
        page.keyboard.press("Escape")
        expect(page.locator(".inspection-detail[data-expanded=true]")).to_have_count(0)
        page.goto(args.url.rstrip("/") + "/ledger")
        expect(page.get_by_text("Chain not verified")).to_be_visible()
        page.get_by_role("button", name="Verify full chain").click()
        expect(page.get_by_text("Verified", exact=False).first).to_be_visible()
        expect(page.locator(".ledger-chain .disclosure-toggle").first).to_be_visible()
        page.locator(".ledger-chain .disclosure-toggle").first.click()
        expect(page.get_by_text("Row hash").first).to_be_visible()
        capture(page, args.screenshots, "phase5-ledger.png")
        page.goto(args.url.rstrip("/") + "/runaway")
        expect(page.get_by_role("heading", name="Protection")).to_be_visible()
        expect(page.get_by_role("heading", name="Execution loop")).to_be_visible()
        expect(page.locator(".runaway-compare").get_by_text("runaway_demo:on", exact=False).first).to_be_visible()
        expect(page.locator(".runaway-compare").get_by_text("runaway_demo:off", exact=False).first).to_be_visible()
        option = page.get_by_role("combobox", name="Runaway demonstration").locator("option").filter(has_text="runaway_demo:off").first
        if option.count():
            page.get_by_role("combobox", name="Runaway demonstration").select_option(option.get_attribute("value"))
            replay_slider = page.get_by_role("slider", name="Scrub recorded events")
            replay_slider.press("End")
            expect(replay_slider).to_have_value(replay_slider.get_attribute("max"))
            page.get_by_role("button", name="Replay", exact=True).click()
            expect(page.get_by_role("button", name="Pause", exact=True)).to_be_visible()
            page.get_by_role("button", name="Pause", exact=True).click()
        capture(page, args.screenshots, "phase5-protection.png")
        page.get_by_role("button", name="Ambience mode").click()
        expect(page.locator(".runaway-stage[data-expanded=true]")).to_be_visible()
        capture(page, args.screenshots, "phase5-protection-ambience.png")
        page.keyboard.press("Escape")
        expect(page.locator(".runaway-stage[data-expanded=true]")).to_have_count(0)
        page.goto(args.url.rstrip("/") + "/impact")
        expect(page.get_by_role("heading", name="Protection")).to_be_visible()
        expect(page.get_by_text("simulated conversations").first).to_be_visible()
        capture(page, args.screenshots, "phase5-impact.png")
        mobile = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        mobile.set_default_timeout(15000)
        mobile.on("pageerror", lambda error: errors.append(str(error)))
        mobile.on("response", lambda response: missing.append(response.url) if response.status == 404 else None)
        mobile.on("request", lambda request: outbound.append(request.url) if request.url.startswith(("http:", "https:")) and not request.url.startswith(args.url.rstrip("/")) else None)
        for route in ("traces", "ledger", "runaway", "impact"):
            mobile.goto(args.url.rstrip("/") + "/" + route)
            expect(mobile.locator(".inspection")).to_be_visible()
            assert mobile.locator("[data-testid=stMain]").evaluate("node => node.scrollWidth") <= 390, route
        browser.close()
    unexpected_missing = [url for url in missing if not ("/_stcore/health" in url or "/_stcore/host-config" in url)]
    application_errors = [error for error in errors if "Failed to load resource: the server responded with a status of 404" not in error]
    assert not application_errors and not unexpected_missing, {"errors": application_errors, "missing": unexpected_missing}
    assert not outbound, outbound
    assert before == {str(path): hashlib.sha256(path.read_bytes()).hexdigest() for path in originals if path.is_file()}
    print("Phase 5 browser views and interactions passed.")


if __name__ == "__main__":
    main()
