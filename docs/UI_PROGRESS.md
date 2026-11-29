# FAILSAFE UI · Phase 6

The seven production destinations are integrated in the React shell. Phase 6 added an evidence-only public profile with server-side execution gates, a separate synthetic fixture, pinned Python constraints, packaging instructions, and the operator runbook. The production frontend build and local seven-route desktop/mobile reduced-motion smoke passed. The complete pre-change pytest suite passed 134 tests, and new public-gate plus affected projection tests passed afterward. Repository-wide Ruff retains 69 earlier style findings; new Phase 6 Python files pass Ruff. Clean Linux installation, Community Cloud behavior, and live remote operations remain unverified, so readiness is conditional. [Acceptance](FINAL_ACCEPTANCE.md) · [Deployment](DEPLOYMENT.md) · [Runbook](DEMO_RUNBOOK.md)

# FAILSAFE UI · Phase 5

Inspector now joins Trace and Ledger in the React shell. Trace identifiers can be searched and filtered by source, agent version and recorded resolution. A selected execution shows its stored response, ordered request and decision events, tool outcomes, allowlisted scalar arguments, step usage, and a scrubbed replay with a minimap. The full-screen timeline exits on Escape. The source schema has no per-step timestamps, so the interface shows the trace creation time and explicitly labels steps as an ordered sequence. Raw provider diagnostics and private intermediate assistant text are withheld.

Ledger presents connected governance blocks with expandable evidence, redacted actors and recorded hashes. Its verification button calls the existing full-chain verifier through a read-only SQLite adapter. The status is unverified until that check runs, and a changed source file invalidates the displayed result. Business-scoped governance entries still verify against the full source chain.

Protection now groups Runaway and Impact. Runaway uses stored offline call counts and breaker outcomes to draw a geometric execution loop, with local replay, scrubbing and a full-screen mode. Recorded policy flags appear with each trace, and Run Control remains linked for execution limits, budgets, capability suspension, kill-switch behavior and confirmation. Impact compares sums of enrolled stored results by arm, labels blocked refund amounts as simulated exposure and operating cost as estimated, and omits unsupported financial refund amounts.

## Verification

The frontend type check and production build passed. Targeted Python checks passed for the inspection projection, governance chain, existing workspace and runaway scenarios. Microsoft Edge exercised trace search and source changes, selected-trace state after a Streamlit rerun, scrub and replay controls, ledger verification and expanded evidence, both runaway modes, the Protection Ambience Mode, Impact, and 390 px reduced-motion layouts. No new application-generated console errors appeared. The direct-page `/_stcore/health` and `/_stcore/host-config` 404 probes are the previously documented Streamlit behavior.

The browser fixture used `.cache/browser-stabilization-phase5`, backed up offline evidence through a read-only SQLite connection, and wrote only isolated fixture records. Hashes of the original demo, offline and historical databases remained unchanged. The browser made no outbound requests. No live Groq call, remote Flagsmith mutation or deployment occurred.

```text
npm run build
python -m pytest -q tests/test_inspection.py tests/test_dashboard_workspace.py tests/test_governance.py tests/test_scenarios.py
python -m scripts.phase5_browser --url http://127.0.0.1:8518 --screenshots docs/img
```

- [Inspector](img/phase5-inspector.png) · [Ledger](img/phase5-ledger.png) · [Protection](img/phase5-protection.png) · [Impact](img/phase5-impact.png) · [Protection Ambience Mode](img/phase5-protection-ambience.png)

## Remaining limits

- Trace steps have indexes but no recorded per-step timestamps; replay uses an inspection pace rather than execution-time spacing.
- The displayed ledger result checks the recorded chain at verification time. It does not attest to an external anchor unless one was supplied to the verifier.
- Runaway motion represents recorded call counts and the recorded breaker flag. It does not reconstruct unrecorded intermediate operations or a live agent session.
- The fixture had no real financial losses and no live provider execution during this validation. Impact therefore reports simulated blocked amounts and estimated costs only.

Phase 5 stops here. Phase 6, deployment and application-wide refactoring have not begun.

# FAILSAFE UI · Phase 4

Control Plane now combines a verified rollout read-back, pending proposal, local precision draft, live canary controls, quota estimate, recorded runs, and all eight operational flags in the React shell. Each flag shows its purpose, known value and evidence source. The explicit SDK refresh uses the Python Flagsmith SDK and keeps credentials on the server. Slider, toggle and numerical previews stay local. Unsupported slider values remain previews; supported allocations can be transferred to the existing Python approval form. The existing Run Control route remains available for offline rehearsals and detailed outcomes.

