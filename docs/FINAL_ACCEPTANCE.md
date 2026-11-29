# FAILSAFE final acceptance

## Reproduced defects and fixes

| Reproduction | Root cause and change |
|---|---|
| Direct navigation or reload of `/benchmark` probed `/benchmark/_stcore/health` and `/benchmark/_stcore/host-config`, both HTTP 404 | Streamlit 1.67 derived its first backend candidate from the document URL. It retried the root and connected to `/_stcore/stream`. The loopback launcher supplies the known root backend in Streamlit's browser bootstrap before its bundle runs. The same native server handles every request. [Confirmed upstream behavior](https://github.com/streamlit/streamlit/issues/7074) |
| Cold direct navigation could display a false “Page not found” while the dashboard initialized | The main script was next to `dashboard/pages`. Streamlit's legacy registry initially recognized the operator file and missed the callable registered by `st.navigation`. The root entry point bypasses legacy page discovery and preserves the existing page code. |
| Business selection could disappear on reload or raise `AttributeError: 'NoneType' object has no attribute 'value'` | The dropdown callback assumed a selection always existed. It now preserves the last valid business, and links and reloads carry the explicit business scope in the URL. |
| The appropriate comparison trace was hard to reach outside its page | The trace IDs were plain display values. Links now identify the selected business, source database and exact trace, including interrupted attempts. Text IDs need no syntax highlighting. |
| Paused or failed work could look unfinished without a cause or useful recovery action | The pages use the worker lease, saved plan and provider trace together. An operator pause is consumed at a checkpoint. Failure text gives a safe reason and next action. A rejected tool generation is recorded as a failed outcome. |
| Windows connection teardown logged `_ProactorBasePipeTransport._call_connection_lost` and `WinError 10054` during rapid browser navigation | Uvicorn was choosing the Proactor loop even after the process policy changed. The loopback launcher selects Uvicorn's Selector loop on Windows. |
| An early launcher logged `RuntimeError: No response returned` when the browser abandoned a request | The Starlette HTTP middleware was wrapping static requests it did not need to intercept. The final ASGI middleware passes WebSockets and other nondocument traffic directly to Streamlit. |
| Benchmark progress could remain at “Submitted” while the worker had already started | The progress display only read data during a full-page rerun. A Streamlit fragment now polls the focused job independently and exposes the pause control while a lease is active. |
| A newly paused Playground comparison did not immediately offer Resume | Its selector had been built before the runner wrote the checkpoint. Final results trigger a rerun using the persisted run ID and last status. |

**UNVERIFIED** — The reported promise error `Cannot determine language` did not reproduce in clean Edge. Neither its originating script nor extension is established. The message was absent from the installed Streamlit JavaScript search. The original browser error's full source URL and stack are needed to attribute it.

## Start the actual dashboard

Use the existing ignored `.ENV` or `.env`. The launcher binds only to localhost. Use this launcher for direct links and refresh checks.

```powershell
Set-Location 'C:\Users\chuda\OneDrive\Desktop\Tirth Projects\FAILSAFE'
$python = Join-Path (Get-Location) '.venv\Scripts\python.exe'
& $python -m dashboard.serve --port 8501
```

