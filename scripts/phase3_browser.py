"""Verify Phase 3 in Chromium against an isolated local workspace."""

from __future__ import annotations

import argparse
import re
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import expect, sync_playwright

from scripts.design_lab_browser import monitor


def capture(page, directory, filename):
    if directory:
        page.evaluate("document.fonts.ready")
        page.locator('[data-testid="stMain"]').evaluate("(element) => { element.scrollTop = 0; }")
        page.screenshot(path=directory / filename, animations="disabled")


def playground(page, base, screenshots, frames):
    page.goto(f"{base}/playground?play_provider=fake")
    expect(page.get_by_role("heading", name="Playground.")).to_be_visible()
    page.get_by_role("radio", name="Offline replay", exact=True).check()
    message = page.get_by_role("textbox", name="Customer message")
    message.fill("Please check the refund for order {id}.")
    for arm in ("V1", "V2"):
        page.get_by_role("radio", name=arm, exact=True).check()
        page.get_by_role("button", name="Run conversation", exact=True).click()
        trace = page.locator(".trace-column")
        expect(trace.locator(".version-mark")).to_have_text(arm, timeout=15000)
        expect(trace.locator(".trace-response p")).not_to_be_empty()
        expect(trace.locator(".trace-event[data-outcome='BLOCK']").first).to_be_visible()
        expect(message).to_have_value("Please check the refund for order {id}.")
    capture(page, screenshots, "phase3-playground-desktop.png")

    page.get_by_role("radio", name="Compare both", exact=True).check()
    page.get_by_role("combobox", name="Customer scenario").select_option("small-refund-01")
    message.fill("")
    page.get_by_role("button", name="Run conversation", exact=True).click()
    expect(page.get_by_role("heading", name="Paired execution")).to_be_visible()
    expect(page.locator(".trace-column")).to_have_count(2, timeout=15000)
    expect(page.locator(".trace-column .trace-response")).to_have_count(2, timeout=15000)
    expect(page.get_by_role("checkbox", name="Sync scrolling")).to_be_checked()
    saved_id = parse_qs(urlparse(page.url).query)["play_run"][0]
    capture(page, screenshots, "phase3-comparison-desktop.png")
    outgoing = len(frames)
    v1 = page.locator(".trace-column").first
    gateway = v1.get_by_role("button", name="Policy gateway", exact=True)
    gateway.click()
    expect(gateway).to_have_attribute("aria-pressed", "true")
    expect(v1.locator(".trace-event[data-outcome='ALLOW']").first).to_be_visible()
    gateway.click()
    page.get_by_role("button", name="Compare behavior", exact=False).click()
    expect(page.get_by_text("V2 minus V1 tokens", exact=True)).to_be_visible()
    page.get_by_role("button", name="Ambience mode", exact=True).click()
    dialog = page.get_by_role("dialog", name="Paired execution")
    expect(dialog).to_be_visible()
    expect(page.get_by_role("navigation", name="Primary navigation")).to_be_hidden()
    dialog.get_by_role("button", name="Replay trace").click()
    expect(dialog.get_by_text(re.compile("Recorded replay · Step"))).to_be_visible()
    expect(dialog.locator('.trace-event[data-playing="true"]').first).to_be_visible()
    page.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    expect(page.get_by_role("button", name="Ambience mode")).to_be_focused()
    assert len(frames) == outgoing
    for column in page.locator(".trace-column").all():
        column.get_by_role("button", name="Safety and usage").click()
    first, second = page.locator(".trace-scroll").all()
    for node in (first, second):
        page.wait_for_function(
            "(node) => node.scrollHeight > node.clientHeight", arg=node.element_handle()
        )
    page.wait_for_timeout(500)
    first.evaluate("(node) => { node.scrollTop = 0; }")
    page.wait_for_function("(node) => node.scrollTop < 2", arg=second.element_handle())
    first.evaluate("(node) => { node.scrollTop = node.scrollHeight; }")
    page.wait_for_function(
        "(node) => Math.abs(node.scrollTop - node.scrollHeight + node.clientHeight) < 2",
        arg=second.element_handle(),
    )
    return saved_id


def benchmark(page, base, screenshots, checkpoint):
    page.goto(f"{base}/benchmark?bench_provider=fake")
    expect(page.get_by_role("heading", name="Evaluation.")).to_be_visible()
    page.get_by_role("radio", name="Offline replay", exact=True).check()
    saved = page.get_by_role("combobox", name="Saved benchmark")
    saved.select_option(checkpoint)
    expect(page.get_by_text("Checkpoint saved", exact=True)).to_be_visible()
    page.get_by_role("button", name="Resume benchmark", exact=True).click()
    expect(page.get_by_text(re.compile(r"2/2 agent runs saved"))).to_be_visible(timeout=25000)
    expect(page.get_by_text("1 complete pair", exact=False)).to_be_visible()
    expect(page.get_by_role("button", name="Estimated cost", exact=True)).to_be_visible()
    case = page.locator(".scenario-list .disclosure-toggle").first
    case.click()
    page.get_by_role("button", name="Inspect scenario traces").click()
    expect(page.locator(".benchmark-traces .trace-response")).to_have_count(2, timeout=15000)
    expect(case).to_have_attribute("aria-expanded", "true")
    case.click()
    page.get_by_role("button", name="Tokens", exact=True).click()
    expect(page.get_by_text("V2 minus V1", exact=False)).to_be_visible()
    capture(page, screenshots, "phase3-benchmark-desktop.png")

    saved.select_option("")
    count = page.get_by_role("combobox", name="Scenario count")
    expect(count).to_be_enabled()
    page.get_by_role("radio", name=re.compile("^Live ")).check()
    expect(page.get_by_text("Live allowance estimate", exact=True)).to_be_visible()
    start = page.get_by_role("button", name="Start benchmark", exact=True)
    if start.is_enabled():
        start.click()
        confirmation = page.get_by_role("button", name="Confirm live execution", exact=True)
        expect(confirmation).to_be_visible()
        page.get_by_role("button", name="Cancel", exact=True).click()
    page.get_by_role("radio", name="Offline replay", exact=True).check()
    count.select_option("5")
    page.get_by_role("button", name="Choose scenarios").click()
    picker = page.locator(".case-picker")
    expect(picker.get_by_role("checkbox", checked=True)).to_have_count(5)
    picker.get_by_role("checkbox", checked=True).first.uncheck()
    expect(page.get_by_role("button", name="Start benchmark", exact=True)).to_be_disabled()
    picker.get_by_role("checkbox").first.check()
    count.select_option("1")
    page.get_by_role("button", name="Start benchmark", exact=True).click()
    expect(page.get_by_text(re.compile(r"2/2 agent runs saved"))).to_be_visible(timeout=25000)
    assert parse_qs(urlparse(page.url).query)["bench_run"][0] != checkpoint


