# Groq integration and free-tier run planning

FAILSAFE uses Groq's OpenAI-compatible endpoint at `https://api.groq.com/openai/v1`
and the fixed model `openai/gpt-oss-20b`. Future V1 and V2 comparisons must use the
same provider, model, reasoning setting, and output-token cap. Keep the key in the
ignored local `.env`.

## Sprint 0 compatibility

On 2026-11-28, the authenticated model read returned 200, and three chat requests
returned 200. A two-step local function-call sequence returned valid tool arguments,
accepted the paired tool-result messages, and produced a strict JSON Schema final
response of `{"total":5}`. The two tool turns used low and medium reasoning, and the
JSON turn used high. Strict structured output is a separate request from tool calling.

| Completion | Effort | Input tokens | Output tokens | Wall time |
|---|---|---:|---:|---:|
| Tool call 1 | low | 157 | 37 | 443 ms |
| Tool call 2 | medium | 181 | 40 | 133 ms |
| Strict JSON final | high | 244 | 89 | 281 ms |

Total was 748 tokens over three completions. These are smoke measurements for tiny
prompts, not representative support-conversation estimates. Use
`python scripts/smoke_groq.py --offline-429` for the synthetic stop-on-429 check.
The live check uses `python scripts/smoke_groq.py` and stops on 429 without retrying.

[Groq model](https://console.groq.com/docs/model/openai/gpt-oss-20b) ·
[Tool use](https://console.groq.com/docs/tool-use) ·
[Structured outputs](https://console.groq.com/docs/structured-outputs) ·
[Reasoning](https://console.groq.com/docs/reasoning)

## Quotas and safe execution

The published free-plan row is 30 requests/minute, 8,000 tokens/minute,
1,000 requests/day and 200,000 tokens/day. The authenticated completion headers
confirmed 1,000 requests/day and 8,000 tokens/minute for this key. The response
does not expose RPM, TPD, or billing tier. Verify those on the Groq Console
Limits and Billing pages before authorizing simulation. Quotas are shared at the
organisation level. A live 429 was not deliberately induced.

For future runs, start at concurrency 1. Apply shared rolling request and token
budgets. Use at most 24 RPM, 6,400 TPM, 800 RPD and 160,000 TPD **after** confirming
the account limits, or reduce each cap to 80% of the corresponding actual limit
if smaller. Estimate input and reserve maximum output tokens before dispatch,
including reasoned output and retried calls. Reconcile estimates against returned
usage and header headroom. Stop admitting work before a daily budget is exhausted.
On a transient 429, wait at least `Retry-After` if supplied, otherwise use the
relevant reset plus bounded exponential backoff with full jitter, with at most
three total attempts. On an exhausted daily quota or an ambiguous 429 that keeps
recurring, stop and checkpoint the run. Never switch providers or billing tiers.
Use a persistent run ID, deterministic assignments, and one idempotent checkpoint
per customer/scenario/variant/repetition. Resume from completed checkpoints after
quota recovery so retries do not resend experiment conversions.

[Groq rate limits and header semantics](https://console.groq.com/docs/rate-limits) ·
[Account limits](https://console.groq.com/settings/limits)

## Estimates for future simulations

Planning assumption: 3 completions per conversation, averaging 1,500 input and
200 output tokens per completion. These are estimates from assumptions. No runs
in this table were executed in Sprint 0. Days assume all 160,000 planned daily
tokens are available to this run and exclude overhead such as retries or shared use.

| Future run | Conversations | Requests | Tokens | Planned days, at least |
|---|---:|---:|---:|---:|
| Mini run | 20 | 60 | 102,000 | 1 |
| Rehearsal | 40 | 120 | 204,000 | 2 |
| Experiment | 240 | 720 | 1,224,000 | 8 |
| Paired benchmark | 300 | 900 | 1,530,000 | 10 |
| Post-mitigation | 40–60 | 120–180 | 204,000–306,000 | 2 |

Commercial reference pricing is USD $0.075 per million uncached input tokens and
$0.30 per million output tokens. Using ₹92.9139/USD from the RBI display dated
2026-11-27 gives `PRICE_IN_PER_1K_INR=0.0069685425` and
`PRICE_OUT_PER_1K_INR=0.02787417`. This works out to about ₹0.048 notional per
conversation under the estimate. Free-tier calls within the free allowance are
expected to incur ₹0 in inference charges. API responses do not verify billing.
Keep `agent_cost_budget_inr` at the existing provisional ₹5 until there is a
measured V1 baseline.

[Groq commercial model pricing](https://console.groq.com/docs/model/openai/gpt-oss-20b) ·
[RBI exchange rate display](https://www.rbi.org.in/home.aspx)
