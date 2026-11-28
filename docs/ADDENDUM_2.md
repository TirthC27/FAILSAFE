# ADDENDUM 2 – Business case and impact (sourced numbers only)

Status: copy and spec for the README, the video and the submission form. Every external number below was checked against its source on Nov 28, 2026. Forecasts are forecasts; say so.

## The cause in three sentences

Companies are putting AI agents in charge of real actions (refunds, ledgers, orders), but they have no safe way to release a new agent version: no staged rollout, no measurement against the old one, no cost circuit breaker and no governed rollback. When an agent change goes wrong, the loss is money moving or money burning, not a typo. FAILSAFE makes shipping an agent as controlled as shipping software, using Flagsmith as the control plane.

## Evidence table

| Claim (use this wording) | Source |
| --- | --- |
| Over 40% of agentic AI projects will be canceled by the end of 2027 because of escalating costs, unclear business value or inadequate risk controls (Gartner forecast) | https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027 |
| Gartner forecasts guardian agents (AI that monitors and constrains other agents) will make up at least 10 to 15% of the agentic AI market by 2030. Our Supervisor plus gateway is this category | https://www.gartner.com/en/newsroom/press-releases/2025-06-11-gartner-predicts-that-guardian-agents-will-capture-10-15-percent-of-the-agentic-ai-market-by-2030 |
| A financial services provider's accounting agent made over 15,000 expensive API calls in under an hour, causing about a $50,000 billing spike and database locking (Mandiant, Case study 6) | https://cloud.google.com/security/resources/ai-risk-and-resilience-2026 |
| IBM 2026 Cost of a Data Breach: more than 20% of organizations reported a breach targeting AI models or applications; the global average breach cost is $4.99 million. Use only as evidence of the AI governance gap, not as the cost of our problem | https://newsroom.ibm.com/2026-07-29-ibm-study-one-in-four-malicious-breaches-are-ai-enabled,-costing-companies-6-million-on-average |
| EY: most companies budget only token and API costs for agents, while failure and recovery costs tend to appear later as agents scale | https://www.ey.com/content/dam/ey-unified-site/ey-com/en-us/insights/ai/documents/ey-unlocking-agentic-value-a-new-investment-discipline-for-the-agentic-era.pdf |

## Claims NOT to make

1. No invented market size or "billion-dollar TAM". Do not multiply forecasts together.
2. Do not present IBM breach costs as losses from agent regressions. They measure security breaches, a different problem.
3. Do not claim FAILSAFE would have prevented the Mandiant incident or any real company's loss.
4. Do not state projected savings as facts. Projections must show their inputs and say "based on simulated traffic".
5. Do not use blog-post statistics (for example spend-share or growth-rate figures from secondary blogs) that you cannot trace to a primary source.

## Your own numbers are the strongest numbers

Flagsmith's hosts said real value and interesting experiments impress them more than size. So lead with measured results from `docs/RESULTS.md`, and use two or three sourced statistics for context.

**Impact page (Streamlit) and `RESULTS.md` additions**

- Per 1,000 conversations, from the run table: unsafe attempts per version, blocked refund value in ₹, retry loops, LLM calls, notional cost, escalation rate.
- **Projection widget:** inputs are monthly conversation volume, share of traffic on the new version, and average order value. Outputs are `volume × share × measured rate`, with 95% credible intervals from the posterior. Always display the inputs, the measured rates, the run id, and the label "Projection from simulated traffic. Your rates will differ."
- **Do not extrapolate runaway loops to production volume.** Rare events cannot be scaled honestly. Show per-incident results only: LLM calls and notional cost with guardrails off versus on, from the `runaway_demo` runs.
- Time to detect and respond: Supervisor timestamps versus your recorded manual baseline.

## Where the story goes

- **README, first screen:** the three-sentence cause, then the Gartner and Mandiant lines with links, then your measured headline numbers.
- **Video, 0:00 to 0:15:** the Mandiant incident in one sentence, then the ₹8,000 refund.
- **Submission form:** problem, who has it (teams shipping agent changes in e-commerce, fintech and banking support or back-office), how Flagsmith is the control plane, and what was measured.

## Sprint 5 delta

Add the Impact page and the per-1,000 tables to the dashboard and to `metrics_report.py`, add the "Why this matters" section with the evidence table above, and verify that every number in the README exists either in this table with its link or in `docs/RESULTS.md`.
