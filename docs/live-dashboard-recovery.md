# Operating the live FAILSAFE dashboard

## What failed and what changed

The original exception was `ValueError: An approved, verified Flagsmith rollout is required` at `dashboard/data.py:199` in `playground_live`. The status banner checked local provider configuration. Submitting the form hit the batch rollout requirement before initializing Groq. The missing approved allocation reproduced locally. The exception was thrown on the new click. A prior success trace could remain visible below a failure, so new submissions now clear that trace selection.

The original recovery used a transient, non-enrolling assignment to separate Playground from the canary. The current Playground offers explicit variant selection and shares the paired Benchmark runner. It records gateway traces independently of canary metrics. The 100-customer workflow still requires an authorized allocation, signed review, and SDK read-back.

The browser also reproduced a business-navigation bug. **Open rollout approvals** could display the e-commerce scope while the sidebar still showed Financial services. The selected business now persists separately from the Streamlit widget state.

`failsafe.config.Settings` is a compatibility subclass of `agentcircuit.config.Settings`. The event and flag modules under `failsafe` forward to the core implementation. The observed exception was independent of those imports. Live inference entry points now read the project’s one Groq key through the same read-only settings path. The operator adapter loads write credentials only when invoked. Business stores and routing flags remain separate, and both businesses reserve capacity from one quota ledger.

## Configure and start on Windows