def experiment(page, screenshots):
    tabs = page.get_by_role("navigation", name="Evaluation tabs")
    tabs.get_by_role("link", name="Experiment", exact=True).click()
    expect(page.get_by_role("heading", name="Experiment evidence")).to_be_visible()
    run = page.get_by_role("combobox", name="Recorded run")
    run.select_option("s2_rehearsal1655")
    expect(page.get_by_text("Provider rehearsal", exact=True)).to_be_visible()
    warehouse = page.locator(".warehouse-panel")
    expect(warehouse).to_contain_text(re.compile(r"21.*exposures"))
    expect(warehouse).to_contain_text(re.compile(r"17.*exposures"))
    expect(warehouse).to_contain_text(re.compile(r"5.*safe conversions"))
    expect(page.get_by_text("Verified applied allocation unavailable", exact=True)).to_be_visible()
    expect(page.get_by_role("heading", name="95% credible intervals")).to_be_visible()
    page.get_by_role("button", name="Unsafe conversation", exact=True).click()
    expect(page.get_by_role("button", name="Unsafe conversation", exact=True)).to_have_attribute(
        "aria-pressed", "true"
    )
    page.get_by_role("button", name="Refresh evidence").click()
    expect(page.get_by_role("button", name="Refresh evidence")).to_be_enabled()
    expect(page.get_by_role("button", name="Unsafe conversation", exact=True)).to_have_attribute(
        "aria-pressed", "true"
    )
    page.get_by_role("button", name="Safe completion", exact=True).click()
    capture(page, screenshots, "phase3-experiment-desktop.png")
    run.select_option("s2_fake_traffic_verified")
    expect(page.get_by_text("Offline simulation", exact=True)).to_be_visible()
    expect(warehouse.get_by_text(re.compile("No matching warehouse snapshot"))).to_be_visible()


def mobile(page, base, saved):
    page.goto(f"{base}/playground?play_provider=fake&play_run={saved}")
    expect(page.get_by_role("heading", name="Paired execution")).to_be_visible()
    expect(page.locator(".trace-response")).to_have_count(2)
    assert page.get_by_test_id("stMain").evaluate("(node) => node.scrollWidth") <= 390
    page.get_by_role("button", name="Ambience mode").click()
    dialog = page.get_by_role("dialog", name="Paired execution")
    expect(dialog).to_be_visible()
    assert dialog.evaluate("(node) => getComputedStyle(node).transform") == "none"
    page.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    page.get_by_role("button", name="Open navigation").click()
    page.get_by_role("link", name="Evaluation", exact=True).click()
    expect(page.get_by_role("heading", name="Evaluation.")).to_be_visible()
    assert page.get_by_test_id("stMain").evaluate("(node) => node.scrollWidth") <= 390
    page.get_by_role("navigation", name="Evaluation tabs").get_by_role(
        "link", name="Experiment", exact=True
    ).click()
    expect(page.get_by_role("heading", name="Experiment evidence")).to_be_visible()
    assert page.get_by_test_id("stMain").evaluate("(node) => node.scrollWidth") <= 390


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", required=True, help="App backed by disposable fixture copies")
    parser.add_argument("--channel")
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("--checkpoint", default="bench_phase3_resume")
    args = parser.parse_args()
    expect.set_options(timeout=15000)
    if args.screenshots:
        args.screenshots.mkdir(exist_ok=True, parents=True)
    base = args.url.rstrip("/")
    issues = []
    frames = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=args.channel)
        desktop = browser.new_page(viewport={"width": 1440, "height": 1200})
        desktop.set_default_timeout(12000)
        monitor(desktop, base, issues)
        desktop.on("websocket", lambda ws: ws.on("framesent", lambda _: frames.append(None)))
        saved = playground(desktop, base, args.screenshots, frames)
        benchmark(desktop, base, args.screenshots, args.checkpoint)
        experiment(desktop, args.screenshots)
        expect(desktop.get_by_test_id("stException")).to_have_count(0)
        phone = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        monitor(phone, base, issues)
        mobile(phone, base, saved)
        expect(phone.get_by_test_id("stException")).to_have_count(0)
        browser.close()
    assert not issues, issues
    print("Phase 3 desktop and reduced-motion mobile checks passed without browser errors.")


if __name__ == "__main__":
    main()