Supervisor now presents stored analyses, run metrics and 95% Wilson intervals, cited trace IDs, grounded recommendation details, and exact recorded request diffs. Its lifecycle renders only recorded states; Ambience Mode replays those states and exits on Escape. Deterministic and provider assisted analysis continue through the existing Python runner. Approval and rejection, token validation, exact execution, remote read-back and ledger recording remain in the Python Approvals page. React links there to perform those actions.

## Verification

The frontend type check and production build passed. Forty-five targeted Python tests passed across Control Plane, governance, Supervisor, canary, Flagsmith and the earlier React projections. Microsoft Edge exercised all eight flag disclosures, local slider isolation, mocked SDK read, desktop and 390 px reduced motion layouts, Supervisor Ambience Mode and Escape, and fixture approval, execution, and rejection. The browser reported no application generated console errors. The unauthorized canary test confirmed that a failed Python approval check cannot launch a worker; duplicate command IDs were ignored.

Browser verification used `scripts/stabilization_fixture.py` with a dedicated `.cache/browser-stabilization-phase4` directory, a mocked SDK and admin transport, and offline fixtures. The fixture approval store now follows that directory. The check made zero live Groq calls and zero remote Flagsmith mutations. No deployment occurred.

```text
npm run build
python -m pytest -q tests/test_control_plane.py tests/test_governance.py tests/test_supervisor.py tests/test_canary.py tests/test_flagsmith_admin.py tests/test_flags.py tests/test_dashboard_overview.py tests/test_dashboard_workspace.py
python -m scripts.phase4_browser --url http://127.0.0.1:8517 --channel msedge --screenshots docs/img
```

- [Control Plane](img/phase4-control-plane.png)
- [Supervisor](img/phase4-supervisor.png)
- [Approval Inspector](img/phase4-approval-inspector.png)
- [Supervisor Ambience Mode](img/phase4-supervisor-ambience.png)

## Limits

- A local ledger read-back is historical evidence. An explicit SDK refresh is needed to inspect current remote flag values; no automatic remote polling occurs.
- A trace snapshot can omit a flag. Its value is then shown as unavailable rather than inferred.
- The fixture contained no live canary checkpoint or linked intervention for the sampled Supervisor analysis, so those visual states were checked with isolated Python tests and stored status projections. Live provider execution and remote Flagsmith writes were intentionally not exercised.
- Offline rehearsal controls and detailed canary outcomes remain on the existing Run Control route. Approval actions remain on the existing Python panel to preserve its authorization boundary.

Phase 4 stops here. Inspector and Protection remain for Phase 5.

# FAILSAFE UI · Phase 3

Playground and Evaluation now run inside the React shell. Playground supports V1, V2, and paired execution, with the business selector, scenario presets, optional customer input, saved runs, and the existing inference provider and FakeLLM paths. The execution timeline filters persisted request, agent, gateway, tool and response events. It shows final responses and allowlisted policy settings, and omits intermediate assistant text, raw tool payloads and provider diagnostics. Comparison keeps the recorded variants side by side and can synchronize their scroll positions.

Playground Ambience Mode expands the same trace view. Its replay traverses recorded events at a fixed viewing pace and labels them as recorded replay. Escape exits and restores focus. Playground results arrive after the existing runner returns or saves a checkpoint.

Evaluation keeps the Benchmark and Experiment URLs and presents them as tabs. Benchmark retains scenario counts and selection, allowance estimates, live confirmation, checkpoints, progress, pause and resume. Its chart compares means from complete V1/V2 pairs. Scenario rows link back to stored trace evidence. Experiment separates local outcomes and Bayesian credible intervals, warehouse exposures and safe conversions, recorded canary assignments, and historical verified rollout governance. Missing warehouse data and rollout read-backs appear as unavailable.

The live control uses the app’s configured inference provider. This workspace was configured for 100milionseek. Offline browser verification exercises FakeLLM and the same user-facing runner and checkpoint controls.

## Verification

The frontend type-check and production build passed. Python lint and 25 focused tests passed. Run the existing test entry points from the repository root.

