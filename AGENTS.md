# Agent routing

- Use the primary `gpt-6.2-sol` agent at medium effort for normal work.
- Do not delegate trivial work. Delegate only a bounded task that benefits from specialization or independent verification.
- Keep at most two subagents active. Subagents must not spawn or delegate to other agents.
- Start with the lowest-cost suitable role. Use `explorer` for targeted read-only discovery, `worker` for a bounded edit, and `tester` for focused tests or build diagnosis.
- Use `orchestrator` for multi-file feature implementation or coordination. Use `reviewer` after meaningful code changes when general review is warranted.
- Use `architect` only for cross-system architecture, ambiguous trade-offs, or after a lower-tier attempt hallucinates, repeats work, or fails. It defaults to medium effort; retry it at high effort only when the first attempt's evidence justifies escalation.
- Use `security_reviewer` only for critical authentication, authorization, secrets, data-boundary, unsafe-input, or concurrency review.

# Context and handoffs

- Default to native tools for small file reads, edits, targeted `rg` queries, short command outputs, and simple checks. Limit output at the source with file ranges, narrow paths, or concise flags.
- Use Context Mode for large documentation, extensive build logs, substantial test output, large API responses, or material that needs repeated searches. For one-off analysis of large output, use `ctx_execute` and return only the counts, failures, or excerpts needed to act.
- Use `ctx_index` for material you expect to query repeatedly. Reuse existing indexes and findings. Re-index only after a meaningful source change, and group specific unanswered questions into one focused `ctx_search` call. Skip journal lookups when the active thread already has the answer. Use `ctx_resume` after compaction or restart to recover missing state.
- Scope repository exploration by question and path. Give agents the findings and files they need so they can skip discovery already completed. Read more only when a specific gap remains.
- Keep handoffs compact: scope, files inspected or changed, evidence, validation, and unresolved risks. Avoid relay handoffs between agents.
- Validate in proportion to risk. Run the narrowest relevant test or build first and report the exact command and result.
