# Sprint 5 acceptance

## Local dashboard and evidence

| Workflow | Evidence |
|---|---|
| Overview, Playground, Traces | Edge opened all pages. The scripted false-claim Playground conversation recorded `BLOCK · REFUND_NOT_VERIFIED` in `T-fa647484e12d`. The same decision appeared on Traces. |
| Experiment, Benchmark, Impact, Runaway protection | Views read stored runs and expose their provider, mode, counts and evidence gaps. `s2_rehearsal1655` is the exploratory live Groq rehearsal. `s2_fake_benchmark_verified` and the runaway on/off runs are offline FakeLLM evidence. [Generated results](RESULTS.md) |
| Flags | Displays persisted trace snapshots. Optional Development SDK refresh probes all eight flags and representative identities for all four segments. Sprint 5 browser acceptance used the offline view. [Sprint 4 live evidence](sprint-4-acceptance.md) |
| Supervisor | Displays stored real rehearsal analysis and can run deterministic analysis in a separate process without the write credential. The rehearsal is inconclusive and supports HOLD. The local governance proposals are explicitly marked FIXTURE. [Sprint 3 live evidence](sprint-3-acceptance.md) |
| Approvals and Ledger | Edge rejected `cr_b1cd3ba74306`, leaving the fixture flag enabled, then approved and executed `cr_01d25d514f1b`. The fixture flag became disabled after verified read-back. The rejected request has only `proposal_created` and `rejected`; the approved request has `proposal_created`, `approved`, `execution_started`, `applied` and `verified`. The Ledger Verify action passed for all seven records. |
| Run Control | Edge completed the bounded, three-case FakeLLM run `s2_e90cc3575657`. The controls also expose checkpoints and resume through the Sprint 2 runner. |

[Dashboard screenshots](img/) show the local demo. The approval browser test exercised the real approval service, executor and ledger with a local SQLite flag adapter. Earlier isolated Flagsmith mutation and remote read-back evidence is in the Sprint 3 report. Sprint 5 made zero Groq requests and zero Flagsmith writes.

## Reproduce the checks

Start with the [README setup](../README.md#run-the-offline-dashboard). Install the optional `browser` dependency and use a fresh fixture database. Example for PowerShell with Microsoft Edge installed:

```powershell
python -m pip install -e '.[dev,browser]'
$env:FAILSAFE_DEMO_DB = '.cache/failsafe-demo-browser.db'
python -m scripts.demo_seed --reset
python -m streamlit run dashboard/app.py --server.address 127.0.0.1 --server.port 8515 --server.headless true --browser.gatherUsageStats false
```

Run the following in a second shell. If using Playwright Chromium, first run `python -m playwright install chromium` and omit `--channel msedge`.

```powershell
python -m scripts.browser_acceptance --database .cache/failsafe-demo-browser.db --channel msedge
python -m pytest -q
python -m ruff check .
git diff --check
```

The complete suite passed all 91 tests. Repository-wide Ruff and `git diff --check` passed. A worktree and reachable-history scan checked the configured local credential values and common token and private-key signatures, with zero findings. The scan printed counts only.

A clean local Git checkout and new Python 3.11 virtual environment installed the README dependencies and passed `pip check`, fixture seeding, and Streamlit startup with no `.env` file. A second Edge run passed all 12 pages with no historical databases available. It verified apply/read-back for `cr_8051c70d5cff` and reject-without-mutation for `cr_6dc40710be26`. Run Control created `s2_11a753a0fecd`, and `metrics_report` generated a fresh report from that run.

With the existing evidence databases present, regenerate the report from the repository root:

```powershell
python -m scripts.metrics_report --extra-db .cache/sprint2-verified-offline.db
```

The evidence databases are local and Git-ignored. A credential-free clone can run the whole local demo without them. The checked-in `RESULTS.md` is the generated snapshot of the evidence available in the development workspace.

## Submission checklist

- Dashboard and evidence snapshot, reproducible local reset, architecture and setup, [three-minute demo script](demo-script.md), [manual baseline template](manual_baseline.md), and [submission draft](submission.md) are ready for review. The release tag `v0.1.0-sprint5` is local.
- Experiment 1640 remains a draft. The full Sprint 2 experiment, live paired benchmark, post-mitigation comparison, and manual investigation baseline are pending. The rehearsal establishes neither reliable V2 superiority nor a regression.
- Sprint 4 isolated suspension measured **5.188 seconds** and **4.781 seconds**. One crossed the five-second limit. [Timing and restoration evidence](sprint-4-acceptance.md)
- The Flags page shows effective settings for sample identities. Inspect raw segment rules in the Flagsmith console. The optional live SDK refresh and live operator panel were not re-run for Sprint 5. The demo script is ready to record. Public deployment and submission remain pending authorization.

Integration used the project’s configured Sol (`gpt-6.2-sol`, medium). One Luna worker (`gpt-6-luna`, low) drafted the documentation. The session-wide Context Mode snapshot showed 658.2 KB original and 696.9 KB returned, about 5.9% overhead.
