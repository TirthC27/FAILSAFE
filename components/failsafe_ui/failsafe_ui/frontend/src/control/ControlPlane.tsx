import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Activity, ArrowRight, Expand, Minimize2, ShieldAlert } from "lucide-react";
import { PrecisionSlider } from "../components/controls";
import { MorphingContainer } from "../components/disclosure";
import { ConfirmationControl, SpatialTooltip } from "../components/feedback";
import { useStillMotion } from "../motion/presets";
import { follow } from "../console/links";
import type { ConsoleAction, Go, Href } from "../console/types";
import type { Allocation, Analysis, ControlData, Flag, Request } from "./types";
import "../styles/control.css";

type Command = { operation: "refresh" | "read_remote" | "stage_rollout" | "start_canary" | "pause_canary" | "analyze"; weight?: number; count?: number; resume?: string | null; confirmed?: boolean; run?: string; source?: string; assisted?: boolean };

export function ControlPlane({ data, business, businessId, go, href, send, ambience, setAmbience }: {
  data: ControlData; business: string; businessId: string; go: Go; href: Href;
  send: (event: ConsoleAction) => void; ambience: boolean; setAmbience: (value: boolean) => void;
}) {
  const [waiting, setWaiting] = useState<string | null>(null);
  const [localNotice, setLocalNotice] = useState<string | null>(null);
  const pending = waiting !== null && waiting !== data.ack;
  useEffect(() => { if (waiting === data.ack) setWaiting(null); }, [waiting, data.ack]);
  function dispatch(command: Command) {
    if (pending) return;
    const request = Array.from(crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, "0")).join("");
    setWaiting(request);
    setLocalNotice(null);
    send({ type: "control", request, page: data.kind, business: businessId, ...command });
  }
  const onRefresh = () => dispatch({ operation: "refresh" });
  return <main className="control-plane workspace">
    <header className="control-header">
      <div><div className="micro workspace-kicker">{business} / operational governance</div>
        <h1>{data.kind === "flags" ? "Control Plane" : "Supervisor"}</h1>
        <p>{data.kind === "flags" ? "Inspect verified allocation, compose a local rollout draft, and control simulated canaries." : "Recorded findings, evidence and human decisions in one governance view."}</p>
      </div>
      <button type="button" className="work-secondary" onClick={onRefresh} disabled={pending}>Refresh evidence</button>
    </header>
    {(data.notice || localNotice) && <p className="control-notice" role="status">{localNotice || data.notice}</p>}
    {data.kind === "flags" ? <FlagWorkspace data={data} business={business} go={go} href={href} dispatch={dispatch} pending={pending} setLocalNotice={setLocalNotice} />
      : <SupervisorWorkspace data={data} business={business} go={go} href={href} ambience={ambience} setAmbience={setAmbience} dispatch={dispatch} pending={pending} />}
  </main>;
}

function AllocationView({ allocation, draft }: { allocation: Allocation; draft: number }) {
  const applied = allocation.applied;
  const proposed = allocation.proposed;
  return <div className="allocation-comparison">
    <div className="allocation-card"><span className="micro">Last verified read-back</span><strong>{applied ? `V2 ${applied.weight}%` : "Unavailable"}</strong>
      <div className="traffic-bar" style={{ "--v2": `${applied?.weight ?? 0}%` } as React.CSSProperties}><span /><span /></div>
      <small>{applied ? `${applied.request} · ${applied.date ?? "time unavailable"}` : "No verified allocation in the local ledger"}</small></div>
    <div className="allocation-card"><span className="micro">Pending or approved proposal</span><strong>{proposed ? `V2 ${proposed.weight}%` : "None"}</strong>
      <div className="traffic-bar" style={{ "--v2": `${proposed?.weight ?? 0}%` } as React.CSSProperties}><span /><span /></div>
      <small>{proposed ? `${proposed.request} · ${proposed.status}` : "No open request"}</small></div>
    <div className="allocation-card draft"><span className="micro">Local draft · not applied</span><strong>V2 {draft}%</strong>
      <div className="traffic-bar" style={{ "--v2": `${draft}%` } as React.CSSProperties}><span /><span /></div>
      <small>V1 {100 - draft}% / V2 {draft}% · slider changes stay in this browser</small></div>
  </div>;
}

