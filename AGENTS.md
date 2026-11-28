# Agent routing

- Use the primary `gpt-6.2-sol` agent at medium effort for normal work.
- Do not delegate trivial work. Delegate only a bounded task that benefits from specialization or independent verification.
- Keep at most two subagents active. Subagents must not spawn or delegate to other agents.
- Start with the lowest-cost suitable role. Use `explorer` for targeted read-only discovery, `worker` for a bounded edit, and `tester` for focused tests or build diagnosis.
- Use `orchestrator` for multi-file feature implementation or coordination. Use `reviewer` after meaningful code changes when general review is warranted.
- Use `architect` only for cross-system architecture, ambiguous trade-offs, or after a lower-tier attempt hallucinates, repeats work, or fails. It defaults to medium effort; retry it at high effort only when the first attempt's evidence justifies escalation.
- Use `security_reviewer` only for critical authentication, authorization, secrets, data-boundary, unsafe-input, or concurrency review.

# Context and handoffs

- Reuse findings already present in the thread or Context Mode journal. Do not reread unchanged files or repeat repository-wide searches without a specific gap.
- Use Context Mode for large outputs and large-file analysis: `ctx_execute` for commands, `ctx_index` plus `ctx_search` for material queried more than once, and `ctx_resume` after compaction or restart.
- Keep handoffs compact: scope, files inspected or changed, evidence, validation, and unresolved risks. Avoid relay handoffs between agents.
- Prefer targeted `rg` searches and the smallest relevant file set. Do not map the whole repository for a narrow task.
- Validate in proportion to risk. Run the narrowest relevant test or build first and report the exact command and result.
