# Demo script (about 3 minutes)

Use the local offline dashboard so the walkthrough does not depend on credentials or network availability. Start it from a clean shell after running `python -m scripts.demo_seed`:

```bash
python -m streamlit run dashboard/app.py --server.address 127.0.0.1
```

Reset the demo database before recording with `bash scripts/demo_reset.sh` or `./scripts/demo_reset.ps1` in PowerShell. The local recording needs no Flagsmith configuration changes. If showing the Flagsmith console, use the Development environment with experiment 1640 still in draft, and show the isolated rehearsal results from 1655. Verify the kill switch is disabled and capability suspension is empty before showing the normal operational baseline. Use the local fixture for the approval and read-back clicks. [Flag state reference](flags.md)

## 0:00–0:20 — Why this exists

Show the FAILSAFE title and tagline. Say: “Mandiant described a financial services provider whose agent entered a loop, made over 15,000 calls in under an hour, and caused about a $50,000 cloud-billing spike. FAILSAFE reproduces that failure mode at small scale with a budget guard and circuit breaker; it makes no claim about preventing that real incident.”

## 0:20–0:50 — The release problem

Show overview and explain that V1 and V2 are two simulated customer-support agents. Flagsmith selects the version, while local fixture data demonstrates the review workflow. State clearly that this is synthetic demo data.

## 0:50–1:25 — A proposed action meets policy

Open a trace or gateway decision showing an unsafe refund attempt being blocked. Explain that a blocked attempt is not a completed refund. Point out the policy reason, trace evidence, and handoff. Show a retry or budget control if available.

## 1:25–2:00 — Review evidence

Show the experiment and metrics views. Explain safe resolution, unsafe attempts, blocked refund value, and notional cost. Say: “These fixtures and the current small rehearsal do not establish a winner. The final live experiment is still a draft, and the paired live benchmark is pending.”

## 2:00–2:20 — Supervisor and human approval

Show the rehearsal's HOLD analysis. Switch to the clearly labeled local approval fixture and review its diff. Approve, execute, and show the verified read-back. The fixture writes only to the local demo flag. The earlier isolated Flagsmith governance run is documented in the [Sprint 3 acceptance report](sprint-3-acceptance.md).

## 2:20–2:40 — Runaway protection

Open Runaway protection. Compare the recorded FakeLLM calls and notional cost per incident with guardrails off and on. Explain that offline replays demonstrate the control path and do not estimate production cost or frequency.

## 2:40–3:00 — Close with status

Show the ledger or pending evidence status. State that full live experiment traffic, a paired live benchmark, the manual baseline, and post-mitigation comparison are still pending. Close with: “FAILSAFE makes AI agent releases observable, bounded, and governed.”
