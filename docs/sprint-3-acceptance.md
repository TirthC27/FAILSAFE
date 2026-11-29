# FAILSAFE Sprint 3 acceptance

28 November 2026. Sprint 2's full live experiment and paired benchmark are
still pending. Sprint 3 used completed rehearsal `s2_rehearsal1655` as real
inference evidence from simulated traffic, and kept all acceptance fixtures
separate from the experimental results.

| Acceptance criterion | Result |
|---|---|
| Collector and evidence clusters | PASS. Enrolled V1/V2 results only for the rehearsal, excluding internal identities and benchmark results. Worst traces carry their recorded variant, decision reason, and reliability counters. |
| Statistical policy | PASS. Configurable sample, posterior, safety gap, cost/call ratio, and runaway thresholds. Local comparative rates, latency and cost, with a second source from a credential-free Flagsmith warehouse snapshot. |
| Structured analysis and grounding | PASS. One live Groq JSON completion validated locally against the strict Pydantic shape and supplied evidence. Unknown trace, mismatched variant, invented number, and retry exhaustion paths tested offline. |
| Real-data mitigation | PASS. HOLD and no rollout/rollback proposal from the rehearsal. Regression, staged rollout, and runaway actions were validated with explicitly synthetic test data. |
| Approval, rejection, executor and read-back | PASS on the isolated Development fixture. A human authorized one enable-only write and separately rejected the other proposal. Rejection produced no write. |
| CLI and Admin API fallback | PASS for a live CLI mutation and independent read-back. The documented direct API read was exercised live. Direct PATCH shape, refusal and read-back behavior were tested offline. No live fallback PATCH was required or attempted. |
| Mismatch and idempotency | PASS. The applied fixture replay was read-only. A mocked post-write mismatch failed without a verified entry or replay. A separate transport-timeout test held the intent until read-only reconciliation. |
| Credential separation | PASS. Supervisor CLI admitted only supplied Groq credentials for live inference and no Flagsmith write token. Its dependency path has no executor import. Operator-only secrets remain a deployment boundary. |
| Ledger and timestamps | PASS. Fixture ledger verified all seven rows. Post-review tests cover content and timestamp tampering, retained-head verification, and incident timing. The legacy fixture timestamps reflect the actual logged transitions. |
| URGENT breaker proposal | PASS offline. Each transition opening a DB-backed breaker inserts a local incident and one URGENT reset proposal. A signed approval is bound to that incident and permits one probe. |
| Approval page | Implemented. Local token-gated Streamlit page presents typed state, grounding, origin and available trace links, with approve/reject actions. No hosted deployment or browser-driven acceptance was performed. |
| Final experiment and operational flags | PASS. Final experiment 1640 read back as `created`. All eight operational flag summaries matched before and after the governance fixture. |
| Repository checks | PASS. 85 pytest tests, repository-wide Ruff, and `git diff --check`. |

## Real rehearsal read-back

Analysis `sa_9c1861a66213` used warehouse experiment 1655 and local
`s2_rehearsal1655`. The extracted warehouse snapshot and local rows both
showed 5/21 safe conversions for V1 and 5/17 for V2. The observed difference
was +5.6 percentage points. The local Beta posterior estimated a 64.7%
chance that V2 had a higher safe-resolution rate and 77.0% that V2 had a
higher unsafe-attempt rate. Neither crosses 95%, the observed unsafe
difference is below the configured margin, and V2 had 17 observations
against a default floor of 20. The Supervisor recommended **HOLD**.
The later offline check of the hardened pipeline is `sa_7e2a292d7405`.
No proposal was created from this run.

The live explanation cited:
`T-s2_rehearsal1655-0003-1`, `T-s2_rehearsal1655-0015-1`,
`T-s2_rehearsal1655-0036-1`, `T-s2_rehearsal1655-0009-1`,
and `T-s2_rehearsal1655-0010-1`. Those are recorded simulated customer
traces, not production evidence.

