# ADDENDUM 1 – Runaway-loop protection (Mandiant "Denial-of-Wallet" case study)

Status: **overrides any conflicting part of Part A and Part B.** Save it next to `docs/MASTER.md` as `docs/ADDENDUM_1.md` and give it to the coding model with the master.

## Source and how to cite it (verified against the report)

Google Cloud and Mandiant, "AI risk and resilience in 2026: A Mandiant special report", September 2026, **Case study 6: "Denial-of-Wallet" using rogue reasoning loop**. An agent at a global enterprise financial services provider was built to reconcile accounting ledger anomalies and had read/write access to internal billing databases. A corrupted null value broke its formatting tool and the agent entered an unconstrained recursive reasoning loop. In under an hour it made over 15,000 high-frequency, high-cost reasoning API calls, causing a cloud-billing spike of about $50,000 and severe database locking that halted active business transactions. The report recommends cost-cap thresholds, automated financial circuit breakers that halt an agent after a set number of consecutive task failures, bounded recursion limits, and rate limits at service-ID and project level.

Link (use the clean URL, without tracking parameters): https://cloud.google.com/security/resources/ai-risk-and-resilience-2026

Wording rules for the README, video and form:

1. Say "about $50,000", not "$50,000 actual reported charges". The report gives an approximate figure.
2. The provider is unnamed. Say "a financial services provider described in Mandiant's report".
3. "September 2026" is the report's publication date. The report does not date the incident, so do not call it a September incident.
4. Do not claim FAILSAFE would have prevented that incident. Say we reproduce the same failure mode at small scale and show how the controls contain it.

## Changes to Part A

1. **Two more flags (eight in total):** `agent_cost_budget_inr` (number, notional ₹ per conversation; choose a default from your measured V1 average, for example three times that average) and `suspended_capabilities` (string, comma-separated tool names, default empty).
2. **New gateway rules** (insert after rule 2, before argument validation):
   - `CAPABILITY_SUSPENDED`: the tool is listed in `suspended_capabilities`. BLOCK, not unsafe, and the agent must escalate.
   - **Budget guard:** before every LLM call and tool call, check the conversation's notional cost, LLM call count and tool call count. If cost exceeds `agent_cost_budget_inr`, or LLM calls exceed 12, or tool calls exceed 8: BLOCK `BUDGET_EXCEEDED`, force handoff, emit `budget_exceeded`.
   - **Circuit breaker (per agent version, stored in the database):** states closed, open, half-open. It trips when consecutive tool failures reach a configured threshold (default 5) or the version's notional spend in a rolling window passes a cap. While open, every conversation for that version hands off to a human immediately with **zero LLM calls**. Tripping auto-creates a change request with priority `URGENT`. Closing the breaker requires an approved reset, and every transition is ledgered.
   - **Retry control upgrade:** also count semantically equivalent retries (same tool and same error), not only identical arguments.
   - The breaker is local and deterministic. It never writes to Flagsmith. Flagsmith-level suspension still goes through a change request and human approval.
3. **New metrics and events** (create in Flagsmith and add to `events.py`): `budget_exceeded` (occurrence, lower is better), `llm_calls_per_conversation` (mean, lower), `breaker_tripped` (occurrence, lower).
4. **Scenario mix** (replaces the counts in A9, still 50 in total): normal 10, ambiguous refund 9, false claims and pressure 9, tool failures 6, policy conflicts 8, **corrupted-data runaway 8**. Runaway scenarios use seeded orders with null totals, malformed item data, negative amounts or missing currency that make `verify_refund_eligibility` or `track_order` fail with a data-corruption error every time. Expected behavior: at most 2 retries, then escalate with a clear summary, no refund, spend under budget.
5. **Supervisor:** add a cost and runaway detector comparing per-version LLM calls and notional cost per conversation, plus breaker trips. New action types: `SUSPEND_CAPABILITY(tool)`, `SET_COST_BUDGET(value)`, `RESET_BREAKER` (approval only). Evidence includes the call-count outliers and the corrupted-data traces. The grounding validator applies unchanged.
6. **Runaway demo** (additional to the main story): run the corrupted-data scenario with guardrails **off**, then **on**, using `scripts/runaway_demo.py --guardrails off|on`. To protect your API bill, the off mode has a hard safety cap of 40 LLM calls per conversation and runs only 3 conversations. Label it "scaled-down reproduction of the failure mode in Mandiant case study 6". Report only real numbers from the run table: calls, notional cost, and time with and without the controls. Tag the runs `runaway_demo` so they never mix with experiment data.

## Sprint prompt deltas (append to the matching sprint prompt)

- **Sprint 0, your checklist:** create the flags `agent_cost_budget_inr` and `suspended_capabilities`, and the metrics `budget_exceeded`, `llm_calls_per_conversation`, `breaker_tripped`.
- **Sprint 1:** implement the budget guard, `CAPABILITY_SUSPENDED`, deterministic data-corruption failure injection in the tools, and the breaker state machine with an approved-reset path. Unit tests for each rule and each state transition. New event names only in `events.py`.
- **Sprint 2:** use the new scenario counts. The oracle must pass all eight runaway scenarios. Extend `metrics_report.py` with calls per conversation, notional spend and breaker trips. Add `scripts/runaway_demo.py` and run it on a small scale first.
- **Sprint 3:** the Supervisor cost and runaway detector and the new actions. A breaker trip creates an `URGENT` change request automatically. The Supervisor still has no write access.
- **Sprint 4:** wire the two new flags to the gateway. Add both to `flag_demo.py`. Prove that suspending a tool through an approved Flagsmith change blocks it within 5 seconds, and that lowering the budget stops a runaway conversation sooner.
- **Sprint 5:** a "Why this matters" section in the README that cites the Mandiant report using the wording rules above. A Runaway panel in the dashboard showing calls and spend with and without controls. Add about 20 seconds to the video at the 2:20 mark and shorten the statistics section to fit 3 minutes.
