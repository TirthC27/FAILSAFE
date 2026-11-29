"""Exercise the local Streamlit Design Lab in Chromium without running agents."""

from __future__ import annotations

import argparse
import re
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import Page, expect, sync_playwright

CONSOLE_PROBLEMS = {"error", "warning"}


def monitor(page: Page, base: str, issues: list[str]):
    host = urlparse(base).netloc
    page.route("**/*", lambda route: (
        route.continue_() if urlparse(route.request.url).netloc == host else route.abort()
    ))
    page.on("pageerror", lambda error: issues.append(str(error)))
    page.on(
        "console",
        lambda message: issues.append(f"{message.type}: {message.text}")
        if message.type in CONSOLE_PROBLEMS
        else None,
    )
    page.on(
        "response",
        lambda response: issues.append(f"HTTP {response.status}: {response.url}")
        if response.status >= 400
        else None,
    )


def capture_lab(page: Page, path: Path):
    lab = page.locator(".lab")
    viewport = page.viewport_size
    bounds = lab.bounding_box()
    assert viewport is not None and bounds is not None
    page.set_viewport_size({**viewport, "height": int(bounds["height"]) + 180})
    lab.screenshot(path=path, animations="disabled")
    page.set_viewport_size(viewport)


def desktop(page: Page, base: str, screenshots: Path | None):
    page.goto(f"{base}/design_lab/")
    expect(page).to_have_url(re.compile(r"/design_lab(?:\?.*)?$"))
    expect(page.get_by_role("heading", name="Design Lab.")).to_be_visible()
    counter = page.get_by_test_id("lab-render-count")
    expect(counter).to_have_text("1")
    assert page.evaluate('''async () => {
        await document.fonts.ready;
        return [...document.fonts]
            .filter(font => font.family.includes("FAILSAFE Geist") && font.status === "loaded")
            .length === 2;
    }''')

    lab = page.locator(".lab")
    if screenshots:
        capture_lab(page, screenshots / "design-lab-desktop.png")
    page.get_by_role("button", name="Explore the workbench").click()
    expect(page.get_by_role("heading", name="Interaction workbench")).to_be_focused()
    page.get_by_role("button", name="Replay motion study").click()
    page.get_by_role("radio", name="Compare both").press("ArrowLeft")
    expect(page.get_by_role("radio", name="V2 only")).to_be_checked()

    slider = page.get_by_role("slider", name="V2 traffic")
    slider.press("Home")
    expect(slider).to_have_value("0")
    slider.press("End")
    expect(slider).to_have_value("100")
    slider.press("ArrowLeft")
    expect(slider).to_have_value("99")
    bounds = slider.bounding_box()
    assert bounds is not None
    page.mouse.move(bounds["x"] + bounds["width"] * 0.98, bounds["y"] + bounds["height"] / 2)
    page.mouse.down()
    page.mouse.move(bounds["x"] + bounds["width"] * 0.6, bounds["y"] + bounds["height"] / 2)
    page.mouse.up()
    allocation = int(slider.input_value())
    assert 58 <= allocation <= 62

    details = page.get_by_role("button", name="Allocation details")
    details.click(click_count=3, delay=35)
    expect(details).to_have_attribute("aria-expanded", "true")
    expect(page.get_by_text("Saved in session")).to_be_visible()
    trace = page.get_by_role("button", name="Review refund request")
    trace.click()
    expect(page.get_by_label("Tool arguments", exact=True)).to_contain_text("order_demo_274")

    info = page.get_by_role("button", name="About response time")
    info.hover()
    expect(page.locator(".tooltip")).to_be_visible()
    info.press("Escape")
    expect(page.locator(".tooltip")).to_have_count(0)
    details.focus()
    info.focus()
    expect(page.locator(".tooltip")).to_be_visible()
    info.press("Escape")
    expect(page.locator(".tooltip")).to_have_count(0)

    status = page.get_by_label("Preview a state")
    for name in ["Running", "Paused", "Completed", "Blocked", "Failed", "Idle"]:
        status.select_option(label=name)
        expect(page.locator(".execution")).to_have_text(name)
        if name == "Running":
            expect(page.get_by_text("Loading the example trace.")).to_be_visible()
        if name == "Failed":
            expect(page.get_by_text("Example read timed out.", exact=False)).to_be_visible()

    reduced = page.get_by_role("button", name="Reduced motion")
    reduced.click()
    expect(lab).to_have_attribute("data-still", "true")
    assert page.locator(".plate--top").evaluate(
        "(el) => getComputedStyle(el).animationName"
    ) == "none"
    reduced.click()
    expect(lab).to_have_attribute("data-still", "false")
    expect(counter).to_have_text("1")

    review = page.get_by_role("button", name="Review draft")
    review.click()
    cancel = page.get_by_role("button", name="Cancel")
    expect(cancel).to_be_focused()
    cancel.press("Escape")
    expect(review).to_be_focused()
    expect(counter).to_have_text("1")
    review.click()
    submit = page.get_by_role("button", name="Save draft")
    submit.evaluate("(button) => { button.click(); button.click(); }")
    expect(page.get_by_text(f"Saved draft · {allocation}% V2")).to_be_visible()
    expect(counter).to_have_text("2")
    expect(slider).to_have_value(str(allocation))
    expect(details).to_have_attribute("aria-expanded", "true")
    expect(trace).to_have_attribute("aria-expanded", "true")
    expect(page.get_by_role("radio", name="V2 only")).to_be_checked()

    sample = page.get_by_role("button", name="Next sample")
    for count, ms in enumerate([96, 143, 128], start=3):
        sample.click()
        expect(page.locator(".latency .sr-only")).to_have_text(f"{ms} ms")
        expect(counter).to_have_text(str(count))

    mount = page.locator(".st-key-failsafe_design_lab .failsafe-root").element_handle()
    assert mount is not None
    page.get_by_role("link", name="Overview", exact=True).click()
    expect(page.get_by_role("heading", name="System status")).to_be_visible()
    expect(lab).to_have_count(0)
    assert mount.evaluate("(node) => !node.isConnected && node.childElementCount === 0")
    page.get_by_role("link", name="Design Lab", exact=True).click()
    expect(lab).to_be_visible()
    expect(slider).to_have_value(str(allocation))
    expect(page.get_by_role("radio", name="Compare both")).to_be_checked()
    expect(details).to_have_attribute("aria-expanded", "false")

    page.reload()
    expect(slider).to_have_value("25")
    expect(counter).to_have_text("1")
    expect(page.get_by_text("Saved draft", exact=False)).to_have_count(0)


