"""Run local Phase 2 browser checks without starting an agent or a remote operation."""

from __future__ import annotations

import argparse
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from dashboard import overview
from dashboard.views import Business
from scripts.design_lab_browser import monitor

LEGACY_EXPERIMENT_WARNING = (
    "warning: WARN Scale bindings are currently only supported for scales with unbinned, "
    "continuous domains."
)


def desktop(page, url, screenshots):
    requests = []
    outbound_frames = []
    page.on("request", lambda request: requests.append(request.url))
    page.on("websocket", lambda ws: ws.on("framesent", lambda _: outbound_frames.append(None)))
    page.goto(url)
    expect(page.get_by_role("heading", name="Overview.")).to_be_visible()
    expect(page.locator('[data-testid="stHeader"]')).to_be_hidden()
    expect(page.locator(".shell-rail")).to_be_visible()
    expected = overview.snapshot(Business.ECOMMERCE)
    columns = page.locator(".metric-column")
    assert columns.count() == 6
    values = expected["metrics"]

    def amount(value, precision=0, prefix="", suffix=""):
        if value is None:
            return "—"
        digits = f"{value:,.{precision}f}"
        if suffix:
            digits = digits.rstrip("0").rstrip(".")
        return f"{prefix}{digits}{suffix}"

    samples = [
        amount(values["conversations"]),
        amount(values["safeRate"], 2, suffix="%"),
        amount(values["unsafe"]),
        amount(values["blocked"]),
        amount(values["tokens"]),
        amount(values["cost"], 2, prefix="₹"),
    ]
    for index, text in enumerate(samples):
        metric = columns.nth(index).locator(".metric-unknown, .animated-number .sr-only")
        expect(metric).to_have_text(text)
    expect(page.get_by_role("combobox", name="Evidence source")).to_have_value(expected["source"])
    if expected["allocation"]["applied"] is None:
        expect(page.get_by_text("Applied allocation unavailable", exact=True)).to_be_visible()
    else:
        expect(page.get_by_text("Verified read-back · historical", exact=True)).to_be_visible()

    page.evaluate("document.fonts.ready")
    page.get_by_role("button", name="Collapse sidebar").wait_for()
    page.wait_for_timeout(600)
    if screenshots:
        page.set_viewport_size({"width": 1440, "height": 1740})
        page.screenshot(path=screenshots / "phase2-overview-desktop.png", animations="disabled")
        page.set_viewport_size({"width": 1440, "height": 1024})

    frame_count, request_count = len(outbound_frames), len(requests)
    page.get_by_role("radio", name="Proposed", exact=True).check()
    if proposal := expected["allocation"]["proposed"]:
        expect(page.locator(".allocation-label")).to_contain_text(proposal["status"])
    else:
        expect(page.locator(".allocation-label")).to_contain_text("No pending or approved proposal")
    page.get_by_role("radio", name="Preview", exact=True).check()
    slider = page.get_by_role("slider", name="Preview V2 share")
    slider.press("End")
    expect(slider).to_have_value("100")
    expect(page.get_by_text("Simulated · local preview", exact=True)).to_be_visible()
    page.get_by_role("button", name="Inspect rollout").click()
    expect(page.get_by_text(expected["allocation"]["flag"], exact=True)).to_be_visible()
    first_metric = columns.first.get_by_role("button")
    first_metric.click()
    expect(first_metric).to_have_attribute("aria-expanded", "true")

    page.get_by_role("button", name="Blocked", exact=True).click()
    expect(page.locator(".pipeline-evidence strong")).to_have_text("Blocked")
    expect(page.get_by_role("button", name="Business Tools")).to_have_attribute(
        "data-tool-route", "BLOCK"
    )
    page.get_by_role("button", name="Approval required", exact=True).click()
    expect(page.locator(".pipeline-evidence strong")).to_have_text("Approval required")
    page.get_by_role("button", name="Flagsmith").click()
    expect(page.locator(".pipeline-evidence strong")).to_have_text("Flagsmith control layer")
    page.get_by_role("button", name="Allowed", exact=True).click()
    expect(page.locator(".pipeline-evidence strong")).to_have_text("Allowed")
    page.get_by_role("radio", name="Safety interventions").check()
    activity = page.locator(".activity-list")
    if expected["safety"]:
        expect(activity.locator(".disclosure-toggle")).to_have_count(len(expected["safety"]))
        activity.locator(".disclosure-toggle").first.click()
        expect(activity.get_by_role("link", name="Open trace in Inspector")).to_be_visible()
    page.get_by_role("radio", name="Governance").check()
    if expected["governance"]:
        expect(activity.locator(".disclosure-toggle")).to_have_count(len(expected["governance"]))
    else:
        expect(page.get_by_text("No governance recorded here.")).to_be_visible()
    page.get_by_role("radio", name="Executions", exact=True).check()

    page.get_by_role("button", name="Ambience mode").click()
    dialog = page.get_by_role("dialog", name="Safety execution pipeline")
    expect(dialog).to_be_visible()
    expect(page.get_by_role("navigation", name="Primary navigation")).to_be_hidden()
    expect(dialog.get_by_text(expected["provenance"], exact=True)).to_be_visible()
    dialog.get_by_role("button", name="Exit ambience").focus()
    page.wait_for_function(
        """node => {
            const {x, y, width, height} = node.getBoundingClientRect();
            return Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(width - innerWidth) < 1
                && Math.abs(height - innerHeight) < 1;
        }""",
        arg=dialog.element_handle(),
    )
    bounds = dialog.bounding_box()
    assert bounds and abs(bounds["width"] - 1440) < 1
    if screenshots:
        page.screenshot(path=screenshots / "phase2-ambience-desktop.png", animations="disabled")
    page.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    expect(page.get_by_role("button", name="Ambience mode")).to_be_focused()

    page.get_by_role("button", name="Collapse sidebar").click()
    expect(page.get_by_role("button", name="Expand sidebar")).to_be_visible()
    page.keyboard.press("Control+k")
    command = page.get_by_role("dialog", name="Command menu")
    expect(command).to_be_visible()
    search = command.get_by_role("combobox")
    expect(search).to_be_focused()
    search.fill("Control Plane")
    expect(command.get_by_role("option")).to_have_count(2)
    search.press("ArrowDown")
    expect(command.get_by_role("option", selected=True)).to_contain_text("Run Control")
    page.keyboard.press("Escape")
    expect(command).to_have_count(0)
    page.wait_for_timeout(500)
    assert len(outbound_frames) == frame_count, outbound_frames[frame_count:]
    assert len(requests) == request_count, requests[request_count:]

    evidence = page.get_by_role("combobox", name="Evidence source")
    alternative = next(
        item["id"] for item in expected["sources"] if item["id"] != expected["source"]
    )
    mount = page.locator(".st-key-failsafe_console .failsafe-root").element_handle()
    footer = page.locator(".overview-footer")
    snapshot_text = footer.inner_text()
    page.get_by_role("button", name="Refresh evidence").click()
    expect(footer).not_to_have_text(snapshot_text, use_inner_text=True)
    expect(slider).to_have_value("100")
    evidence.select_option(alternative)
    expect(evidence).to_have_value(alternative)
    label = next(item["label"] for item in expected["sources"] if item["id"] == alternative)
    expect(page.locator(".pipeline-context")).to_contain_text(label)
    expect(slider).to_have_value("100")
    expect(first_metric).to_have_attribute("aria-expanded", "true")
    expect(page.get_by_role("button", name="Expand sidebar")).to_be_visible()
    assert mount and mount.evaluate("(node) => node.isConnected")
    assert len(outbound_frames) > frame_count

    page.get_by_role("button", name="Expand sidebar").click()
    business = page.get_by_role("combobox", name="Business environment")
    business.select_option("financial")
    expect(page).to_have_url(re.compile(r"business=financial"))
    expect(page.locator(".pipeline-context")).to_contain_text("Financial services")
    expect(evidence.locator("option")).to_have_count(2)
    expect(first_metric).to_have_attribute("aria-expanded", "true")
    business.select_option("ecommerce")
    expect(page).to_have_url(re.compile(r"business=ecommerce"))
    expect(page.locator(".pipeline-context")).to_contain_text("E-commerce")

    evidence.select_option(expected["source"])
    default_source = next(
        item["label"] for item in expected["sources"] if item["id"] == expected["source"]
    )
    expect(page.locator(".pipeline-context")).to_contain_text(default_source)
    expect(page.get_by_role("radio", name="Executions", exact=True)).to_be_checked()
    if expected["executions"]:
        row = page.locator(".activity-list .disclosure-toggle").first
        row.click()
        trace = expected["executions"][0]["id"]
        link = page.get_by_role("link", name="Open trace in Inspector")
        expect(link).to_have_attribute("href", re.compile(r"source=" + expected["source"]))
        link.click()
        expect(page.get_by_role("heading", name="Traces", exact=True)).to_be_visible()
        assert trace in page.url
        expect(page.get_by_role("combobox", name="Trace ID")).to_have_value(trace)
        page.get_by_role("link", name="Overview", exact=True).click()

    offline = overview.snapshot(Business.ECOMMERCE, "offline-evidence")
    if offline["governance"]:
        evidence.select_option("offline-evidence")
        expect(page.locator(".pipeline-context")).to_contain_text("Offline execution evidence")
        page.get_by_role("radio", name="Governance").check()
        activity.locator(".disclosure-toggle").first.click()
        activity.get_by_role("link", name="Open source ledger").click()
        expect(page.get_by_role("heading", name="Ledger", exact=True)).to_be_visible()
        expect(page.get_by_role("combobox", name="Ledger source")).to_have_value(
            "Offline execution evidence"
        )
        page.get_by_role("link", name="Overview", exact=True).click()

    expect(page.get_by_role("heading", name="Overview.")).to_be_visible()
    page.keyboard.press("Control+k")
    page.get_by_role("combobox", name="Search destinations").fill("Design Lab")
    page.keyboard.press("Enter")
    expect(page.get_by_role("heading", name="Design Lab.")).to_be_visible()
    expect(page.get_by_role("dialog", name="Command menu")).to_have_count(0)
    expect(page.get_by_role("button", name="Ambience mode")).to_have_count(0)
    page.get_by_role("link", name="Overview", exact=True).click()
    expect(page.get_by_role("heading", name="Overview.")).to_be_visible()