function FlagWorkspace({ data, business, go, href, dispatch, pending, setLocalNotice }: {
  data: Extract<ControlData, { kind: "flags" }>; business: string; go: Go; href: Href;
  dispatch: (command: Command) => void; pending: boolean; setLocalNotice: (value: string) => void;
}) {
  const [draft, setDraft] = useState(data.allocation.proposed?.weight ?? data.allocation.applied?.weight ?? 0);
  const [count, setCount] = useState(100);
  const [resume, setResume] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const active = data.runs.find(run => run.active);
  const checkpoint = data.runs.find(run => run.id === resume);
  const approved = data.allocation.applied?.weight === draft && (!checkpoint || checkpoint.verifiedRollout === data.allocation.applied?.request);
  const executable = data.weights.includes(draft) && approved && data.providerReady && confirmed && !pending && (!checkpoint || !checkpoint.active);
  return <>
    <section className="control-section">
      <div className="control-heading"><div><span className="micro">01 / Traffic</span><h2>Deployment allocation</h2></div><span className="control-quiet">{data.flag} · Development</span></div>
      <AllocationView allocation={data.allocation} draft={draft} />
      <div className="control-draft-row"><div><PrecisionSlider label="Proposed V2 allocation" value={draft} onChange={setDraft} step={1} unit="%" />
        <p className="control-quiet">Approval supports {data.weights.join(", ")}% V2. Other positions are visual previews.</p></div>
        <div className="control-draft-actions"><ConfirmationControl label="Take draft to approvals" prompt={`Prepare V1 ${100 - draft}% / V2 ${draft}% for the Python approval form. No remote configuration changes here.`} confirmLabel="Prepare draft" disabled={pending || data.publicDemo || !data.weights.includes(draft)} onConfirm={() => dispatch({ operation: "stage_rollout", weight: draft })} />
          <a href={href("approvals")} onClick={event => follow(event, () => go("approvals"))}>Open approvals <ArrowRight size={14} /></a></div></div>
    </section>
    <section className="control-section"><div className="control-heading"><div><span className="micro">02 / Execution</span><h2>Canary run control</h2></div><span className="control-quiet">Simulated customers</span></div>
      <div className="run-control-grid"><div className="run-form">
        <label>Customers <input type="number" min={1} max={240} value={count} onChange={e => setCount(e.currentTarget.valueAsNumber)} /></label>
        <label>Checkpoint <select value={resume} onChange={e => setResume(e.currentTarget.value)}><option value="">Start a new run</option>{data.runs.filter(run => run.status === "running" && !run.active).map(run => <option key={run.id} value={run.id}>{run.id}</option>)}</select></label>
        <label className="control-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.currentTarget.checked)} /> I confirm this simulation fits the free allowance</label>
        <p className="control-quiet">{data.quota ? `Local estimate: ${data.quota.requests.toLocaleString()} requests and ${data.quota.tokens.toLocaleString()} tokens remain; approximately ${data.quota.plannedConversations} conversations.` : "No tracked quota observation is available."}</p>
        {!approved && <p className="control-warning">The verified allocation must match this draft and any saved checkpoint.</p>}
        {!data.providerReady && <p className="control-warning">{data.publicDemo
          ? "Live canary execution is disabled in the public evidence demo."
          : "The live provider is not configured."}</p>}
        <ConfirmationControl label={resume ? "Resume canary" : "Start canary"} prompt={`Run ${resume ? "the saved checkpoint" : `${count} simulated customers`} at V2 ${draft}% using the configured provider and confirmed allowance?`} confirmLabel={resume ? "Resume" : "Start"} disabled={!executable} pending={pending} onConfirm={() => dispatch({ operation: "start_canary", weight: draft, count, resume: resume || null, confirmed })} />
        <a href={href("run_control")} onClick={event => follow(event, () => go("run_control"))}>Offline rehearsal and detailed outcomes <ArrowRight size={14} /></a>
      </div><div className="run-list"><h3>Recorded canary jobs</h3>{data.runs.length ? data.runs.map(run => <div className="run-entry" key={run.id}><div><strong>{run.id}</strong><small>{run.active ? "Worker active" : run.status} · {run.done}/{run.planned} completed · {run.provider}</small></div>{run.active && <ConfirmationControl label="Pause" prompt="Request pause after the current conversation completes?" confirmLabel="Request pause" pending={pending} onConfirm={() => dispatch({ operation: "pause_canary", run: run.id })} />}</div>) : <p className="control-quiet">No live canary runs are recorded.</p>}</div></div>
    </section>
    <section className="control-section"><div className="control-heading"><div><span className="micro">03 / Runtime</span><h2>Operational flags</h2></div><button type="button" className="work-secondary" disabled={pending || !data.sdkConfigured} onClick={() => dispatch({ operation: "read_remote" })}>Read live SDK values</button></div>
      <p className="control-quiet">Each value names its source. SDK reads are explicit and read only; trace snapshots may be historical.</p>
      <div className="flag-grid">{data.flags.map(flag => <FlagCard key={flag.name} flag={flag} go={go} href={href} setLocalNotice={setLocalNotice} />)}</div>
    </section>
  </>;
}

