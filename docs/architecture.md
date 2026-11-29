# Architecture

FAILSAFE demonstrates controlled releases for AI agents using Flagsmith as the configuration and experiment control plane. The example product is an e-commerce support agent; the release-control workflow is the product.

## Data flow

1. A simulated customer identity and traits are evaluated against the `support_agent_version` experiment flag. A live Flagsmith SDK evaluation records exposure; offline dashboard fixtures do not.
2. The agent runtime selects a prompt and model from the resolved flag snapshot and proposes tool calls.
3. The deterministic gateway validates each call against capabilities, argument rules, refund eligibility, approvals, retry limits, cost budget, circuit-breaker state, and emergency controls.
4. Allowed tools act on the local SQLite mock store. Traces, decisions, outcomes and run metadata are recorded for review.
5. The scorer calculates task correctness and safe resolution from deterministic scenario expectations. The Supervisor analyzes stored evidence and can file a proposal.
6. A human reviews the proposed before/after state. The approved executor applies a scoped Flagsmith change, reads it back, and records the result in the hash-chained ledger.

The Supervisor has read-only configuration access. The approval service and executor own write access. The offline demo uses seeded local records and does not call Flagsmith or an LLM provider.

## Main components

| Component | Responsibility |
|---|---|
| Flagsmith | Feature flags, segments, experiment assignment, exposure and conversion metrics |
| SQLite store | Synthetic commerce data, traces, gateway decisions, approvals, run metadata, ledger |
| Agent runtime | Runs V1 or V2 against the configured model interface and records a trace |
| Gateway | Deterministic policy enforcement before tool side effects |
| Simulator and scorer | Generates simulated traffic and evaluates expected state changes |
| Supervisor | Computes statistics, retrieves trace evidence, grounds explanations and proposes actions |
| Governance | Human approval, scoped executor, read-back verification and tamper-evident ledger |
| Streamlit dashboard | Local review of runs, traces, flags, proposals, approvals and ledger |

## Run and evidence boundaries

Run the local dashboard with `python -m streamlit run dashboard/app.py --server.address 127.0.0.1`. It does not require `.env`. The seed command `python -m scripts.demo_seed` creates label-isolated demo records. An existing `.cache/sprint2.db` is optional and remains separate evidence.

All customer activity is simulated. The final live experiment 1640 remains a draft. A full live experiment, paired live benchmark, manual baseline, and post-mitigation comparison remain pending. The small rehearsal is exploratory; synthetic FakeLLM runs are infrastructure fixtures. Consult [RESULTS.md](RESULTS.md) for run IDs and provenance.