Keep the existing ignored `.env` or `.ENV`. `LLM_API_KEY` holds the single Groq key, and `FLAGSMITH_ENVIRONMENT_KEY` holds the Development server SDK key. Keep `FAILSAFE_GROQ_FREE_CONFIRMED` at its default `0` until you check the account’s Free plan and limits. `FAILSAFE_GROQ_QUOTA_SCOPE` defaults to `project-groq` and labels provider snapshots only. `FAILSAFE_ENABLE_LIVE_APPROVALS` defaults to `0`. Operator mode also needs the existing `FLAGSMITH_ADMIN_TOKEN`, a stable local `APPROVAL_ACTOR_TOKEN` of at least 24 characters, and the native `FLAGSMITH_CLI_EXECUTABLE`. The token is required again when opening the operator panel after restart. [Groq account limits](https://console.groq.com/settings/limits)

```powershell
Set-Location 'C:\Users\chuda\OneDrive\Desktop\Tirth Projects\FAILSAFE'
$python = Join-Path (Get-Location) '.venv\Scripts\python.exe'
$env:FAILSAFE_GROQ_FREE_CONFIRMED = '1'
$env:FAILSAFE_ENABLE_LIVE_APPROVALS = '1'
$env:FLAGSMITH_CLI_EXECUTABLE = Join-Path $env:APPDATA 'npm\node_modules\@flagsmith\cli\node_modules\@flagsmith\cli_windows_amd64\flagsmith.exe'
# Use the same local token after restarting, or set APPROVAL_ACTOR_TOKEN in .env.
$env:APPROVAL_ACTOR_TOKEN = ([pscredential]::new('operator', (Read-Host 'Local approval token' -AsSecureString))).GetNetworkCredential().Password
& $python -m agentcircuit.sim.quota
& $python -m dashboard.serve --port 8501
```

Use `http://127.0.0.1:8501`. If the quota ledger is uninitialized, use the operator observation command in the [canary runbook](live-canary.md#powershell-setup-and-governance). Keep tracked external usage when seeding.

## Run and govern from the UI

1. **Live conversation.** Select **E-commerce** in the sidebar. Open **Playground**, select **Live Groq**, choose **V1 only**, **V2 only**, or **Compare both**, then choose **Track an order** and click **Run conversation**. The message is optional. Use `{id}` to insert the synthetic record identifier. These are explicit variant selections outside Flagsmith enrollment.
2. **Approve the 90/10 canary.** In **Run Control**, select **V1 90% / V2 10%** and click **Open rollout approvals**. Turn on the operator panel, choose **Selected business rollout**, and enter the local token. If the dedicated flag is missing, expand **Provision the isolated Development flag**, review the zero-V2 scope, tick the authorization, and click **Provision control-only flag**. Enter a proposer, select 90/10, and click **Request rollout change**. Open the request, review the exact state diff, enter the approver and reason, click **Approve**, then click **Execute exact approved change**. Wait for the request to appear as applied in the history. Approval and verified state are stored in SQLite and persist across navigation and restart. A repeated executor invocation returns verified state without sending another write.
3. **Start the batch.** Return to **Run Control**, check **Customers** is 100 and the target matches the verified approval. Confirm the free allowance, then click **Start or resume live canary**. Watch run status, actual Flagsmith assignments, completed/pending counts, and the pause reason. The worker rechecks the live SDK allocation before starting.
4. **Resume.** When quota or connectivity recovers, select the unfinished run under **Resume checkpoint**, keep its approved split, confirm the allowance, and click **Start or resume live canary**. The worker uses the original size and saved assignments. A new rollout approval requires a new run. The runtime rejects a changed source manifest for an older checkpoint.
5. **Supervisor.** Open **Supervisor**, select the current business and completed live run, then click **Run deterministic analysis**. Review the recommendation and its traces. A canary recommendation is advisory. Use **Approvals → Selected business rollout** to submit a justified change and cite the analysis or trace in the approval reason. Use **Selected business safety** for a stored local circuit-breaker reset request. Review the diff, approve or reject, and execute only an approved request.
6. **Financial services.** Change the sidebar selection to **Financial services**. In **Playground**, choose **Lookup**, **Reconcile**, **Discrepancy**, **Corrupt**, or **Persistent**. Use **Offline FakeLLM replay** to inspect fault handling without inference, or **Live Groq** within the confirmed free allowance. Financial batches need their own approved flag and allocation.
7. **Ledger.** Open **Ledger** and choose **Live canary rollout governance** or **Selected business safety ledger**. Click **Verify ledger** and inspect the signed decision, execution, and verified entries. If a write was interrupted, reconcile live state before retrying.

## Paired benchmark

1. Select **E-commerce** or **Financial services** in the sidebar, then open **Benchmark**.
2. Choose **Live Groq** or **Offline FakeLLM** and a scenario count of **1**, **5**, **10**, or **20**. Change the default selection in **Scenarios** if desired. Keep the chosen number of cases selected.
3. Review the token and request estimate. For live execution, tick **Confirm this live Groq benchmark**, then click **Start benchmark**. Click **Refresh benchmark results** to check progress. Select the scenario to see V1 and V2 side by side.
4. If interrupted, choose the same provider and the run under **Saved benchmark**, then click **Resume benchmark**. A paused Playground run is available under **Saved Playground run** and **Resume comparison**. Completed arms remain checkpointed.

Both agents receive the same input and independently materialized synthetic records. The gateway and its configured controls are shared. Version-specific prompts and the gateway's existing variant rules still apply. Accounting offers 20 cases based on five workflows with different amounts and currencies. Each arm includes actual provider requests and usage where recorded. Playground custom messages show the trace and safety evidence without a task-completion judgment. Accounting reconciliation has no monetary blocked-exposure metric because it changes a local reconciliation marker and does not move money. Aggregate comparisons are descriptive per measure.

## Quota and live evidence

The earlier 607 requests and 46,739 tokens were rolling 24-hour project estimates after reserve. Groq’s `remaining-requests` header describes its request window and `remaining-tokens` describes its minute window. Daily token headroom still comes from the shared local ledger. Successful attempts use returned usage. Failed or unknown attempts retain their reservations, and each retry reserves separately. The dashboard timestamps provider observations, expires the two windows independently, and bounds admissions by a fresh provider observation when available. Organization and project limits can overlap. The response does not identify the quota scope of historical ledger entries, and changing a key or scope label does not restore tracked capacity. [Groq rate limits](https://console.groq.com/docs/rate-limits) · [Groq projects](https://console.groq.com/docs/projects)

The bounded live order-tracking conversation saved trace `T-playground-c801adaa4118`. Flagsmith assigned V1 without experiment enrollment. Groq returned a tool call and final response in **2 requests and 1,244 tokens**. The gateway allowed `track_order`. The response reported 998/1,000 requests and 6,940/8,000 minute tokens remaining at observation time. After that check the local batch estimate was 605 requests and 45,495 tokens, or approximately 22 conversations after reserves. A fresh provider daily token balance was unavailable.

Read-only Flagsmith inspection showed experiment 1640 in API state `created` and both business canary flags absent. The 100-customer canary and the financial live inference path remain unverified remotely. No flags or experiment settings were changed during debugging.

## Validation

- Passed 74 targeted tests covering the mocked live Playground for both businesses, route isolation, the 100-customer gate, signed approval and read-back, checkpoint and assignment reuse, quota expiry, gateway policies, corrupted records, repeated tool failures, and budget protection.
- Edge passed the 12-page dashboard acceptance with a local approval fixture and a separate Financial services navigation check across Overview, Run Control, Approvals, and Playground. No live batch was started.
- Ruff and `git diff --check` passed.

## Changed files

- Dashboard workflow and diagnostics in `dashboard/app.py`, `dashboard/data.py`, `dashboard/views.py`, and `dashboard/pages/approvals.py`.
- Configuration and provider isolation in `.env.example`, `src/agentcircuit/config.py`, `src/failsafe/config.py`, `src/agentcircuit/flags.py`, `src/agentcircuit/sim/canary.py`, `scripts/canary_rollout.py`, and `scripts/governance_fixture.py`.
- Quota observation and guarded live entry points in `src/agentcircuit/sim/quota.py`, `src/agentcircuit/llm.py`, `src/agentcircuit/sim/runner.py`, `scripts/run_supervisor.py`, and `scripts/runaway_demo.py`.
- Regression coverage in `tests/test_live_dashboard_recovery.py` and `tests/test_sprint2_runner.py`.
- Operator instructions in `docs/live-dashboard-recovery.md` and `docs/live-canary.md`.
