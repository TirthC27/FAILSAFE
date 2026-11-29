# Hackathon submission draft

## Project

**FAILSAFE — When AI fails, your business doesn't have to.**

FAILSAFE helps teams release AI support agents that can take actions such as issuing refunds. Flagsmith assigns simulated customers to agent versions and controls prompts, models, refund limits, and emergency safeguards. Before a tool can change an order or move money, a deterministic gateway checks the request against business policy. Every decision is captured in a trace. A Supervisor reviews recorded outcomes and can propose a mitigation with supporting evidence. An operator reviews the exact change before a scoped executor writes to Flagsmith, verifies the resulting state, and records it in a tamper-evident ledger. The Streamlit dashboard lets reviewers follow this workflow locally from a simulated customer conversation through approval and verification. The current exploratory rehearsal combines simulated customers with live Groq inference and isolated Flagsmith telemetry. The final experiment remains a draft, and the full live benchmark and post-mitigation comparison are pending. The offline demonstration runs without provider credentials.

## Problem

Teams are shipping AI agents that can move money, change orders, and incur large model bills, but a prompt or model change is difficult to compare, limit, and roll back safely. Mandiant's September 2026 report describes a financial services provider whose accounting agent made over 15,000 calls in under an hour and caused about a $50,000 billing spike after a rogue loop. FAILSAFE recreates the failure mode at small scale; it does not claim to have prevented the reported incident. [Source](https://cloud.google.com/security/resources/ai-risk-and-resilience-2026).

## Solution and Flagsmith use

FAILSAFE uses Flagsmith as the control plane for agent version, prompt, model, refund autonomy, capability suspension, budget and emergency controls. Simulated customer identities can be split between V1 and V2. A deterministic gateway checks tool calls, a Supervisor analyzes measured traces and proposes mitigations, and human approval gates remote flag changes. A verified read-back and hash-chained ledger record the outcome.

## Evidence and current status

All demo traffic is simulated. The final live experiment, Flagsmith experiment 1640, remains a draft. The full live experiment, paired live benchmark, manual investigation baseline, and post-mitigation comparison remain pending. Existing local rehearsal and FakeLLM fixtures are clearly marked exploratory/infrastructure evidence; they do not establish a winning agent or a measured time saving. Refer to [RESULTS.md](RESULTS.md) for the generated evidence and caveats.

## AI disclosure

OpenAI Codex was used for implementation, documentation, and review. Human approval is required before any Flagsmith write.

## How to run it

Create a Python virtual environment and install the project with `python -m pip install -e ".[dev]"`. Run `python -m scripts.demo_seed` and start Streamlit with `python -m streamlit run dashboard/app.py --server.address 127.0.0.1`. The local dashboard needs no credentials. The README covers optional operator configuration. [Setup instructions](../README.md#run-the-offline-dashboard)