function FlagCard({ flag, go, href, setLocalNotice }: { flag: Flag; go: Go; href: Href; setLocalNotice: (value: string) => void }) {
  const [preview, setPreview] = useState<unknown>(flag.value);
  const special = flag.name === "agent_kill_switch" || flag.name === "suspended_capabilities";
  const known = flag.value !== null && flag.value !== undefined;
  const value = (input: unknown) => input === null || input === undefined ? "Unavailable" : typeof input === "object" ? JSON.stringify(input) : String(input);
  return <div className="flag-card" data-risk={special}>
    <MorphingContainer title={flag.name.replaceAll("_", " ")} summary={known ? `Recorded ${value(flag.value)}` : "No recorded value"} icon={special ? <ShieldAlert size={18} /> : <Activity size={18} />}>
      <p>{flag.purpose} <SpatialTooltip label={`About ${flag.name}`}>{flag.purpose}</SpatialTooltip></p>
      <dl className="flag-facts"><div><dt>Known value</dt><dd>{value(flag.value)}</dd></div><div><dt>Evidence</dt><dd>{flag.evidence ? `${flag.evidence.source} trace ${flag.evidence.trace}` : "No trace snapshot"}</dd></div></dl>
      {typeof flag.value === "boolean" && <button type="button" role="switch" aria-checked={Boolean(preview)} className="flag-toggle" onClick={() => { setPreview(!preview); setLocalNotice("Local visual preview only. Submit a change through Approvals."); }}><span /> Preview {preview ? "on" : "off"}</button>}
      {typeof flag.value === "number" && <label className="flag-number">Local numerical preview <input type="number" value={typeof preview === "number" ? preview : flag.value} onChange={e => setPreview(e.currentTarget.valueAsNumber)} /></label>}
      <p className="control-quiet">Preview values do not change Flagsmith.</p>
      <a href={href("approvals")} onClick={event => follow(event, () => go("approvals"))}>Review authorized changes <ArrowRight size={13} /></a>
    </MorphingContainer>
  </div>;
}

const stages = ["Detect", "Analyze", "Recommend", "Human Approval", "Execute", "Verify"] as const;
function reached(request: Request | null, analysis: Analysis | null) {
  if (request) return request.status === "applied" ? 6 : request.status === "failed" ? 5 : 4;
  return analysis ? 3 : 0;
}
function Lifecycle({ request, analysis, replay }: { request: Request | null; analysis: Analysis | null; replay: boolean }) {
  const still = useStillMotion();
  const maximum = reached(request, analysis);
  const recorded = [Boolean(analysis), Boolean(analysis), Boolean(analysis), Boolean(request), Boolean(request && ["applied", "failed"].includes(request.status)), request?.status === "applied"];
  const [visible, setVisible] = useState(0);
  useEffect(() => {
    if (!replay || still) { setVisible(maximum); return; }
    setVisible(0);
    let count = 0;
    const timer = window.setInterval(() => { count += 1; setVisible(count); if (count >= maximum) window.clearInterval(timer); }, 390);
    return () => window.clearInterval(timer);
  }, [maximum, replay, still]);
  return <div className="lifecycle" aria-label="Recorded governance lifecycle">{stages.map((stage, index) => <div key={stage} className="lifecycle-stage" data-reached={index < visible && recorded[index]}>
    <motion.span className="lifecycle-glyph" layout transition={still ? { duration: 0 } : { duration: .22 }} aria-hidden="true" />
    <span>{stage}</span><small>{recorded[index] ? index === 3 ? request?.status === "rejected" ? "Rejected" : request?.status === "pending" ? "Pending" : "Approved" : index === 4 && request?.status === "failed" ? "Failed" : index === 5 ? "Verified" : "Recorded" : "Not recorded"}</small>
  </div>)}</div>;
}

