# FAILSAFE

**When AI fails, your business doesn't have to.**

Companies are putting AI agents in charge of real actions (refunds, ledgers, orders), but they have no safe way to release a new agent version: no staged rollout, no measurement against the old one, no cost circuit breaker and no governed rollback. When an agent change goes wrong, the loss is money moving or money burning, not a typo. FAILSAFE makes shipping an agent as controlled as shipping software, using Flagsmith as the control plane.

In a September 2026 report, Mandiant described a financial services provider whose agent made over 15,000 reasoning API calls in under an hour after entering a rogue loop, causing about $50,000 in cloud-billing spike and severe database locking. FAILSAFE reproduces this failure mode at small scale and demonstrates limits and circuit breakers; it does not claim to have prevented that incident. [Mandiant report, case study 6](https://cloud.google.com/security/resources/ai-risk-and-resilience-2026).

## What FAILSAFE does

FAILSAFE is a release-control and evidence dashboard for AI agents. Flagsmith assigns simulated customer identities to V1 or V2; a deterministic gateway checks each proposed tool action; a Supervisor summarizes recorded outcomes and can propose a mitigation; an authorized person approves any remote flag change. The application includes an e-commerce support-agent example with refund, order, escalation, retry and cost controls.

All traffic in the demo is **SIMULATED**. SQLite is a deterministic demonstration store. Displayed cost is **notional cost at configured rates**, not a provider bill. Read [architecture](docs/architecture.md), [flag behavior](docs/flags.md), and [metric definitions](docs/metrics.md) for details.

```mermaid
flowchart LR
    Customer[Simulated customer] --> Agent[Agent runtime]
    Flagsmith -->|Assignment and controls| Agent
    Agent --> Gateway --> Tools[SQLite tools]
    Agent --> Evidence[Traces and scores]
    Evidence --> Supervisor --> Approval[Human approval]
    Approval --> Executor
    Executor -->|Write and read-back| Flagsmith
    Executor --> Ledger[Hash-chained ledger]
```

| Flagsmith feature | Implementation |
|---|---|
| Identity assignment, segment traits and runtime flags | [`flags.py`](src/agentcircuit/flags.py) |
| Experiment exposure and outcome events | [`events.py`](src/agentcircuit/events.py) |
| Approved management writes and read-back | [`flagsmith_admin.py`](src/agentcircuit/flagsmith_admin.py), [`executor.py`](src/agentcircuit/governance/executor.py) |
| Warehouse evidence and experiment results | [`dashboard/views.py`](dashboard/views.py), [Sprint 2 acceptance](docs/sprint-2-acceptance.md) |

## Evidence status

The final live Flagsmith experiment (ID 1640) remains a draft. A full live experiment, paired live benchmark, manual investigation baseline, and post-mitigation comparison are pending. The existing 40-row rehearsal is exploratory and small; it does not establish V2 superiority or a regression. Offline FakeLLM benchmarks validate infrastructure only and are not live model evidence. See [the generated results report](docs/RESULTS.md), which distinguishes these records and their limitations.

The incident response comparison against a manual baseline is pending. The isolated suspension measurements varied across the acceptance threshold. [Sprint 4 propagation evidence](docs/sprint-4-acceptance.md)

## Run the offline dashboard

Python 3.11 or newer is required. Create a virtual environment from the repository root.

```bash
python -m venv .venv
source .venv/bin/activate  # PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
python -m scripts.demo_seed
python -m dashboard.serve --port 8501
```

The offline dashboard runs on localhost and writes to isolated SQLite demo and run databases. It needs no `.env` file or service credentials. `demo_seed` creates labeled fixture records and can be rerun. If `.cache/sprint2.db` is supplied, the dashboard displays it as prior simulation evidence. The final experiment has no results yet.

Select **Offline FakeLLM replay** in Playground or Run Control for the credential-free workflow. Both pages default to live Groq execution. The [live canary runbook](docs/live-canary.md) covers Development flags, signed approvals, quota, and checkpoint resume for e-commerce and financial services.

For an optional Development flag refresh, export `FLAGSMITH_ENVIRONMENT_KEY` in the shell that starts Streamlit. Export `FLAGSMITH_EXPERIMENT_URL` to show a direct link to the verified Flagsmith results page. The launcher does not load these dashboard options from `.env` automatically.

The live operator panel is available on localhost when explicitly enabled with `FAILSAFE_ENABLE_LIVE_APPROVALS=1`. Configure `FAILSAFE_GOVERNANCE_DB`, a local `APPROVAL_ACTOR_TOKEN` of at least 24 characters and the Development write credential in the operator shell. Keep the write credential with the operator. [CLI and management setup](docs/flagsmith-cli.md)

## Where to look

- [Architecture and data flow](docs/architecture.md)
- [Flags and defaults](docs/flags.md)
- [Metrics and interpretation](docs/metrics.md)
- [Three-minute demo script](docs/demo-script.md)
- [Local dashboard screenshots](docs/img/)
- [Manual investigation baseline](docs/manual_baseline.md)
- [Hackathon submission draft](docs/submission.md)
- [Flagsmith CLI and Management API notes](docs/flagsmith-cli.md)
- [Master build specification](docs/MASTER.md) and [addendums](docs/ADDENDUM_1.md)

## Why this matters

| External evidence | Source |
|---|---|
| Gartner forecasts the cancellation of over 40% of agentic AI projects by the end of 2027 due to escalating costs, unclear business value, or inadequate risk controls. | [Gartner forecast](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027) |
| Mandiant documents a rogue reasoning loop that led to about $50,000 in additional cloud billing at a financial services provider. | [Mandiant case study 6](https://cloud.google.com/security/resources/ai-risk-and-resilience-2026) |
| EY reports that failure and recovery costs often appear after agents scale. | [EY study](https://www.ey.com/content/dam/ey-unified-site/ey-com/en-us/insights/ai/documents/ey-unlocking-agentic-value-a-new-investment-discipline-for-the-agentic-era.pdf) |

## AI tools used

OpenAI Codex was used for implementation, documentation, and review. The Supervisor may generate evidence-grounded proposals; a human approval is required before any Flagsmith write.

## License

MIT
