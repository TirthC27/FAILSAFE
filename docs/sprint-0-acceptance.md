# FAILSAFE Sprint 0 acceptance

Verified on 28 November 2026 in Flagsmith Cloud Development. The final experiment
is still a draft. The isolated experiment passed the matched-event gate.

| Criterion | Status | Evidence |
|---|---|---|
| Package scaffold, installation and import | PASS | Editable `failsafe==0.1.0` installed. The Sprint 0 API lives under `src/failsafe`. Compatibility exports preserve existing later-sprint code. |
| Local config and placeholders | PASS | Groq endpoint/model, concurrency 1, and notional prices validated. Existing MIT license kept. Credential fields are omitted from config repr, and the environment template contains no credential values. |
| Flagsmith wrapper and events | PASS | SDK 6.7.0 verified. The wrapper maps `control` to V1 and preserves V2. All 11 conversion constants are defined. |
| Tests | PASS | Repository pytest suite, 51 passed. |
| Touched Sprint 0 lint | PASS | Ruff checks of the Sprint 0 Python files passed. |
| Repository-wide lint | FAIL | 14 existing findings outside Sprint 0 in `benchmark_plan.py`, `metrics_report.py`, `mini_run.py`, `run_one.py`, and `runaway_demo.py`. |
| Cloud resources | PASS | Project 56913, Development 121762, eight intended flags, four segments, overrides of V2 at 100% and refund limit ₹7,000, and 11 metrics verified. Model flag is `openai/gpt-oss-20b`. Budget remains provisional ₹5. |
| Final experiment separation | PASS | Draft 1640 is `created`, with 100% eligible external traffic and configured V1/V2 allocation. Draft remained unlaunched. |
| SDK key and transient evaluation | PASS | Server-side key successfully resolved live Development flags. Earlier Sprint 0 rate probe returned 200/200 SDK evaluations. |
| Managed warehouse and matched smoke | PASS | Warehouse 13725 is connected. Experiment 1647 measured one exposed and one converted control identity. |
| Smoke completion | PASS | Remote status `completed`, rollout decision `disable`, smoke flag read back disabled. Matched result remains readable. |
| Smoke result marked final by Flagsmith | PENDING | Post-completion result body still reported `is_final=false`. No further polling performed. |
| Groq authentication, model, chat, tools, JSON, usage and timing | PASS | Authenticated model lookup and three completions succeeded. Two separate function turns, paired tool messages, and a strict JSON Schema final response passed. |
| Reasoning settings | PASS | Low, medium and high accepted on the selected Groq model. |
| Groq account quotas and billing tier | PENDING | Authenticated headers confirmed 1,000 RPD and 8,000 TPM. 30 RPM and 200,000 TPD are the published free-plan limits. Account-specific RPM, TPD, and the billing tier require the Groq Console. |
| HTTP 429 behavior | PASS (synthetic) | Synthetic 429 exercised hard stop and `Retry-After`. No intentional live rate-limit exhaustion. |
| Pricing and quota planning | PASS | Commercial INR conversion populated. The Groq guide records quota management and estimates for all five future runs. |
| Secret exposure check | PASS | The three configured credentials matched zero nonignored working files, staged files, or reachable commits. The local dotenv is ignored and untracked. |
| Report, guides, and addendums | PASS | This document, the SDK and CLI references, the Groq guide, plus the master and three addendums. |

## Smoke evidence and isolation

- Isolated flag `failsafe_sprint0_smoke`, experiment `failsafe-sprint0-smoke` (1647).
- Confirmed run identity `failsafe-sprint0-smoke-322444f6a88646a59accdaa9a8faf164`.
  SDK assignment returned `control`, enrolled in 1647. The events POST returned 202
  and contained one exposure and one `resolved_safely` event with that identifier.
- Flagsmith results at 16:11:57 IST showed one newly exposed control identity and one
  converted control identity for metric 1661. Experiment completed at 16:13:11 IST.
- An initial submission using a one-item queue delivered one event. The corrected
  pair used a fresh identifier and a two-item queue. The smoke result reported exactly
  one exposed and one converted control identity.
- The smoke used a separate feature, separate experiment ID, and reserved identity
  prefix. The SDK exposure attaches the specific feature and experiment ID. Warehouse
  conversion events share the metric name, but experiment aggregation joins conversions by
  identity against that experiment's eligible exposure. Keep the smoke prefix reserved and
  use fresh `cust_*` identities for the final rollout.

[Flagsmith SDK and identity join](https://docs.flagsmith.com/experimentation/run-an-experiment) ·
[Flagsmith results API and completion action](https://github.com/Flagsmith/flagsmith/blob/main/api/experimentation/views.py)

## Reproduce locally

Run from the repository root. The Groq live command below makes one model lookup
and three completion requests. The Flagsmith sender requires the isolated smoke
experiment to be running. Experiment 1647 is complete, so use its saved results
in Flagsmith for read-back. The documented sender is intentionally pinned to that
experiment and cannot restart it.

```powershell
.\.venv\Scripts\python.exe -m pip install -e '.[dev]'
.\.venv\Scripts\python.exe -c "import failsafe; from failsafe.events import ALL_EVENTS; assert len(set(ALL_EVENTS)) == 11"
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m ruff check src/failsafe src/agentcircuit/config.py src/agentcircuit/flags.py scripts/smoke_flagsmith.py scripts/smoke_groq.py tests/test_sprint0_scaffold.py
.\.venv\Scripts\python.exe scripts/smoke_groq.py --offline-429
.\.venv\Scripts\python.exe scripts/smoke_groq.py
git check-ignore -- .env .ENV
git ls-files -- .env .ENV
```

For independent Flagsmith read-back, select project **failsafe** → **Development**
→ **Experiments**, then open `failsafe-sprint0-smoke` and
`support-agent-v2-rollout`. API routes and credential separation are documented
in [the CLI guide](flagsmith-cli.md).

## Execution scope

Sol coordinated the Sprint 0 work and verified live providers. One Luna
worker implemented the local scaffold and variant-mapping tests. Context Mode
was used for source inspection and verification output. The application-wide
legacy import migration remains outside Sprint 0. There were no later-sprint
feature edits, simulation runs, or deployment changes in this pass.

Context Mode reported 0 B net savings for the cumulative session at 131 calls.
Its largest indexed result reduced 59.6 KB to 100 B on that individual call.

## Files and remote resources changed

- Local configuration and scaffold: ignored `.env` (two notional prices and
  concurrency only), `.env.example`, `.gitignore`, `pyproject.toml`, and
  `README.md`.
- Package and tests: `src/failsafe/{__init__,config,events,flags}.py`,
  `src/agentcircuit/{config,flags}.py`, and `tests/test_sprint0_scaffold.py`.
- Probes: `scripts/smoke_flagsmith.py` and `scripts/smoke_groq.py`.
- Docs: `docs/MASTER.md`, `docs/ADDENDUM_1.md`, `docs/ADDENDUM_2.md`,
  `docs/ADDENDUM_3.md`, `docs/flagsmith-sdk-notes.md`, `docs/flagsmith-cli.md`,
  `docs/groq-integration.md`, and `docs/sprint-0-acceptance.md`.
- Flagsmith Development: updated `agent_model`, created the disabled-by-default
  smoke feature and its keyed variant, and created, started, and completed
  smoke experiment 1647. Existing metric 1661 and warehouse 13725 were reused.