```text
python -m pytest tests/test_dashboard_benchmark.py tests/test_dashboard_overview.py tests/test_design_lab.py tests/test_dashboard_workspace.py
python -m scripts.phase3_browser --url http://127.0.0.1:8501 --channel msedge --screenshots docs/img
```

Use a disposable app data directory containing the rehearsal, warehouse export and offline experiment fixtures. Seed the paused offline benchmark from that directory with `python -m agentcircuit.sim.runner benchmark --business ecommerce --offline-replay --run-id bench_phase3_resume --n 1 --stop-after 1`. The seed exits with status 2 at the expected checkpoint. The browser script accepts a different seeded ID through `--checkpoint`.

Edge verified all three offline execution modes, recorded decision filtering and replay, synchronized scrolling, Escape and focus restoration, checkpoint resume, benchmark scenario inspection, and the rehearsal's warehouse counts. React controls survived result and refresh reruns. Desktop and 390 px reduced-motion checks reported no new browser errors. A loopback-only app and workers made no outbound requests during verification, and the original database hashes matched.

- [Playground desktop](img/phase3-playground-desktop.png)
- [Comparison desktop](img/phase3-comparison-desktop.png)
- [Benchmark desktop](img/phase3-benchmark-desktop.png)
- [Experiment desktop](img/phase3-experiment-desktop.png)

# FAILSAFE UI · Phase 2

Overview and the application shell now use the Phase 1 React component package. The shell provides collapsible desktop navigation, a mobile drawer, the business selector, and a searchable command menu on Ctrl+K. Evaluation groups Benchmark, Experiment and Impact. Control Plane groups Flags and Run Control. Supervisor includes Approvals, Inspector includes Traces and Ledger, and Protection opens Runaway protection. The existing page URLs and production workflows remain available. Design Lab is under **Development**.

Overview reads the selected business and evidence source from the existing SQLite files. A live status requires an active provider worker lease. Metrics describe stored executions, with historical and simulated sources labelled separately. Conversation counts use persisted traces. Safe completion uses scored conversations. Unsafe and blocked actions use recorded gateway decisions. Token totals use reported trace usage when present and scored usage otherwise. Operating cost uses the stored INR estimate from scored conversations.

The traffic inspector separates the last verified Flagsmith read-back, a pending or approved proposal, and a local preview. The pipeline shows the policy paths for allowed, blocked and approval-required requests, and links observed decisions to their traces. Activity links open the relevant Trace or Ledger source. Ambience Mode expands this same pipeline, preserves its evidence labels, and restores focus when closed with Escape.

Overview refresh, source selection, business selection and page navigation use the Streamlit bridge. Allocation previews, command search, rail collapse, inspectors, pipeline exploration, and Ambience Mode stay in React. Overview reads a new local snapshot on explicit refresh and has no background polling.

## Verification

```text
npm run build
python -m pytest tests/test_dashboard_overview.py tests/test_design_lab.py tests/test_dashboard_benchmark.py -k "not live"
python -m scripts.overview_browser --url http://127.0.0.1:8501 --channel msedge --screenshots docs/img
```

Run the frontend build from `components/failsafe_ui/failsafe_ui/frontend` and the Python checks from the repository root. Use `--legacy` with disposable local database copies to verify every existing destination. The Approvals page initializes its fixture store when opened.

The frontend build and Python lint passed. The focused pytest run passed 21 tests with one live-named test deselected. Microsoft Edge verified the desktop shell, every production destination, Design Lab, evidence values, linked traces and ledger records, and the 390 px reduced-motion layout. Preview, disclosure, command menu and Ambience interactions sent zero HTTP requests or Streamlit WebSocket messages. Refresh and evidence selection preserved local React controls.

The browser run recorded no new warnings or errors. The existing Experiment chart emits a Vega scale-binding warning, which also reproduces with the native Experiment view alone. Browser verification used disposable database copies and a loopback-only server. No outbound connections were attempted, and all original database hashes matched.

- [Desktop Overview](img/phase2-overview-desktop.png)
- [Desktop Ambience Mode](img/phase2-ambience-desktop.png)

## Remaining limits

- The local rollout ledger used for the screenshots had no verified allocation or pending proposal. The two states were checked with in-memory evidence. The dashboard treats any recorded read-back as historical and reports current runtime health as unverified when only historical evidence is available.
- The pipeline layout is illustrative. Evidence appears only for recorded decisions, and a linked trace provides the full execution timeline.