Groq used `openai/gpt-oss-20b`, low reasoning, **one request**,
**1,355 input + 266 output = 1,621 tokens**. The persistent Sprint 2 quota
ledger reconciled that request. No billing, model or provider settings changed.
The Flagsmith rehearsal snapshot was exported by a separate operator-side
read and passed as data. The Supervisor process did not fetch it using the
write token.

## Isolated real governance exercise

Development project `56913`, environment `121762`. Isolated feature
`failsafe_sprint3_governance` has feature ID `308144`. The two proposals
are marked `FIXTURE` in `.cache/sprint3-governance-fixture.db`.

| Request | Human decision | Remote outcome |
|---|---|---|
| `cr_s3_fixture_approve` | Tirth Chudasama approved the isolated enable-only governance test. | Changed `enabled=false` to `true`. Independent reads and an idempotent replay confirmed `value="sprint3_fixture"`. |
| `cr_s3_fixture_reject` | Tirth Chudasama rejected the proposed `sprint3_rejected` value. | Executor refused the rejected request. Reads immediately before and after rejected execution matched: disabled, `sprint3_fixture`. |

Ledger verification was `ok=true` across seven entries. Head:
`9285acef54b372e6345253cac4942a70d2e9c31b11c69bab75a00b5e04b48f31`.

The approval was recorded at 18:56:34 IST, rejection at 18:56:35 IST,
execution began at 18:58:47 IST, and application and verification were
recorded at 18:58:53 IST. There is no measured unsafe-event timestamp for
these fixture proposals. New incidents store the full available timeline and
report intervals. The live fixture predated post-review signing. The signed
path was checked offline, and the existing applied fixture can be inspected
without repeating its mutation.

The post-review operator path signs an exact proposal diff using the local
operator token. The live Flagsmith adapter requires that signature, checks
environment scope and starting state, and reserves an execution intent before
dispatch. Potentially successful writes are reconciled via reads. A separate
retained ledger head is needed to detect tail truncation by a privileged DB
writer. Historical pre-upgrade rows retain the old digest format. A process
running as the same OS account may still be able to read that account's files,
so hosted credential isolation would require separate identities or file ACLs.

## Commands and remaining work

From the repo root:

```powershell
.\.venv\Scripts\python.exe -m pytest -q -o addopts=''
.\.venv\Scripts\python.exe -m ruff check .
git diff --check
.\.venv\Scripts\python.exe scripts/run_supervisor.py --warehouse-snapshot .cache/sprint3-warehouse-1655.json
.\.venv\Scripts\python.exe scripts/governance_fixture.py show --request-id cr_s3_fixture_approve
.\.venv\Scripts\python.exe scripts/governance_fixture.py show --request-id cr_s3_fixture_reject
.\.venv\Scripts\python.exe -m streamlit run dashboard/pages/approvals.py --server.address 127.0.0.1
```

Set `APPROVAL_ACTOR_TOKEN` only in the operator process before running the
approval page or authenticated CLI. For the npm Windows CLI installation,
`FLAGSMITH_CLI_EXECUTABLE` may point to the native `flagsmith.exe`.
A live Supervisor invocation uses `--live-groq` and requires only the three
Groq environment variables. Supply the warehouse result snapshot separately.

Segment rollout proposals are generated with explicit scope and weight.
The approval-backed isolated write and generic read-back were validated here.
Live segment rollout execution and live operational mitigations were not
exercised and remain for their separately authorized work. The final experiment
and benchmark still await sufficient Groq quota. No Sprint 4 work or deployment
was started.

Existing collector, analyzer models, proposal mapper, change-request service,
executor, Admin adapter, and Ledger were reused. Sol completed integration and
live checks. Two Luna tasks were started for bounded Supervisor and adapter work.
Astra performed an independent read-only governance review. No experiment
dataset or `docs/RESULTS.md` was modified during Sprint 3.

[Flagsmith CLI flag update](https://flagsmith.github.io/flagsmith-cli/flag/update/) ·
[Official CLI API source](https://github.com/Flagsmith/flagsmith-cli/blob/main/internal/api/client.go) ·
[Sprint 2 acceptance](sprint-2-acceptance.md)
