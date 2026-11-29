# Live canary and business environments

For the current Streamlit startup and operator workflow, see [Operating the live FAILSAFE dashboard](live-dashboard-recovery.md).

The live default is 100 simulated customers with a target of 90% V1 and 10% V2. Flagsmith assigns each identity via a dedicated business flag. The runner records the received assignment before inference and reuses it on resume. A sample of 100 need not contain exactly 10 V2 assignments. The 75/25, 50/50, 0/100, and 100/0 presets use the same signed approval, execution, read-back, and audit path. Each resume checks the recorded plan and approved split. A changed split requires a new run ID.

| Business | Development routing flag | Results database |
|---|---|---|
| E-commerce | `failsafe_canary_ecommerce` | `.cache/failsafe-canary-ecommerce.db` |
| Financial services | `failsafe_canary_financial` | `.cache/failsafe-canary-financial.db` |

The accounting environment provides scoped ledger retrieval, verification, matching reconciliation, discrepancy investigation, and escalation over synthetic SQLite records. Corrupt or unavailable records exercise the existing retry, spend, and circuit-breaker controls. Reconciliation requires a verified match within the synthetic account, and the kill switch and capability suspension apply at the gateway. The Supervisor uses each business's own run and traces. Canary recommendations are advisory, with rollout proposals reviewed separately through Approvals. The Development operational safety flags are shared. The two canaries send no Flagsmith experiment exposure or conversion events.

## Confirm the free allowance