def legacy(page):
    nav = page.get_by_role("navigation", name="Primary navigation")
    expect(nav.locator(".nav-primary")).to_have_count(8)
    nav.get_by_role("link", name="Evaluation", exact=True).click()
    expect(page.get_by_role("heading", name="Paired benchmark", exact=True)).to_be_visible()
    nav.get_by_role("link", name="Experiment", exact=True).click()
    expect(page.get_by_role("heading", name="Experiment evidence", exact=True)).to_be_visible()
    destinations = [
        ("Playground", "Playground."),
        ("Benchmark", "Paired benchmark"),
        ("Experiment", "Experiment evidence"),
        ("Impact", "Impact"),
        ("Flags", "Flags"),
        ("Run Control", "Run Control"),
        ("Supervisor", "Supervisor"),
        ("Approvals", "Approvals"),
        ("Traces", "Traces"),
        ("Ledger", "Ledger"),
        ("Runaway protection", "Runaway protection"),
    ]
    for label, heading in destinations:
        page.get_by_role("button", name="Open command menu").click()
        page.get_by_role("combobox", name="Search destinations").fill(label)
        page.get_by_role("option", name=re.compile(rf"^{re.escape(label)}(?:\s|$)")).click()
        expect(page.get_by_role("heading", name=heading, exact=True)).to_be_visible()
        expect(page.get_by_role("button", name="Ambience mode")).to_have_count(0)
        expect(page.get_by_test_id("stException")).to_have_count(0)