Before launching with live inference, confirm the Groq Free plan and set `$env:FAILSAFE_GROQ_FREE_CONFIRMED = '1'`. For operator actions also set `FAILSAFE_ENABLE_LIVE_APPROVALS=1`, the native Flagsmith executable path and the existing stable approval token. The existing project credentials remain in the ignored environment file. [PowerShell operator setup](live-dashboard-recovery.md#configure-and-start-on-windows)

For an operator session on this Windows installation, run the following in the same shell before the launcher.

```powershell
$env:FAILSAFE_ENABLE_LIVE_APPROVALS = '1'
$env:FLAGSMITH_CLI_EXECUTABLE = Join-Path $env:APPDATA 'npm\node_modules\@flagsmith\cli\node_modules\@flagsmith\cli_windows_amd64\flagsmith.exe'
$env:APPROVAL_ACTOR_TOKEN = ([pscredential]::new('operator', (Read-Host 'Existing local approval token' -AsSecureString))).GetNetworkCredential().Password
```

## Dashboard operation

1. **Playground.** Choose the business in the sidebar. Select the provider, choose V1 only, V2 only, or Compare both, select a case, and optionally include `{id}` in a custom message. Run the conversation, then open the relevant trace. Paused comparisons resume from **Saved Playground run**.
2. **Benchmark.** Choose a provider and 1, 5, 10, or 20 cases. Review the estimate and confirm live execution if applicable. Start the benchmark, then refresh the results. For a safe pause, select **Pause after current agent run**. Choose the saved run and **Resume benchmark** to continue.
3. **Approvals.** Select the business and open the authenticated operator panel. Provision a missing isolated Development flag only when authorized. Request the target split, review the diff, record the operator and reason, approve or reject, and execute the exact approved change. Review the read-back and ledger entry.
4. **Flags and Run Control.** Read live flag values to verify the SDK and allocation against Development. Run Control defaults to 100 at 90/10. Confirm the free allowance after reviewing the approved split. The job rechecks Flagsmith before dispatch. Use the progress view to see assignments and completed outcomes separately. Pause at a checkpoint and use the existing saved run to resume.
5. **Supervisor and Impact.** Select a completed run and start deterministic analysis or explicitly request Groq-assisted analysis. Inspect the evidence links. A recommendation may warrant a proposal or HOLD. Impact normalizes recorded simulated outcomes and labels projections and costs.
6. **Ledger and Runaway protection.** Select the rollout or business safety ledger and verify it. Review bounded recorded runaway evidence and use Financial services Playground corruption and persistent cases for an offline demonstration.

## Safety boundaries

All acceptance mutations use a sandbox database or test-only Flagsmith transport. This pass sends no live Groq inference, modifies no remote Flagsmith configuration, launches no live benchmark or live 100-customer run, and leaves experiment 1640 untouched. Historical datasets, ledgers and quota files were retained. The original browser profile was left untouched.

## Acceptance results

| Workflow | Status | Verification |
|---|---|---|
| Overview and routing for all 12 pages | PASS | The actual launcher and clean Edge covered direct navigation, reload of every page, sidebar links, back/forward, and both businesses. Root health and host config returned HTTP 200. WebSockets used only `/_stcore/stream`. No browser errors were captured on this launcher. |
| Benchmark | PASS | The browser exercised all four sample sizes and started a five-case mocked Groq run. It paused at 1 of 10 arms, resumed the same run to 10 of 10, displayed five complete pairs, and retained the result on refresh. Run `bench_aa7f16cf811e`. |
| Playground comparison and trace links | PASS | Browser testing reached both e-commerce arms, with identical synthetic inputs and separate state. Both refund attempts hit `REFUND_NOT_VERIFIED`. Links opened the exact traces and the result survived navigation and refresh. |
| Playground provider failure and recovery | PASS | The browser injected 400 and 429. The 400 was checkpointed with task completion false, and the 429 run resumed to one saved response. Runs `play_96071be691c0` and `play_f3ef52eeab74`. |
| Financial services | PASS | Browser executed normal reconciliation, corrupted records and persistent tool failure using offline replay. The two failure cases exposed `RETRY_LOOP` in the gateway timeline. |
| Traces | PASS | Browser deep links resolved from comparison output to the requested trace and its gateway evidence. Source paths are selected within the current business. |
| Experiment | PASS | Browser read recorded rehearsal metrics and opened the isolated canary view. A two-customer mocked canary showed actual mock assignments and completed-conversation denominators separately. |
| Supervisor | PASS | Browser invoked deterministic analysis against an isolated copy of the recorded rehearsal. Assisted-mode UI dispatch was exercised through the fixture, whose subprocess runs deterministic analysis without a live inference call. No regression was manufactured. |
| Live Groq-assisted recommendation and all operational mitigations | UNVERIFIED | No fresh provider invocation or remotely executed mitigation in this pass. The operator panel can review a canary rollout recommendation and the existing breaker-reset workflow. |
| Approvals | PASS | Browser authenticated, provisioned a test flag, reviewed a 0-to-10% diff, approved, applied, read back, and rejected a second proposal through the mock Management transport. Applied changes no longer offered a second execution button. |
| Ledger | PASS | Browser verified the rollouts ledger after approve, apply, verify and reject. Rollout rows filter to the current business while verification checks the full chain. |
| Flags | PASS | Browser exercised read-back and displayed the 10% SDK allocation using the mock. Separate genuine transient SDK evaluation returned V1, enabled, with no experiment enrollment. |
| Run Control | PASS | Browser verified the 100-customer and 90/10 defaults, approval gate and quota confirmation. A bounded two-customer run executed with mocks and supplied assignment counts and outcome statistics. |
| Live 100-customer canary and remote approval writes | UNVERIFIED | Read-only Management results reported experiment 1640 as `created` and both dedicated routing flags absent. A real run requires authorized provisioning and applied read-back. |
| Impact | PASS | Browser displayed normalized outcomes from the recorded rehearsal. Hypothetical projections remain labeled. The finance view omits e-commerce refund amounts. |
| Runaway protection | PASS | Browser opened both scoped views against the actual launcher. Existing bounded ON/OFF evidence and offline tests exercise budget protection, retry limits and breaker behavior. No new live runaway run was started. |
| Original browser language error and final readiness gate | UNVERIFIED | No matching exception appeared in the clean profile. Its original source is still unknown. Full live demonstration readiness is therefore unverified. |

Browser evidence is retained locally in `.cache/verified-routing.log`, `.cache/pass-benchmark.log`, `.cache/pass-governance.log`, `.cache/pass-canary.log`, `.cache/pass-evidence.log` and `.cache/finance-confirmed.log`. The Playground comparisons and retried traces are in `.cache/browser-stabilization-playconfirmed/compare-ecommerce.db`. The browser harness treats navigation-initiated request aborts separately from network errors. The sandbox is explicit in `scripts/stabilization_fixture.py`. It guards against large simulated canary launches and never sends provider or Flagsmith writes.

The final offline regression suite passed **107 tests**. Repository-wide Ruff and `git diff --check` passed. The production-launcher browser checks used Streamlit 1.67.0 and Edge. The `failsafe` package still supplies compatibility aliases and a settings subclass over `agentcircuit`. The observed failures came from routing and dashboard state rather than a model-class or package collision.

## Files changed

- Launcher and dashboard wiring in `streamlit_app.py`, `dashboard/serve.py`, `dashboard/app.py`, `dashboard/data.py`, `dashboard/views.py` and `dashboard/pages/approvals.py`.
- Provider, checkpoint and rollout changes in `src/agentcircuit/llm.py`, `src/agentcircuit/agents/runtime.py`, `src/agentcircuit/sim/runner.py`, `src/agentcircuit/sim/canary.py` and `src/agentcircuit/store/schema.sql`.
- Browser automation in `scripts/stabilization_browser.py` and `scripts/stabilization_fixture.py`.
- Runtime requirements and instructions in `pyproject.toml`, `README.md`, `docs/demo-script.md`, `docs/live-dashboard-recovery.md` and this report.
