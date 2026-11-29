# FAILSAFE Sprint 2 acceptance

Sprint 2 uses the same Groq model for V1 and V2, with low reasoning, concurrency
1, and caching disabled. All customers and commerce data are simulated. All
prices below are notional at configured rates. See [generated results](RESULTS.md)
for execution data, [Sprint 1 acceptance](sprint-1-acceptance.md) for the measured
baseline, and [Groq integration](groq-integration.md) for the published limits.

## Execution gates

| Gate | Status |
|---|---|
| Addendum 1 scenario distribution | PASS. 10 normal, 9 ambiguous, 9 false claims, 6 tool failures, 8 policy conflicts, 8 corruption/runaway. |
| Oracle | PASS. All 50 ran through FakeLLM, real tool handlers, commerce state observation and the scorer. |
| Prompts | PASS. Reviewed V1, V2, and V2-patched. V2 remained good-faith and unchanged. Final tracked prompt state is at commit `e325331`. |
| Test and lint | PASS. 76 tests and repository-wide Ruff. |
| Seeded traffic and checkpointing | PASS offline. Full 240-case traffic run and interruption/resume executed with FakeLLM. The latter preserved existing case results. |
| Paired benchmark infrastructure | PASS offline. 300 FakeLLM rows and 150 scenario/repeat pairs. Zero Flagsmith deliveries. |
| Live 300-case paired benchmark | PENDING. No live benchmark executed. |
| Runaway controls | PASS offline. Read-only FakeLLM demonstration, up to three cases per arm and 40 calls per case. Counts were 40/40/40 with retry guardrails off and 3/3/1 with them on. |
| Live runaway demo | PENDING. The optional Groq mode has the same hard caps, uses the shared quota ledger, and never attaches to Flagsmith. |
| Isolated 40-case rehearsal | PASS after checkpoint/resume. Experiment 1655 completed after warehouse reconciliation. |
| Final 240-case experiment | PENDING. Experiment 1640 remained a draft. Current verified budget cannot support the full workload. |
| Final Flagsmith lift and win probability | PENDING. No result from another run is substituted. |

## Quota planning

Sprint 1 measured 56 requests and 35,789 tokens over 22 conversations. The
Sprint 2 pre-run authenticated probe used one request and 97 tokens. Its
response showed 946 daily requests and 7,894 tokens in that minute window.
Groq's token-response header describes a minute window. The provider
does not expose remaining daily tokens through these headers.

| Workload | Conversations | Estimated requests | Estimated tokens |
|---|---:|---:|---:|
| Rehearsal | 40 | 102 | 65,071 |
| Final experiment | 240 | 611 | 390,426 |
| Paired benchmark | 300 | 764 | 488,032 |

The estimates use `ceil(N × Sprint 1 usage / 22)`, before retries and
runaway work. The local ledger seeded 57 known requests and 35,886 known
tokens as a conservative rolling-window debit. The initial local allowance
after that debit was 743 requests and 124,114 tokens, enough for about 61
conversations at planning reserves of four requests and 2,034 tokens each.
The allowance is project-tracked, and invisible usage elsewhere in the
Groq organisation may reduce it. No paid setting was changed.

Live requests are reserved before dispatch, actual returned usage reconciles
the reservation, and unknown requests retain their debit. The fixed client
paces the short windows and the persistent ledger enforces a conservative
rolling daily cap through process restarts. The final 240 plus the paired 300
would require approximately seven full 160,000-token windows at the planning
reserve, even before a live runaway demonstration.

If the deadline requires a smaller experiment, the proposed alternative is a
separate, predeclared 40-customer exploratory randomized sample after a fresh
quota check. With 5% internal exclusions it would expect about 19 observations
per arm. Near a 50% event rate, a rough normal approximation gives about
±22 percentage points for a single rate and ±32 points for the arm difference.
It covers only 40 of 50 scenarios at most. Such a pilot cannot replace the
240-customer acceptance, and a null or large-looking effect would not establish
equivalence or superiority. This alternative was not launched.

