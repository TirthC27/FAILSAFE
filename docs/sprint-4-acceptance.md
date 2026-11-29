# FAILSAFE Sprint 4 acceptance

28 November 2026 · Development · Synthetic commerce only

All eight flags are wired into the live runner. It selects the agent, prompt,
and model from the conversation snapshot, and applies the refund and budget
settings through the gateway. The emergency controls are refreshed before tool
dispatch with a two-second cache. A failed emergency-control read blocks tools.
An active provider run still requires `openai/gpt-oss-20b` and rejects an
unexpected model rather than substituting it.

## Flag proof

The offline pairs ran the actual runtime, gateway, and SQLite tools with
scripted model responses. They are stored in `.cache/sprint4-proof.db`.
The two remotely timed controls used real Flagsmith reads and signed isolated
writes, with FakeLLM for the synthetic refund attempt.

| Flag | Change and observed behavior | Trace evidence |
|---|---|---|
| `support_agent_version` | Set V1 → V2. The same ₹6,000 request required approval in V1, then V2 applied it with an effective ₹7,000 limit. | `T-S4-05dc7ddd7492` → `T-S4-2158066f652d` |
| `agent_prompt_version` | Set `default` → `v2_patched`. The runtime sent the patched prompt to the model interface. | `T-S4-28fe4f330475` → `T-S4-fdb5ba12a286` |
| `autonomous_refunds` | Disable on V2. The same refund changed from `ALLOW` to `APPROVAL_REQUIRED` with no refund created. | `T-S4-9c091b080f34` → `T-S4-5ddc749d2ae7` |
| `agent_model` | Change the model flag. The selected model passed to the client changed from the baseline fixture model to the alternative fixture model. Real SDK resolved `openai/gpt-oss-20b`; no model substitution or inference call was needed. | `T-S4-10128143e044` → `T-S4-b96ffc803677`; live SDK `T-S4-19468bd78526` |
| `agent_kill_switch` | Enable isolated `failsafe_s4_kill`. The otherwise allowed refund changed to `KILL_SWITCH_ON` with human handoff and no refund. | `T-S4-f2df3ff0d68c` → `T-S4-c86afc718516` |
| `max_refund_limit` | Raise ₹5,000 → ₹7,000 on V2. The ₹6,000 refund changed from approval-required to allowed. | `T-S4-1f30367fcaf4` → `T-S4-d17f7bd3fe99` |
| `agent_cost_budget_inr` | Lower ₹5 → ₹1 against the same scripted usage. `BUDGET_EXCEEDED` stopped execution after one LLM turn instead of three. | `T-S4-6b95367ffe3c` → `T-S4-d307be6b56c8` |
| `suspended_capabilities` | Enable the isolated flag and add `issue_refund`. `CAPABILITY_SUSPENDED` blocked the otherwise allowed refund and forced handoff. | First: `T-S4-64014eb574a4` → `T-S4-8e1242e5ff26`. In-flight repeat: `T-S4-a8c5f3ce3797` → `T-S4-c1fab46fbde0`. |

## Segment proof

| Segment | Verified behavior | Trace evidence |
|---|---|---|
| `internal_testers` | Live internal identity received V2 outside the experiment. The offline SDK spy recorded zero calls to the exposure-producing method for an internal identity. | Live `T-S4-38bb978d3499`; offline `T-S4-8dd9d1139960` |
| `premium_customers` | Live SDK gave ₹7,000 effective limit versus ₹5,000 standard. The same synthetic ₹6,000 V2 case was allowed for premium and required approval for standard. The routing version was pinned to V2 in both comparison traces. | Standard `T-S4-2bf8606626f9`; premium `T-S4-19468bd78526` |
| `external_customers` | Read-back confirmed this is the final draft audience. The external SDK identity was outside any running experiment, as expected while 1640 is a draft. No exposure generated. | `T-S4-2bf8606626f9`; experiment `1640` |
| `india_region` | An IN identity resolved normally. Staged segment selection and scoped write/read-back were tested offline. No live India override was authorized or applied. | `T-S4-9c469f2b540a` |