Use the [Groq account limits](https://console.groq.com/settings/limits) and Billing pages to confirm Free billing and at least the expected limit row before setting the local confirmation variable. The Groq API supplies daily request and minute token limits but cannot attest to the billing plan. All FAILSAFE live canary callers use the existing `LLM_API_KEY` from `.env`, `openai/gpt-oss-20b`, low reasoning, and one in-flight request per shared quota ledger. [Groq rate limits](https://console.groq.com/docs/rate-limits) · [Reasoning support](https://console.groq.com/docs/reasoning)

Sprint 1 measured 56 requests and 35,789 tokens over 22 conversations. At that rate 100 conversations would take about **255 requests and 162,677 tokens**. Admission planning rounds up to four requests and 2,034 tokens per customer, or 400 requests and 203,400 tokens for 100. The batch caps leave 50 requests and 20,000 tokens reserved for interactive and Supervisor work within the project’s conservative 800-request and 160,000-token local daily caps. Plan for at least two quota windows even with an otherwise empty ledger. The accounting workload has no live per-conversation baseline yet. [Sprint 1 evidence](sprint-1-acceptance.md)

A one-request compatibility check consumed 133 input and 42 output tokens. Groq returned one `verify_transaction` call plus 1,000 daily requests and 8,000 minute tokens in the limit headers. The project ledger then showed 657 requests and 66,739 tokens of tracked daily capacity before the batch reserve. The resulting 46,739 batch tokens could admit an estimated 22 more conversations at that moment. The ledger is shared by participating project commands. Other applications using the same Groq organisation can reduce real headroom.

## PowerShell setup and governance

Run from the repository root with the project environment installed. Use the existing project `.env` with its single Groq key, Flagsmith server SDK key, and operator-only Management token. The npm path below is the installed native Flagsmith CLI on this Windows machine.

```powershell
$python = Join-Path (Get-Location) '.venv\Scripts\python.exe'
$env:FLAGSMITH_CLI_EXECUTABLE = Join-Path $env:APPDATA 'npm\node_modules\@flagsmith\cli\node_modules\@flagsmith\cli_windows_amd64\flagsmith.exe'
$env:FAILSAFE_GROQ_FREE_CONFIRMED = '1'
$env:APPROVAL_ACTOR_TOKEN = ([pscredential]::new('operator', (Read-Host 'Enter your local approval token of at least 24 characters' -AsSecureString))).GetNetworkCredential().Password
$actor = 'Tirth Chudasama'

& $python -m agentcircuit.sim.quota
& $python -m scripts.canary_rollout provision --business ecommerce --actor $actor --confirm
& $python -m scripts.canary_rollout provision --business financial --actor $actor --confirm

$proposal = & $python -m scripts.canary_rollout propose --business ecommerce --v2-percent 10 --actor $actor | ConvertFrom-Json
$proposal | ConvertTo-Json -Depth 5
```

Review the exact diff before proceeding. Provisioning is idempotent and creates a control-only flag at 0% V2 when needed. Allocation changes use the signed approval below. To configure financial services, use `financial` in each command and review its separate proposal. To stage, run A/B, roll out fully, or roll back, create a new proposal with `--v2-percent 25`, `50`, `100`, or `0` respectively.

```powershell
& $python -m scripts.canary_rollout approve --business ecommerce --request $proposal.request --actor $actor --reason 'Reviewed the exact Development 90/10 canary split' --confirm
& $python -m scripts.canary_rollout apply --business ecommerce --request $proposal.request --actor $actor
& $python -m scripts.canary_rollout verify
```

If the quota command reports an uninitialized ledger, seed it with a review of the organisation's actual recent usage. Record only usage absent from the local ledger. Repeat after a new outside-use observation with a unique source label.

```powershell
$missingRequests = [int](Read-Host 'Recent requests absent from the local ledger')
$missingTokens = [int](Read-Host 'Recent tokens absent from the local ledger')
& $python -m agentcircuit.sim.quota --source "operator-$((Get-Date).ToString('yyyyMMdd-HHmmss'))" --observed-requests $missingRequests --observed-tokens $missingTokens
```

## Start, resume, and report

```powershell
$run = 'canary_ecommerce_001'
& $python -m agentcircuit.sim.runner canary --business ecommerce --run-id $run --n 100 --v2-percent 10
# If it pauses, check local headroom and resume later with the same approved split.
& $python -m agentcircuit.sim.quota
& $python -m agentcircuit.sim.runner canary --business ecommerce --run-id $run --n 100 --v2-percent 10 --resume
& $python -m scripts.metrics_report --extra-db .cache/sprint2-verified-offline.db --extra-db .cache/failsafe-canary-ecommerce.db --extra-db .cache/failsafe-canary-financial.db
```

A pause preserves completed conversations, prior trace evidence, and saved assignment receipts. A paused, incomplete conversation may need a new attempt with the same identity and a fresh synthetic record. Report aggregates are withheld for incomplete runs. Use **Run Control** to launch a user-confirmed job and watch assignments, completed and pending conversations, quota, and gateway decisions. To authorize remote writes from the dashboard, set `FAILSAFE_ENABLE_LIVE_APPROVALS=1` and export the operator credentials into its localhost launcher before opening **Approvals**.

Resume validates a source digest as well as the applied allocation. Use the original source version for an old checkpoint whose digest differs. Historical records remain reportable.

## Experiment 1640

Authenticated read-back reported API status `created` (draft), feature `support_agent_version`, 100% eligible traffic, and a 50/50 variation split. Authenticated `OPTIONS` advertised PATCH. Its serializer exposes a writable nested `experiment_rollout` and read-only `status`. This supports a draft-only update of the rollout payload, while launch uses a separate endpoint. No PATCH or launch was sent. The isolated canary setup does not need this experiment modified. [Flagsmith experiment setup](https://docs.flagsmith.com/experimentation/set-up-with-a-coding-agent)

## Validation and changed files

- The repository suite passed 97 tests. Focused coverage exercises the five allocation presets, signed approval, rejection, verified read-back, account ownership, budget guard, kill switch, quota concurrency, SDK allocation mismatch, and durable assignment reuse after a pause using explicitly mocked transports. Ruff, Git whitespace checks, and the local secret scan passed.
- Edge passed the 12-page offline acceptance, including approval, rejection, and ledger verification. A separate Streamlit test checked the financial 100-customer and 90/10 defaults, the disabled live launch when no allocation is approved, and the accounting corruption trace through the explicit offline replay.
- Offline accounting run `acct_validation01` safely resolved all five cases. Corruption and persistent failures each escalated after three model calls and recorded retry-loop detection. The metrics generator produced a report from this isolated database.
- No 100-customer simulation ran. The two proposed canary flags were absent in authenticated Development read-back. The operator must provision them and apply signed rollouts. Live canary assignment, remote weight write/read-back, and actual workload consumption remain unverified. Existing experiment and Sprint evidence were preserved.

| Area | Files |
|---|---|
| Dashboard | `dashboard/app.py`, `dashboard/data.py`, `dashboard/views.py`, `dashboard/pages/approvals.py` |
| Runtime and storage | `src/agentcircuit/config.py`, `src/agentcircuit/agents/runtime.py`, `src/agentcircuit/financial.py`, `src/agentcircuit/gateway/policy.py`, `src/agentcircuit/tools/registry.py`, `src/agentcircuit/store/schema.sql` |
| Provider, simulation and quota | `src/agentcircuit/llm.py`, `src/agentcircuit/sim/canary.py`, `src/agentcircuit/sim/quota.py`, `src/agentcircuit/sim/runner.py` |
| Operator, reporting and validation | `scripts/canary_rollout.py`, `scripts/run_supervisor.py`, `scripts/metrics_report.py`, `scripts/browser_acceptance.py`, `tests/test_canary.py` |
| Documentation | `README.md`, `docs/live-canary.md` |