# FAILSAFE UI · Phase 1

The **Design Lab** is available under **Development → Design Lab** at `/design_lab`. The Lab includes the eight interaction primitives, the offset-planes motion study, light and reduced-motion previews, and illustrative loading and failure states.

## Build and run

From the FAILSAFE repository root, use Node.js 24 or later with npm to build the frontend.

```text
cd components/failsafe_ui/failsafe_ui/frontend
npm ci
npm run build
cd ../../../..
```

On Windows, from the repository root, use the project’s existing virtual environment.

```powershell
.\.venv\Scripts\python.exe -m pip install -e . -e ./components/failsafe_ui
.\.venv\Scripts\python.exe -m dashboard.serve --port 8501
```

On Linux, use a Python 3.11 or later virtual environment.

```bash
python -m pip install -e . -e ./components/failsafe_ui
python -m dashboard.serve --port 8501
```

Open **http://127.0.0.1:8501/design_lab**. Choose **Overview** in the sidebar to return to the dashboard. In the Lab, use **Next sample** to request a Python fixture, or **Review draft → Save draft** to save a traffic allocation in the current Streamlit session.

## Component and deployment

- The official Components v2 React template was generated and adapted into the `failsafe-ui` Python distribution under `components/failsafe_ui`. A stable Streamlit key and one React root per host preserve local state across reruns. Navigation unmounts the root, and the component cleans up its listeners and pending timer. Returning to the Lab restores the last saved allocation from Streamlit session state. Reloading the browser starts a fresh session.
- The component uses scoped CSS custom properties for its two palettes and layout. Motion presets and the primitives are reusable from the frontend source package.
- Python sends a fixed sample, saved draft, revision, and render count. React emits a trigger for an explicit save or sample request. Validation accepts just the supported payloads and one successful action per revision. Hover, keyboard selection, dragging, disclosure, status previews, theme changes, and animation replay stay local. The lab operates solely on fixtures and in-memory state.
- For Community Cloud, select `streamlit_app.py` as the entry point and Python 3.11 or later. Run the build locally and commit the complete `components/failsafe_ui/failsafe_ui/frontend/assets/` directory with the lockfile and source changes. The root `requirements.txt` installs both local Python packages. The component package includes the Streamlit and Vite manifests, hashed JS and CSS, two Geist fonts, and license notices. The Python wrapper uses the Vite manifest to select the current bundle. Streamlit serves the assets from the installed package. Node is required at build time only. [Streamlit package-based components](https://docs.streamlit.io/develop/concepts/custom-components/components-v2/package-based) · [Community Cloud dependencies](https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/app-dependencies)

## Targeted verification

```text
python -m pytest tests/test_design_lab.py tests/test_dashboard_benchmark.py -k "not live"
python -m scripts.design_lab_browser --url http://127.0.0.1:8501
```

Install the existing `browser` extra and run `python -m playwright install chromium` for the browser check. On Windows, add `--channel msedge` to use installed Microsoft Edge. Add `--screenshots docs/img` to capture the desktop and mobile light previews.

- The frontend build and Python lint passed. The focused pytest run passed 19 tests, with one live-named test deselected. Both local Python packages built as platform-independent wheels.
- Chromium via Microsoft Edge passed the desktop and 390 px mobile checks. The test exercised all eight primitives, keyboard and pointer input, system and preview reduced motion, interrupted disclosure, repeat actions, duplicate suppression, Python prop updates, local state across reruns, cleanup on navigation, and fresh state on refresh. The local launcher produced zero browser console warnings, errors, or failed HTTP responses in the test.
- A second browser check used a non-editable wheel and stock Streamlit with `server.baseUrlPath=failsafe`. The JS, CSS and both WOFF2 requests returned HTTP 200, and the Python callback worked at `/failsafe/design_lab`.
- [Desktop preview](img/design-lab-desktop.png) · [Mobile light preview](img/design-lab-mobile-light.png)

## Remaining limits

- Stock Streamlit 1.67.0 can make two initial `/_stcore` requests relative to a direct page URL and retry at the app base. This was reproduced on Playground and Design Lab. The project's existing local launcher supplies the correct base on the first request.
- The packaged wheel was exercised locally on Windows. The Community Cloud configuration is prepared and deployment has yet to be exercised.
- The current pages still use their existing UI. Lab edits and status previews are illustrative, and saved drafts are scoped to the current browser session.
