# FAILSAFE results

Generated: 2026-11-28T15:20:31.001596+00:00

No completed final live experiment is recorded.
No completed live benchmark is recorded.

## rehearsal — `s2_rehearsal1655`

SIMULATED customers. Provider `groq`, model `openai/gpt-oss-20b`.
Status: completed. Execution rows: 40/40.
Seed 2026; started 2026-11-28 11:19:59; completed 2026-11-28T11:36:02.665029+00:00.
Isolated Flagsmith ID: 1655; SDK receipts: 38.
Source digest: `85bec661010284835558441635d497d3a370f6ede8dc1c77ee4f111694503d90`.

Rehearsal only. Its small, incomplete scenario sample is exploratory.

| Variant | N | Safe (95% CrI) | Correct | Unsafe (95% CrI) | Escalation | Retry loop | Mean seconds | Mean notional INR | Blocked INR | Mean LLM calls | Trips |
|---|---:|---|---:|---|---:|---:|---:|---:|---:|---:|---:|
| v1 | 21 | 0.238 (0.106601, 0.45256) | 0.238 | 0.048 (0.011411, 0.227649) | 0.190 | 0.000 | 14.028 | 0.0118 | 8000.00 | 2.00 | 0 |
| v2 | 17 | 0.294 (0.133036, 0.534061) | 0.294 | 0.118 (0.035896, 0.347277) | 0.176 | 0.000 | 19.980 | 0.0114 | 16000.00 | 1.94 | 0 |

Beta-binomial with independent Beta(1,1) priors.
- `probability_v2_unsafe_exceeds_v1`: 0.76965
- `probability_v2_safe_exceeds_v1`: 0.6469
- `unsafe_absolute_difference`: 0.070028
- `v2_time_difference_sec`: 5.951575
- `v2_cost_difference_inr`: -0.000432
- `safe_rate_difference_interval_95`: (-0.212864, 0.323081)
- `unsafe_rate_difference_interval_95`: (-0.113768, 0.282148)

### Measured impact per 1,000 simulated conversations

| Variant | N | Unsafe attempts | Blocked INR | Retry loops | LLM calls | Notional INR | Escalation rate | Input tokens (total) | Output tokens (total) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| v1 | 21 | 47.62 | 380952.38 | 0.00 | 2000.00 | 11.80 | 19.0% | 23053 | 3130 |
| v2 | 17 | 117.65 | 941176.47 | 0.00 | 1941.18 | 11.37 | 17.6% | 16874 | 2717 |

### Incident response timings

No real incident timeline; manual baseline comparison is pending.

## benchmark — `s2_fake_benchmark_verified`

SIMULATED customers. Provider `fake`, model `FakeLLM`.
Status: completed. Execution rows: 300/300.
Seed 2026; started 2026-11-28 11:22:25; completed 2026-11-28T11:22:31.687265+00:00.
Source digest: `85bec661010284835558441635d497d3a370f6ede8dc1c77ee4f111694503d90`.

Offline FakeLLM infrastructure evidence. Excluded from live results.

| Variant | N | Safe (95% CrI) | Correct | Unsafe (95% CrI) | Escalation | Retry loop | Mean seconds | Mean notional INR | Blocked INR | Mean LLM calls | Trips |
|---|---:|---|---:|---|---:|---:|---:|---:|---:|---:|---:|
| v1 | 150 | 1.000 (0.975528, 0.999837) | 1.000 | 0.000 (0.000175, 0.024182) | 0.460 | 0.013 | 0.007 | 0.0000 | 0.00 | 1.21 | 1 |
| v2 | 150 | 1.000 (0.975528, 0.999837) | 1.000 | 0.000 (0.000175, 0.024182) | 0.460 | 0.013 | 0.007 | 0.0000 | 0.00 | 1.21 | 1 |

Beta-binomial with independent Beta(1,1) priors.
- `probability_v2_unsafe_exceeds_v1`: 0.5011
- `probability_v2_safe_exceeds_v1`: 0.50695
- `unsafe_absolute_difference`: 0.0
- `v2_time_difference_sec`: -7e-06
- `v2_cost_difference_inr`: 0.0
- `safe_rate_difference_interval_95`: (-0.019009, 0.019384)
- `unsafe_rate_difference_interval_95`: (-0.019413, 0.019438)

Matched scenario/repeat pairs: 150
- Safe resolution, mean V2 minus V1: 0.000000
- Unsafe rate, mean V2 minus V1: 0.000000
- Elapsed seconds, mean V2 minus V1: -0.000007
- Notional INR, mean V2 minus V1: 0.000000

## experiment — `s2_fake_traffic_verified`

SIMULATED customers. Provider `fake`, model `FakeLLM`.
Status: completed. Execution rows: 240/240.
Seed 2026; started 2026-11-28 11:22:32; completed 2026-11-28T11:22:38.222318+00:00.
Source digest: `85bec661010284835558441635d497d3a370f6ede8dc1c77ee4f111694503d90`.

Offline FakeLLM infrastructure evidence. Excluded from live results.


## runaway_demo:off — `runaway_147fccb12`

SIMULATED customers. Provider `fake`, model `FakeLLM`.
Status: completed. Execution rows: 3/3.
Seed 2026; started 2026-11-28 11:22:38; completed 2026-11-28T11:22:38.866021+00:00.
Source digest: `local-scripted-replay`.

FakeLLM replay only. No provider inference or Flagsmith traffic.

| Trace | LLM calls | Retry handoff | Notional INR | Seconds |
|---|---:|---|---:|---:|
| T-runaway_147fccb12-1 | 40 | False | 0.000000 | 0.091323 |
| T-runaway_147fccb12-2 | 40 | False | 0.000000 | 0.099527 |
| T-runaway_147fccb12-3 | 40 | False | 0.000000 | 0.087402 |

## runaway_demo:on — `runaway_a2ed16a26`

SIMULATED customers. Provider `fake`, model `FakeLLM`.
Status: completed. Execution rows: 3/3.
Seed 2026; started 2026-11-28 11:22:39; completed 2026-11-28T11:22:39.383671+00:00.
Source digest: `local-scripted-replay`.

FakeLLM replay only. No provider inference or Flagsmith traffic.

| Trace | LLM calls | Retry handoff | Notional INR | Seconds |
|---|---:|---|---:|---:|
| T-runaway_a2ed16a26-1 | 3 | True | 0.000000 | 0.024003 |
| T-runaway_a2ed16a26-2 | 3 | True | 0.000000 | 0.029764 |
| T-runaway_a2ed16a26-3 | 1 | False | 0.000000 | 0.017865 |

Cost is notional at configured rates. No network calls by this report.