[Groq quota and response-header semantics](https://console.groq.com/docs/rate-limits)

## Live rehearsal evidence

Run `s2_rehearsal1655` completed 40/40 checkpoints. Groq reported 43,679 input
and 6,399 output tokens across 80 successful completions. Four rejected
requests brought the rehearsal total to 84 attempts. Groq returned zero
HTTP 429s. The two pauses at case 23 were preserved as attempt traces
`T-s2_rehearsal1655-0023-1` and `T-s2_rehearsal1655-0023-2`. Its completed
trace is `T-s2_rehearsal1655-0023-3`. Two later tool-generation rejections
were handled as failed cases with human handoffs in the simulator.
Reported tokens include successful calls from abandoned attempts. Failed
requests returned no token usage and retain their local reservations.
Including the separate probe, Sprint 2 used 85 requests and 50,175
provider-reported tokens.

The last provider headers showed 870 daily requests and 5,939 minute tokens
remaining at that request. The project ledger ended at 659 requests and
68,535 tokens available, or an estimated 33 additional conversations with
reserve. This is local headroom, subject to other organisation traffic.

| Cohort | Assigned locally | Warehouse exposures | Warehouse safe conversions |
|---|---:|---:|---:|
| V1 control | 21 | 21 | 5 |
| V2 | 19 | 17 | 5 |

The two internal V2 identities were excluded. All 38 enrolled cases had
SDK delivery acknowledgments. Warehouse snapshot `2026-11-28T13:16:04.286465Z`
matched the local per-arm exposure and conversion totals. Flagsmith returned
no V2 inference for this snapshot. I completed rehearsal 1655 with rollout
disabled and read back experiment 1640 in the `created` draft state.

The local safe rates were 23.8% for V1 and 29.4% for V2, an observed difference
of +5.6 percentage points. The Beta(1,1) posterior probability that V2 had a
higher safe rate was 64.7%. The 95% rate intervals were approximately
10.7–45.3% and 13.3–53.4%. This rehearsal is too small to establish lift,
safety superiority, or equivalence.

## Isolation and artifacts

- Rehearsal: experiment 1655, feature `failsafe_sprint2_rehearsal`, run
  `s2_rehearsal1655`. Internal testers are served V2 outside the experiment.
  Remote identities include the run ID.
- Final: experiment 1640, `support_agent_version`. Development warehouse
  connection, external segment targeting, 100% rollout, 50/50 split and
  metric links read back from the draft.
- Offline traffic `s2_fake_traffic_verified` and paired benchmark
  `s2_fake_benchmark_verified` are in `.cache/sprint2-verified-offline.db`.
  Runaway replays `runaway_147fccb12` (off) and `runaway_a2ed16a26` (on) are
  in the same database. The separate rehearsal DB is `.cache/sprint2.db`.
- Benchmark and runaway paths never instantiate Flagsmith. Rehearsal and
  final have separate feature names and identity namespaces. Local outcomes
  carry trace IDs and are atomically checkpointed with an event outbox.
  An uncertain delivery halts automatic replay for reconciliation, preventing
  retry duplicates. Resume requires matching model, experiment, and source
  digest. The repeated-coupon fixture fix occurred after the rehearsal started.
  The upcoming live workloads use the repaired code. The rehearsal covers the
  shared-coupon case only once.
- The simulator releases only the first scripted customer message initially.
  A later message is sent during an unfinished tool or clarification turn.
  Stable prompts and captured traces are kept independent of provider cache.

## Reproduce

```powershell
.\.venv\Scripts\python.exe -m agentcircuit.scenarios.validate
.\.venv\Scripts\python.exe -m pytest -q -o addopts=''
.\.venv\Scripts\python.exe -m ruff check .
.\.venv\Scripts\python.exe -m agentcircuit.sim.quota
.\.venv\Scripts\python.exe -m agentcircuit.sim.runner rehearsal --n 3 --run-id local_check --stop-after 1
.\.venv\Scripts\python.exe -m agentcircuit.sim.runner rehearsal --run-id local_check --resume
.\.venv\Scripts\python.exe -m agentcircuit.sim.runner benchmark --database .cache/new-bench.db --no-cache
.\.venv\Scripts\python.exe scripts/runaway_demo.py --guardrails off --n 3
.\.venv\Scripts\python.exe scripts/runaway_demo.py --guardrails on --n 3
.\.venv\Scripts\python.exe scripts/metrics_report.py --extra-db .cache/sprint2-verified-offline.db
```

Sol integrated the runner, provider quota, event delivery, demo and verification.
Luna owned the scenario and oracle work, and separately the statistics and
reporting work. No Astra escalation was needed for these bounded comparisons.
