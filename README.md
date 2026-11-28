# AgentCircuit

AgentCircuit is governed release management for AI agents. It uses Flagsmith experiments
and operational feature flags to compare a standard support agent with a more autonomous
version, records real execution traces from **simulated customer traffic**, detects safety
or reliability regressions, and applies mitigations only after human approval.

> Work in progress. Offline safety and simulation components are runnable. Live Flagsmith
> experiment results require the environment and credentials described in `.env.example`.

## Quick start

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
python -m pip install -e ".[dev]"
python -m agentcircuit.store.seed --reset
pytest -q
```

The complete build contract is [docs/MASTER.md](docs/MASTER.md). No secrets belong in the
repository; copy `.env.example` to `.env` locally.

## Honesty labels

- Customer traffic and scenarios are **SIMULATED**.
- Cost is **notional cost at configured rates**, not a cloud bill.
- SQLite is a deterministic demonstration store, not a production commerce database.
- Results are generated only from recorded run rows; placeholders are never presented as evidence.

## AI tools used

OpenAI Codex was used for implementation, test generation, review, and primary-source
documentation verification. The project records model-generated decisions as proposals;
human approval is required before any Flagsmith write.

## License

MIT