def mobile(page, url):
    page.goto(url)
    expect(page.get_by_role("heading", name="Overview.")).to_be_visible()
    assert page.evaluate("document.querySelector('[data-testid=stMain]').scrollWidth") <= 390
    page.get_by_role("button", name="Open navigation").click()
    expect(page.get_by_role("link", name="Protection", exact=True)).to_be_visible()
    expect(page.get_by_role("button", name="Close navigation")).to_be_focused()
    page.keyboard.press("Escape")
    expect(page.get_by_role("button", name="Open navigation")).to_be_focused()
    expect(page.get_by_role("link", name="Protection", exact=True)).to_be_hidden()
    page.get_by_role("button", name="Ambience mode").click()
    dialog = page.get_by_role("dialog", name="Safety execution pipeline")
    expect(dialog).to_be_visible()
    assert dialog.evaluate("(node) => node.scrollWidth === node.clientWidth")
    assert dialog.evaluate("(node) => getComputedStyle(node).transform") == "none"
    page.keyboard.press("Escape")
    expect(page.get_by_role("button", name="Ambience mode")).to_be_focused()
    expect(page.get_by_test_id("stException")).to_have_count(0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8501")
    parser.add_argument("--channel")
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument(
        "--legacy", action="store_true", help="Use with disposable local databases."
    )
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    issues = []
    mobile_issues = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=args.channel)
        page = browser.new_page(viewport={"width": 1440, "height": 1024}, color_scheme="dark")
        page.set_default_timeout(8000)
        monitor(page, args.url, issues)
        desktop(page, args.url, args.screenshots)
        assert not issues, issues
        if args.legacy:
            legacy(page)
        phone = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        phone.set_default_timeout(8000)
        monitor(phone, args.url, mobile_issues)
        mobile(phone, args.url)
        browser.close()
    if args.legacy:
        issues = [issue for issue in issues if issue != LEGACY_EXPERIMENT_WARNING]
    assert not issues, issues
    assert not mobile_issues, mobile_issues
    print("Desktop and reduced-motion mobile checks passed. No new browser warnings or errors.")


if __name__ == "__main__":
    main()
