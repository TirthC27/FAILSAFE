"""Exercise Phase 4 against the isolated browser fixture server."""

from __future__ import annotations

import argparse
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


FLAGS = (
    "support agent version", "agent prompt version", "agent model", "autonomous refunds",
    "agent kill switch", "max refund limit", "agent cost budget inr", "suspended capabilities",
)


def capture(page, directory, filename):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=directory / filename, animations="disabled", full_page=True)


def check(page, base, directory):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    frames = []
    page.on("websocket", lambda ws: ws.on("framesent", lambda _: frames.append(1)))
    page.goto(base + "/flags")
    expect(page.get_by_role("heading", name="Control Plane")).to_be_visible()
    for flag in FLAGS:
        expect(page.get_by_role("button", name=flag, exact=False)).to_be_visible()
    slider = page.get_by_role("slider", name="Proposed V2 allocation")
    frame_count = len(frames)
    slider.press("End")
    expect(slider).to_have_value("100")
    assert len(frames) == frame_count, "Local slider sent a Streamlit action"
    expect(page.get_by_text("Local draft · not applied")).to_be_visible()
    expect(page.get_by_role("heading", name="Canary run control")).to_be_visible()
    page.get_by_role("button", name="Read live SDK values").click()
    expect(page.get_by_text("Read current Development values through the Python Flagsmith SDK.")).to_be_visible()
    page.get_by_role("button", name="support agent version", exact=False).click()
    expect(page.get_by_text("verified SDK read", exact=False).first).to_be_visible()
    capture(page, directory, "phase4-control-plane.png")
    page.goto(base + "/supervisor")
    expect(page.get_by_role("heading", name="Supervisor", exact=True)).to_be_visible()
    expect(page.get_by_text("From detected risk to verified intervention")).to_be_visible()
    capture(page, directory, "phase4-supervisor.png")
    page.get_by_role("button", name="Ambience Mode").click()
    expect(page.locator(".governance-stage[data-ambience=true]")).to_be_visible()
    capture(page, directory, "phase4-supervisor-ambience.png")
    page.keyboard.press("Escape")
    expect(page.locator(".governance-stage[data-ambience=true]")).to_have_count(0)
    page.goto(base + "/approvals")
    expect(page.get_by_role("heading", name="Approvals", exact=True)).to_be_visible()
    expect(page.get_by_role("button", name="Prepare demo approvals")).to_be_visible()
    page.get_by_role("button", name="Prepare demo approvals").click()
    expect(page.get_by_text("Grounding: True", exact=False).first).to_be_visible()
    capture(page, directory, "phase4-approval-inspector.png")
    if page.get_by_role("button", name="Approve fixture").count() >= 2:
        page.get_by_role("textbox", name="Approver name").first.fill("fixture-operator")
        page.get_by_role("textbox", name="Decision reason").first.fill("Browser fixture review")
        page.get_by_role("checkbox", name="I reviewed this exact fixture diff").first.check(force=True)
        page.get_by_role("button", name="Approve fixture").first.click()
        expect(page.get_by_role("button", name="Execute approved fixture").first).to_be_visible()
        page.get_by_role("button", name="Execute approved fixture").first.click()
        expect(page.get_by_text(re.compile(r"cr_.* · applied")).first).to_be_visible()
        page.get_by_role("textbox", name="Approver name").first.fill("fixture-operator")
        page.get_by_role("textbox", name="Decision reason").first.fill("Rejecting second fixture")
        page.get_by_role("checkbox", name="I reviewed this exact fixture diff").first.check(force=True)
        page.get_by_role("button", name="Reject fixture").first.click()
    expect(page.get_by_text(re.compile(r"cr_.* · applied")).first).to_be_visible()
    expect(page.get_by_text(re.compile(r"cr_.* · rejected")).first).to_be_visible()
    expect(page.get_by_test_id("stException")).to_have_count(0)
    assert not errors, errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", required=True)
    parser.add_argument("--screenshots", type=Path, required=True)
    parser.add_argument("--channel")
    args = parser.parse_args()
    args.screenshots.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=args.channel)
        desktop = browser.new_page(viewport={"width": 1440, "height": 1100})
        check(desktop, args.url.rstrip("/"), args.screenshots)
        phone = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        phone.goto(args.url.rstrip("/") + "/flags")
        expect(phone.get_by_role("heading", name="Control Plane")).to_be_visible()
        assert phone.get_by_test_id("stMain").evaluate("node => node.scrollWidth") <= 390
        phone.goto(args.url.rstrip("/") + "/supervisor")
        expect(phone.get_by_role("heading", name="Supervisor", exact=True)).to_be_visible()
        assert phone.get_by_test_id("stMain").evaluate("node => node.scrollWidth") <= 390
        browser.close()
    print("Phase 4 browser views and local interactions passed.")


if __name__ == "__main__":
    main()
