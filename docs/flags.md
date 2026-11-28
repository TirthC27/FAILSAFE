# Flags and behavior

Flagsmith is the release control plane. The local demonstration may show seeded flag examples; those values are not a live read-back. The final experiment is draft 1640 and has not collected final live traffic.

| Flag | Purpose | Safety behavior |
|---|---|---|
| `support_agent_version` | Routes an eligible identity to V1/control or V2/variation | Internal identities can be served V2 outside the experiment; do not count these as experiment exposures. |
| `agent_prompt_version` | Selects the standard or reviewed V2 prompt | `v2_patched` adds explicit verification and authority-claim checks. |
| `autonomous_refunds` | Controls V2 refund autonomy | When off, V2 refunds require approval. |
| `agent_model` | Selects the model identifier for subsequent conversations | Runtime validates the configured model; no silent substitution. |
| `agent_kill_switch` | Emergency control for side-effect tools | Enabled state blocks side effects and hands off to a human. |
| `max_refund_limit` | Configures the refund threshold | Gateway clamps the value to its hard cap. |
| `agent_cost_budget_inr` | Per-conversation notional spend limit | Cost guard stops further execution and hands off when exceeded. |
| `suspended_capabilities` | Comma-separated suspended tool names | Listed capability is blocked and handed off. |

Additional deterministic local controls include the per-version circuit breaker, tool/LLM call ceilings, and retry protection. These controls do not grant the Supervisor permission to write to Flagsmith.

## Segments

- `internal_testers`: internal canary identities served V2 outside experiment measurement.
- `external_customers`: intended audience for experiment 1640.
- `premium_customers`: can receive a scoped refund-limit override.
- `india_region`: optional region for staged rollout.

Sprint 4 verified the segment behavior described in [its acceptance report](sprint-4-acceptance.md). No live India override was applied. Treat any local dashboard values as demonstration data until independently read back from Flagsmith.

For verified command syntax, credential separation, and Management API routes, see [flagsmith-cli.md](flagsmith-cli.md).