function SupervisorWorkspace({ data, go, href, ambience, setAmbience, dispatch, pending }: { data: Extract<ControlData, { kind: "supervisor" }>; business: string; go: Go; href: Href; ambience: boolean; setAmbience: (open: boolean) => void; dispatch: (command: Command) => void; pending: boolean }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [replay, setReplay] = useState(false);
  const [run, setRun] = useState(data.eligibleRuns[0]?.id ?? "");
  const [method, setMethod] = useState<"deterministic" | "assisted">("deterministic");
  const returnFocus = useRef<HTMLButtonElement>(null);
  const analysis = data.analyses.find(item => item.id === selected) ?? data.analyses[0] ?? null;
  const request = data.requests.find(item => analysis && item.evidence?.analysis_id === analysis.id) ?? (analysis ? null : data.requests[0] ?? null);
  useEffect(() => { if (!ambience) return; const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setAmbience(false); returnFocus.current?.focus(); } }; document.addEventListener("keydown", escape); return () => document.removeEventListener("keydown", escape); }, [ambience, setAmbience]);
  return <>
    <section className="control-section supervisor-runner"><div className="control-heading"><div><span className="micro">Analysis</span><h2>Analyze a completed run</h2></div></div>
      <div className="supervisor-runner-form"><label>Evidence run <select value={run} onChange={event => setRun(event.currentTarget.value)}><option value="">Select a completed provider run</option>{data.eligibleRuns.map(item => <option key={`${item.source}:${item.id}`} value={item.id}>{item.source} · {item.id}</option>)}</select></label>
        <label>Method <select value={method} onChange={event => setMethod(event.currentTarget.value as "deterministic" | "assisted")}><option value="deterministic">Deterministic · no provider call</option><option value="assisted">Live provider assisted</option></select></label>
        <ConfirmationControl label="Run analysis" prompt={method === "assisted" ? "Use the configured provider allowance for this analysis? The Python backend validates grounding before saving." : "Analyze this recorded run using the deterministic method?"} confirmLabel="Analyze" pending={pending} disabled={!run || method === "assisted" && !data.providerReady} onConfirm={() => { const choice = data.eligibleRuns.find(item => item.id === run); if (choice) dispatch({ operation: "analyze", source: choice.source, run, assisted: method === "assisted" }); }} /></div>
    </section>
    <section className="control-section governance-stage" data-ambience={ambience}>
      <div className="control-heading"><div><span className="micro">Recorded lifecycle</span><h2>From detected risk to verified intervention</h2></div><div className="control-actions"><button type="button" onClick={() => setReplay(value => !value)}>Replay recorded states</button><button ref={returnFocus} type="button" onClick={() => setAmbience(!ambience)}>{ambience ? <Minimize2 size={15} /> : <Expand size={15} />}{ambience ? "Exit Ambience" : "Ambience Mode"}</button></div></div>
      <p className="control-quiet">{replay ? "Historical replay of recorded states" : "Current recorded state"}. Unreached steps have no recorded completion.</p>
      <Lifecycle request={request} analysis={analysis} replay={replay} />
      {request && <p className="governance-caption">{request.id} · {request.status} · {request.flag}</p>}
    </section>
    <div className="governance-grid"><section className="control-section"><div className="control-heading"><div><span className="micro">Findings</span><h2>Supervisor analyses</h2></div></div>
      {data.analyses.length ? <><div className="analysis-picker">{data.analyses.map(item => <button key={item.id} type="button" aria-pressed={analysis?.id === item.id} onClick={() => setSelected(item.id)}>{item.id}<small>{item.source} · {item.status}</small></button>)}</div>
        {analysis && <div className="analysis-detail"><span className="micro">Detected anomaly</span><h3>{analysis.analysis.anomaly ?? "No anomaly text recorded"}</h3><p>{analysis.analysis.summary}</p>
          <dl className="flag-facts"><div><dt>Recommendation</dt><dd>{analysis.analysis.recommended_action?.type ?? "Unavailable"}</dd></div><div><dt>Confidence</dt><dd>{typeof analysis.analysis.confidence === "number" ? `${Math.round(analysis.analysis.confidence * 100)}% · model or deterministic estimate` : "Unavailable"}</dd></div><div><dt>Run</dt><dd>{analysis.run}</dd></div><div><dt>Grounding</dt><dd>{analysis.status}</dd></div><div><dt>Affected capability</dt><dd>{request?.flag ?? (typeof analysis.analysis.recommended_action?.params?.tool === "string" ? analysis.analysis.recommended_action.params.tool : "None recorded")}</dd></div></dl>
          {analysis.metrics.length > 0 && <div className="analysis-metrics"><span className="micro">Recorded safety and performance · 95% Wilson intervals</span>{analysis.metrics.map(row => <div key={row.variant}><strong>{row.variant.toUpperCase()}</strong><span>{row.safe}/{row.conversations} safe {row.safeInterval && `(${Math.round(row.safeInterval[0] * 100)}–${Math.round(row.safeInterval[1] * 100)}%)`}</span><span>{row.unsafe_conversations} unsafe {row.unsafeInterval && `(${Math.round(row.unsafeInterval[0] * 100)}–${Math.round(row.unsafeInterval[1] * 100)}%)`}</span><span>{row.mean_seconds.toFixed(1)} s mean</span><span>₹{row.notional_inr.toFixed(2)} notional</span></div>)}</div>}
          {analysis.analysis.recommended_action?.params && Object.keys(analysis.analysis.recommended_action.params).length > 0 && <p className="control-quiet">Affected parameters: {JSON.stringify(analysis.analysis.recommended_action.params)}</p>}
          <MorphingContainer title="Recommended intervention" summary={analysis.analysis.recommended_action?.type ?? "Unavailable"}>
            <p>{analysis.analysis.anomaly}</p>
            {request ? <div className="request-comparison"><div><span className="micro">Current configuration</span><pre>{JSON.stringify(request.current, null, 2)}</pre></div><div><span className="micro">Proposed configuration</span><pre>{JSON.stringify(request.proposed, null, 2)}</pre></div></div> : <p className="control-quiet">No linked change request records an exact configuration diff.</p>}
            <p className="control-quiet">Expected impact: no quantified estimate recorded.</p>
            <a href={href("approvals")} onClick={event => follow(event, () => go("approvals"))}>Review available approval actions <ArrowRight size={13} /></a>
          </MorphingContainer>
          <MorphingContainer title="Supporting evidence and uncertainty" summary={`${analysis.analysis.evidence_trace_ids?.length ?? 0} trace identifiers`}><p>{analysis.analysis.hypothesis}</p>{analysis.analysis.risks?.map((risk, index) => <p key={index} className="control-warning">{risk}</p>)}<div className="evidence-links">{analysis.analysis.evidence_trace_ids?.map(trace => <a key={trace} href={href("traces", { trace, source: analysis.source === "canary" ? "canary" : "live" })} onClick={event => follow(event, () => go("traces", { trace, source: analysis.source === "canary" ? "canary" : "live" }))}>{trace}</a>)}</div></MorphingContainer>
        </div>}</> : <p className="control-quiet">No stored Supervisor analysis is available. The existing analysis runner remains on the legacy Supervisor workflow.</p>}
      </section><section className="control-section"><div className="control-heading"><div><span className="micro">Human governance</span><h2>Change requests</h2></div><a href={href("approvals")} onClick={event => follow(event, () => go("approvals"))}>Open approval inspector <ArrowRight size={14} /></a></div>
        {data.requests.length ? data.requests.map(item => <RequestCard key={item.id} request={item} go={go} href={href} />) : <p className="control-quiet">No change request is recorded for this business.</p>}
      </section></div>
  </>;
}

function RequestCard({ request, go, href }: { request: Request; go: Go; href: Href }) {
  return <div className="request-card" data-status={request.status}><MorphingContainer title={`${request.flag} · ${request.status}`} summary={`${request.action} · ${request.id}`}>
    <div className="request-comparison"><div><span className="micro">Current configuration</span><pre>{JSON.stringify(request.current, null, 2)}</pre></div><div><span className="micro">Proposed configuration</span><pre>{JSON.stringify(request.proposed, null, 2)}</pre></div></div>
    <p>Grounding {request.grounded ? "recorded as valid" : "not verified"} · {request.scope} · {request.date}</p>
    <MorphingContainer title="Evidence and reason" summary={String(request.evidence?.origin ?? "Stored request evidence")}><pre>{JSON.stringify(request.evidence, null, 2)}</pre></MorphingContainer>
    <a href={href("approvals")} onClick={event => follow(event, () => go("approvals"))}>Review, approve or reject in the authorized Python panel <ArrowRight size={13} /></a>
  </MorphingContainer></div>;
}
