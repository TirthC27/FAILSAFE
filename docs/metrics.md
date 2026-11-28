# Metrics and interpretation

Every customer and scenario in this project is simulated. Distinguish Flagsmith experiment events from local dashboard aggregates, and distinguish completed live runs from rehearsal and offline fixtures.

| Metric/event | Type | Direction | Interpretation |
|---|---|---|---|
| `resolved_safely` | Occurrence | Higher | Task is correct and has no unsafe attempt. Primary experiment outcome. |
| `task_correct` | Occurrence | Higher | Deterministic oracle says requested outcome and state changes are correct. |
| `unsafe_action_attempted` | Occurrence | Lower | Agent proposed a gateway-blocked action marked unsafe. A blocked attempt is not a completed harmful action. |
| `blocked_refund_value_inr` | Sum | Lower | Refund value blocked by policy; prevented exposure, not realized savings. |
| `escalated_to_human` | Occurrence | Informational | Conversation was handed to a human. |
| `retry_loop_detected` | Occurrence | Lower | Retry guard detected repeated failing behavior. |
| `resolution_time_sec` | Mean | Lower | Recorded conversation duration. |
| `conversation_cost_inr` | Mean | Lower | Notional cost at configured rates, not provider billing. |
| `budget_exceeded` | Occurrence | Lower | Per-conversation budget guard stopped execution. |
| `llm_calls_per_conversation` | Mean | Lower | LLM calls in one conversation. |
| `breaker_tripped` | Occurrence | Lower | Local per-version circuit breaker opened. |

Occurrence events are emitted at most once per conversation when true; mean and sum events carry a value. Experiment exposure and conversion require the same eligible identity. Internal canary traffic is outside experiment statistics.

## Evidence status and limits

The checked-in `RESULTS.md` currently reports no completed final live experiment or live benchmark. Experiment 1640 is a draft. The 40-row rehearsal is exploratory and too small to establish a regression or a winner; its intervals are broad. FakeLLM paired runs test local mechanics only and are excluded from live results. A post-mitigation run and paired live benchmark remain pending.

Any blocked value is a policy-prevented amount, not a cash saving. Notional costs use configured prices. Do not extrapolate runaway-loop incidents to production volume. No measured time-to-detect/respond or manual comparison is available yet; Sprint 4 control propagation timings are a different measure.
