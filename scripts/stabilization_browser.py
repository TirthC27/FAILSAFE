"""Run the final Edge acceptance against loopback Streamlit servers."""

from __future__ import annotations

import argparse
import json
import re
from time import monotonic
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import Error, expect, sync_playwright

PAGES = {
    "Overview": ("", "FAILSAFE"),
    "Playground": ("playground", "Playground"),
    "Experiment": ("experiment", "Experiment"),
    "Traces": ("traces", "Traces"),
    "Flags": ("flags", "Flags"),
    "Supervisor": ("supervisor", "Supervisor"),
    "Approvals": ("approvals", "Approvals"),
    "Ledger": ("ledger", "Ledger"),
    "Run Control": ("run_control", "Run Control"),
    "Benchmark": ("benchmark", "Benchmark"),
    "Impact": ("impact", "Impact"),
    "Runaway protection": ("runaway", "Runaway protection"),
}


class Acceptance:
    def __init__(self, context, url):
        self.url = url.rstrip("/")
        self.errors = []
        self.sockets = []
        self.internal = set()
        self.checks = []
        context.on("page", self.monitor)
        self.page = context.new_page()

    def monitor(self, page):
        page.on(
            "console",
            lambda msg: self.errors.append(("console", msg.text)) if msg.type == "error" else None,
        )
        page.on("pageerror", lambda exc: self.errors.append(("javascript", str(exc.stack))))
        page.on("response", self.response)
        page.on(
            "requestfailed",
            lambda req: (
                self.errors.append(("request", req.url, req.failure))
                if req.failure != "net::ERR_ABORTED"
                else None
            ),
        )

        def watch_socket(socket):
            self.sockets.append(urlsplit(socket.url).path)
            socket.on("socketerror", lambda exc: self.errors.append(("socket", str(exc))))

        page.on("websocket", watch_socket)

    def response(self, response):
        path = urlsplit(response.url).path
        if "/_stcore/" in path:
            self.internal.add((path, response.status))
        if response.status >= 400:
            self.errors.append(("HTTP", response.status, path))

    def assert_page(self, name):
        expect(self.page.get_by_role("heading", name=PAGES[name][1], exact=True)).to_be_visible()
        expect(self.page.get_by_test_id("stException")).to_have_count(0)
        expect(self.page.get_by_role("button", name="Stop", exact=True)).to_have_count(0)

    def open(self, name):
        self.page.wait_for_timeout(300)
        self.page.get_by_test_id("stSidebar").get_by_role("link", name=name, exact=True).click()
        self.assert_page(name)

    def select(self, label, value):
        combo = self.page.get_by_role("combobox", name=label, exact=True)
        expect(combo).to_have_count(1)
        if combo.input_value() == value:
            return
        combo.press("ArrowDown")
        self.page.get_by_role("option", name=value, exact=True).click()
        expect(combo).to_have_value(value)
        self.page.wait_for_timeout(300)

    def click(self, name):
        self.page.get_by_role("button", name=name, exact=True).click()
        self.page.wait_for_timeout(350)

    def text(self, value):
        expect(self.page.get_by_text(re.compile(value), exact=False).first).to_be_visible()

    def routes(self):
        self.page.goto(self.url + "/benchmark/")
        self.assert_page("Benchmark")
        expect(self.page.get_by_role("heading", name="Page not found")).to_have_count(0)
        for name, (path, _) in PAGES.items():
            self.page.goto(f"{self.url}/{path}")
            self.assert_page(name)
            self.page.reload()
            self.assert_page(name)
        self.open("Benchmark")
        self.open("Playground")
        self.page.go_back()
        self.assert_page("Benchmark")
        self.page.go_forward()
        self.assert_page("Playground")
        self.select("Business environment", "Financial services")
        self.text("Financial services.*SIMULATED cases")
        for name in PAGES:
            self.open(name)
            expect(self.page.get_by_role("combobox", name="Business environment")).to_have_value(
                "Financial services"
            )
        self.page.reload()
        expect(self.page.get_by_role("combobox", name="Business environment")).to_have_value(
            "Financial services"
        )
        self.select("Business environment", "E-commerce")
        self.checks.append("12 direct links, 12 reloads, back/forward, both businesses")

    def playground(self):
        self.open("Playground")
        self.page.get_by_text("Compare both", exact=True).click()
        message = self.page.get_by_role("textbox", name="Customer message (optional)", exact=True)
        message.fill("Evaluate my request for {id}")
        self.click("Run conversation")
        self.text("BLOCK.*REFUND_NOT_VERIFIED")
        for arm in ("V1", "V2"):
            link = self.page.get_by_role("link", name=f"Open {arm} trace", exact=True)
            trace = parse_qs(urlsplit(link.get_attribute("href")).query)["trace"][0]
            with self.page.expect_popup() as popup:
                link.click()
            detail = popup.value
            expect(detail.get_by_role("combobox", name="Trace ID")).to_have_value(trace)
            expect(
                detail.get_by_text(re.compile("BLOCK.*REFUND_NOT_VERIFIED")).first
            ).to_be_visible()
            detail.close()
        self.open("Overview")
        self.open("Playground")
        self.text("2/2 saved agent runs")
        self.page.reload()
        self.text("2/2 saved agent runs")

        def failure(tag, outcome):
            self.select("Saved Playground run", "New conversation")
            self.page.get_by_text("V1 only", exact=True).click()
            message.fill(f"{tag} {{id}}")
            self.click("Run conversation")
            self.text(outcome)

        failure("REJECT400", "Groq rejected generated tool arguments")
        failure("LIMIT429", "Groq rate limit reached")
        self.click("Resume comparison")
        self.text("1/1 saved agent runs")
        self.checks.append("mock live comparisons, both traces, persistence, 400 and 429 resume")
        self.finance()

    def finance(self):
        self.page.goto(self.url + "/playground?business=financial")
        self.assert_page("Playground")
        self.text("Financial services.*SIMULATED cases")
        self.page.get_by_text("Offline FakeLLM replay", exact=True).click()
        self.page.get_by_text("V2 only", exact=True).click()
        self.select("Customer case", "Reconcile")
        self.click("Run conversation")
        self.text("reconcile_accounting_records")
        self.select("Customer case", "Corrupt")
        self.click("Run conversation")
        self.text("RETRY_LOOP")
        self.select("Customer case", "Persistent")
        self.click("Run conversation")
        self.text("RETRY_LOOP")
        self.select("Business environment", "E-commerce")
        self.checks.append("financial reconciliation and corrupt or persistent tool failure")

    def benchmark(self):
        self.open("Benchmark")
        for count in (1, 5, 10, 20, 5):
            self.select("Scenario count", str(count))
            self.text(rf"{2 * count} agent runs")
        confirm = self.page.get_by_role("checkbox", name="Confirm this live Groq benchmark")
        confirm.press("Space")
        expect(confirm).to_be_checked()
        self.click("Start benchmark")
        self.text("Submitted bench_|saved agent runs")
        end = monotonic() + 25
        while not self.page.get_by_role("button", name="Pause after current agent run").count():
            assert monotonic() < end, "Benchmark worker did not expose the pause control"
            self.page.wait_for_timeout(200)
        self.click("Pause after current agent run")
        self.refresh_until("Operator paused execution")
        self.click("Refresh benchmark results")
        run_id = parse_qs(urlsplit(self.page.url).query)["bench_run"][0]
        self.select("Saved benchmark", run_id)
        self.click("Resume benchmark")
        self.refresh_until("10/10 saved agent runs")
        self.text("Aggregate comparison")
        self.text("5 complete pairs")
        self.page.reload()
        self.text("10/10 saved agent runs")
        self.checks.append("Benchmark starts, safe pause and resume, five complete pairs, refresh")

    def refresh_until(self, pattern):
        target = self.page.get_by_text(re.compile(pattern)).first
        end = monotonic() + 35
        while not target.is_visible():
            assert monotonic() < end, f"Timed out waiting for {pattern}"
            self.click("Refresh benchmark results")

    def governance(self):
        self.open("Approvals")
        self.page.get_by_role("switch", name="Open configured live operator panel").press("Space")
        self.page.get_by_label("Operator token").fill("browser-fixture-only-signing-secret")
        self.page.get_by_label("Operator token").press("Enter")
        self.page.get_by_text("Provision the isolated Development flag", exact=True).click()
        accepted = self.page.get_by_role(
            "checkbox", name="I authorize creating this control-only flag at 0% V2."
        )
        accepted.press("Space")
        self.click("Provision control-only flag")
        self.text("Flag read back with 0%")
        self.request_change("Approve")
        approved = self.page.get_by_text(re.compile(r"^Approved: cr_")).first
        approved.click()
        self.click("Execute exact approved change")
        self.text("No pending requests")
        expect(self.page.get_by_role("button", name="Execute exact approved change")).to_have_count(
            0
        )
        self.request_change("Reject")
        self.open("Ledger")
        self.select("Ledger source", "Live canary rollout governance")
        self.click("Verify ledger")
        self.text("Ledger verified")
        self.open("Run Control")
        expect(self.page.get_by_role("spinbutton", name="Customers")).to_have_value("100")
        self.text("Verified target.*90%.*10%")
        tick = self.page.get_by_role(
            "checkbox", name="Run this simulation within the confirmed free allowance"
        )
        tick.press("Space")
        expect(self.page.get_by_role("button", name="Start or resume live canary")).to_be_enabled()
        self.open("Flags")
        self.click("Read live flag values")
        self.text("SDK verified current V2 allocation of 10%")
        self.checks.append(
            "operator provisioning, approved write/read-back, reject, ledger, canary gate"
        )

    def request_change(self, decision):
        self.page.get_by_label("Proposer name").fill("Fixture operator")
        self.click("Request rollout change")
        pending = self.page.get_by_text(re.compile(r"^NORMAL.*cr_")).first
        pending.click()
        self.text("Current state")
        self.text("Proposed state")
        self.page.get_by_label("Approver name").fill("Fixture operator")
        self.page.get_by_label("Decision reason").fill("Verify isolated browser workflow")
        self.page.get_by_label("Decision reason").press("Tab")
        self.page.wait_for_timeout(300)
        self.click(decision)

    def evidence(self):
        self.open("Supervisor")
        self.select("Supervisor evidence", "Recorded e-commerce rehearsal and experiment")
        self.click("Run deterministic analysis")
        self.text("Saved analysis")
        self.page.get_by_text("Groq-assisted", exact=True).click()
        self.click("Run Groq-assisted analysis")
        self.text("Saved analysis")
        self.open("Impact")
        self.select("Impact evidence", "Recorded e-commerce rehearsal and experiment")
        self.text("Normalized rates describe recorded simulated traffic")
        self.open("Experiment")
        self.text("Local.*recorded enrolled observations")
        self.checks.append("recorded rehearsal, Supervisor controls, local Experiment and Impact")

    def canary(self):
        self.open("Run Control")
        count = self.page.get_by_role("spinbutton", name="Customers")
        count.fill("2")
        count.press("Tab")
        expect(count).to_have_value("2")
        confirm = self.page.get_by_role(
            "checkbox", name="Run this simulation within the confirmed free allowance"
        )
        confirm.press("Space")
        expect(confirm).to_be_checked()
        self.click("Start or resume live canary")
        self.text("Canary job started")
        self.text("Completed outcomes")
        self.text("Rates use completed simulated conversations")
        self.text("Flagsmith assignments")
        self.checks.append("two-customer mock canary, completed denominators, assignment counts")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", required=True)
    parser.add_argument("--workflows", action="store_true")
    parser.add_argument(
        "--only",
        choices=(
            "routes",
            "playground",
            "finance",
            "benchmark",
            "governance",
            "evidence",
            "canary",
        ),
    )
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in {"127.0.0.1", "localhost"}:
        parser.error("Only loopback acceptance endpoints are supported")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="msedge")
        context = browser.new_context()
        expect.set_options(timeout=16000)
        acceptance = Acceptance(context, args.url)
        try:
            if args.only:
                acceptance.page.goto(acceptance.url)
                acceptance.assert_page("Overview")
                getattr(acceptance, args.only)()
            else:
                acceptance.routes()
            if args.workflows and not args.only:
                acceptance.playground()
                acceptance.benchmark()
                acceptance.governance()
                acceptance.canary()
                acceptance.evidence()
        except Exception:
            try:
                visible = acceptance.page.locator("main").inner_text(timeout=3000)[-2000:]
            except Error:
                visible = "Page changed before diagnostic snapshot."
            print(
                json.dumps(
                    {
                        "url": acceptance.page.url,
                        "ui": visible,
                    }
                ),
                flush=True,
            )
            raise
        finally:
            print(
                json.dumps(
                    {
                        "checks": acceptance.checks,
                        "errors": acceptance.errors,
                        "internal": sorted(acceptance.internal),
                        "socket_paths": sorted(set(acceptance.sockets)),
                    }
                ),
                flush=True,
            )
            browser.close()
        assert not acceptance.errors
        assert set(acceptance.sockets) == {"/_stcore/stream"}
        assert ("/_stcore/host-config", 200) in acceptance.internal


if __name__ == "__main__":
    main()