def mobile(page: Page, base: str, screenshots: Path | None):
    page.goto(f"{base}/design_lab")
    expect(page.get_by_role("heading", name="Design Lab.")).to_be_visible()
    expect(page.get_by_role("button", name="Reduced by system")).to_be_disabled()
    expect(page.get_by_role("button", name="Replay motion study")).to_be_disabled()
    page.get_by_role("button", name="Light preview").click()
    lab = page.locator(".lab")
    expect(lab).to_have_attribute("data-theme", "light")
    expect(lab).to_have_attribute("data-still", "true")
    assert lab.evaluate("(el) => el.scrollWidth <= el.clientWidth")
    assert page.locator(".workbench-grid").evaluate(
        "(el) => getComputedStyle(el).gridTemplateColumns.split(' ').length"
    ) == 1
    expect(page.get_by_test_id("lab-render-count")).to_have_text("1")
    if screenshots:
        capture_lab(page, screenshots / "design-lab-mobile-light.png")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:8501")
    parser.add_argument("--channel", help="Optional installed Chromium channel, e.g. msedge")
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    base = args.url.rstrip("/")
    if urlparse(base).hostname not in {"127.0.0.1", "localhost", "::1"}:
        parser.error("Use a local, isolated dashboard.")
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)

    issues: list[str] = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=args.channel)
        desktop_page = browser.new_page(
            viewport={"width": 1440, "height": 1280}, color_scheme="dark"
        )
        monitor(desktop_page, base, issues)
        desktop(desktop_page, base, args.screenshots)
        mobile_page = browser.new_page(
            viewport={"width": 390, "height": 900}, color_scheme="light",
            reduced_motion="reduce", has_touch=True, is_mobile=True,
        )
        monitor(mobile_page, base, issues)
        mobile(mobile_page, base, args.screenshots)
        assert not issues, "\n".join(issues)
    print("PASS: desktop and mobile interactions, lifecycle, and browser console/resources")


if __name__ == "__main__":
    main()