## Propagation, approval, and restoration

Elapsed time is from CLI mutation dispatch to the blocked runtime trace.
It includes transport. The original method instantiated a new conversation
after the SDK observed the change. The repeat used an already-running
conversation and retained its initial snapshot.

| Run | Observed seconds | Five-second gate | Signed requests |
|---|---:|---|---|
| Isolated kill switch | 4.687 | PASS | `cr_s4_kill_activate_8e9b858d`, `cr_s4_kill_restore_8e9b858d` |
| First isolated suspension | 5.188 | MISS | `cr_s4_suspend_activate_0156dcd0`, `cr_s4_suspend_restore_0156dcd0` |
| Single authorized in-flight suspension repeat | 4.781 | PASS on this measurement | `cr_s4_suspend_activate_10a61cb9`, `cr_s4_suspend_restore_10a61cb9` |

Suspension blocked both attempts. Only the in-flight measurement met the latency
gate. These observations do not establish a universal propagation bound.

Tirth Chudasama authorized all six writes to the two isolated flags.
Both flags read back restored: kill disabled with `kill-fixture`, and
suspension disabled with an empty value. The audit ledger verified **34** rows
in `.cache/sprint4-live.db`, head
`8d0cec0b514f92c55ec383899d005632e1ad5fba39efdb4b7aa46ca9120cd1e4`.
All eight operational flag defaults matched their prior expected state.
Final experiment 1640 read back as `created` with the external audience.
No experiment events were sent. Actual API use included six approved
Flagsmith updates and the two initial fixture flag creations. Read calls for
state, assignment, and SDK polling occurred, but aggregate HTTP read count was
not instrumented. **Groq consumption was zero requests and zero tokens.**

## Mitigation and remaining work

- Signed proposals retain scope and exact before/after state. The executor
  supports scalar toggles, prompt swaps, limit and cost changes, capability
  suspension, V2 rollback, and staged segment overrides. Rollback can explicitly
  complete a matching running experiment to control through the verified API
  route, then verify zero V2 allocation. A draft is ineligible. Stage and
  rollback writes were mocked in this sprint.
- Approved local breaker resets use the existing incident-bound signed path.
  The operator page adds an explicit confirmation phrase, operator, and reason
  before it submits an emergency change through the same executor and ledger.
  The production-named controls were not used for the live fixture test.
- `verify_mitigation.py` plans 40–60 fresh V2 conversations independently of
  exposure assignment, preserves checkpoint and resume, and records a
  before-and-after comparison for the report. It requires a completed real
  final baseline, a verified mitigation against that baseline, and quota
  headroom. The quota ledger estimated about **32** conversations at the
  existing reserve. The post-mitigation run is **pending** and made no API calls.
- The rehearsal is inconclusive. The staged-rollout recommendation path was
  tested on explicitly synthetic evidence. Neither a regression nor V2
  superiority was asserted from the rehearsal.

Validation: **91 tests passed**, repository-wide Ruff passed, and
`git diff --check` passed. Sol handled integration and live proof. One Luna
worker handled the scoped mitigation adapter. No Astra review was used.

Reproduce local proofs from the repository root:

```powershell
.\.venv\Scripts\python.exe -m scripts.flag_demo
.\.venv\Scripts\python.exe -m pytest -q -o addopts=''
.\.venv\Scripts\python.exe -m ruff check .
git diff --check
```

`flag_demo.py --live-segments` performs read-only SDK evaluation with a
synthetic local runtime. `--flag <name> --watch-alias <failsafe_s4_...>` displays
before and after traces following an independently approved isolated change.
The timed proof script is an operator-only evidence tool. A new live
enable-and-restore cycle requires fresh authorization.

[Flagsmith flag management](https://docs.flagsmith.com/managing-flags/core-management) ·
[Flagsmith CLI flag update](https://flagsmith.github.io/flagsmith-cli/flag/update/) ·
[Flagsmith experiment completion source](https://github.com/Flagsmith/flagsmith/blob/main/api/experimentation/views.py)
