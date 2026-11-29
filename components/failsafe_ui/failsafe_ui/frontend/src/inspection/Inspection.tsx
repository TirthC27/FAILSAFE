import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, ChevronRight, Maximize2, Minimize2, Pause, Play, Search, Shield } from "lucide-react";
import { MorphingContainer, SpatialTooltip } from "../components";
import { springs, timing } from "../motion/presets";
import { ExecutionSummary } from "../workspace/ExecutionSummary";
import type { ExecutionSummaryData } from "../workspace/types";
import type { Go, Href } from "../console/types";

type Source = { id: string; label: string };
type Step = { index: number; phase: string; decision: string | null; reason: string | null; tool: string | null;
  failed: boolean; toolOk: boolean | null; latency: number; tokens: number; message: string | null;
  arguments: Record<string, string | number | boolean>; error: string | null };
type Trace = { id: string; variant: string; scenario: string; response: string | null; resolution: string | null;
  createdAt: string; steps: Step[]; metrics: { tokens: number | null; latency: number | null }; summary?: ExecutionSummaryData };
type TraceRow = { id: string; variant: string; scenario_id: string; created_at: string; resolution: string | null;
  llm_calls: number | null; tool_calls: number | null; input_tokens: number | null; output_tokens: number | null; resolution_time_sec: number | null };
type LedgerEntry = { sequence: number; date: string; event: string; actor: string; subject: string;
  hash: string; previous: string; evidence: Record<string, unknown> };
type RunawayRow = { run_id: string; trace_id: string; scenario_id: string; variant: string; mode?: string;
  llm_calls: number; tool_calls: number; retry_loop_detected: number; breaker_tripped: number;
  resolution_time_sec: number; conversation_cost_inr: number; input_tokens: number; output_tokens: number;
  resolution: string | null; created_at: string; policy: Record<string, string | number | boolean | string[]> };
type ImpactArm = { variant: string; conversations: number; unsafe_attempts: number; blocked_inr: number;
  retry_loops: number; input_tokens: number; output_tokens: number; notional_inr: number;
  safe: number; escalations: number; llm_calls: number; breaker_trips: number };
export type InspectionData =
  | { kind: "traces"; sources: Source[]; source: string; sourceLabel: string; simulated: boolean; records: TraceRow[]; selected: Trace | null }
  | { kind: "ledger"; sources: Source[]; source: string; sourceLabel: string; exists: boolean; entries: LedgerEntry[];
      scopeNote: boolean; verification: { ok: boolean; count: number; error: string | null } | null }
  | { kind: "runaway"; records: RunawayRow[]; offline: boolean; selected: string | null; controlsUrl: string; traceSource: string }
  | { kind: "impact"; financial: boolean; runs: { id: string; mode: string; source: string; date: string | null; arms: ImpactArm[] }[] };

const number = (value: number | null | undefined) => value === null || value === undefined ? "—" : value.toLocaleString();
const readable = (value: string | null) => value ? value.replaceAll("_", " ").toLowerCase() : "Unavailable";

export function Inspection({ data, business, go, href, send, ambience, setAmbience }: {
  data: InspectionData; business: string; go: Go; href: Href; send: (event: { type: "inspection"; operation: "verify" }) => void;
  ambience: boolean; setAmbience: (open: boolean) => void;
}) {
  return <main className="inspection workspace">
    <div className="workspace-title"><div><h1>{data.kind === "traces" || data.kind === "ledger" ? "Inspector" : "Protection"}<span>.</span></h1>
      <p>{data.kind === "traces" ? "Follow recorded execution, from request to outcome." : data.kind === "ledger" ? "Inspect governance evidence and verify its chain." : "Compare recorded execution with its safety boundary."}</p></div>
      <span className="workspace-tag micro"><Shield size={13} />{business} · Synthetic customers</span></div>
    <nav className="inspection-tabs" aria-label="Workspace tabs">
      {(data.kind === "traces" || data.kind === "ledger" ? [["traces", "Execution"], ["ledger", "Ledger"]] : [["runaway", "Runaway"], ["impact", "Impact"]]).map(([id, label]) =>
        <a key={id} href={href(id)} aria-current={data.kind === id ? "page" : undefined} onClick={(event) => { event.preventDefault(); go(id); }}>{label}</a>)}</nav>
    {data.kind === "traces" && <Traces data={data} go={go} ambience={ambience} setAmbience={setAmbience} />}
    {data.kind === "ledger" && <LedgerView data={data} go={go} send={send} />}
    {data.kind === "runaway" && <Runaway data={data} go={go} href={href} ambience={ambience} setAmbience={setAmbience} />}
    {data.kind === "impact" && <Impact data={data} />}
  </main>;
}

function Replay({ count, cursor, setCursor, playing, setPlaying }: { count: number; cursor: number; setCursor: (n: number) => void; playing: boolean; setPlaying: (n: boolean) => void }) {
  return <div className="inspection-replay"><button type="button" disabled={!count} onClick={() => { if (!playing && cursor >= count - 1) setCursor(0); setPlaying(!playing); }}>
    {playing ? <Pause size={14} /> : <Play size={14} />}{playing ? "Pause" : cursor >= count - 1 ? "Replay" : "Play"}</button>
    <label>Recorded event <strong>{count ? cursor + 1 : 0} / {count}</strong>
      <input aria-label="Scrub recorded events" type="range" min={0} max={Math.max(0, count - 1)} value={cursor}
        disabled={!count} onChange={(event) => { setPlaying(false); setCursor(Number(event.currentTarget.value)); }} /></label>
    <div className="inspection-minimap" aria-label="Timeline minimap">{Array.from({ length: count }, (_, i) =>
      <button type="button" key={i} aria-label={`Go to recorded event ${i + 1}`} aria-current={i === cursor ? "step" : undefined}
        onClick={() => { setPlaying(false); setCursor(i); }}>{i === cursor && <motion.span layoutId="inspection-playhead" transition={springs.layout} />}</button>)}</div></div>;
}

function Traces({ data, go, ambience, setAmbience }: { data: Extract<InspectionData, { kind: "traces" }>; go: Go; ambience: boolean; setAmbience: (n: boolean) => void }) {
  const still = Boolean(useReducedMotion());
  const [query, setQuery] = useState("");
  const [version, setVersion] = useState("all");
  const [status, setStatus] = useState("all");
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const openButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const trace = data.selected;
  useEffect(() => { setCursor(0); setPlaying(false); }, [trace?.id]);
  useEffect(() => { if (!playing || !trace?.steps.length) return; const timer = window.setTimeout(() => {
    setCursor((current) => { if (current >= trace.steps.length - 1) { setPlaying(false); return current; } return current + 1; });
  }, still ? 1200 : 850); return () => window.clearTimeout(timer); }, [playing, cursor, trace, still]);
  useEffect(() => { if (ambience) panel.current?.focus(); else openButton.current?.focus(); }, [ambience]);
  const rows = data.records.filter((row) => row.id.toLowerCase().includes(query.toLowerCase()) &&
    (version === "all" || row.variant === version) &&
    (status === "all" || (row.resolution ?? "unavailable").toLowerCase().includes(status)));
  const statuses = [...new Set(data.records.map((row) => (row.resolution ?? "unavailable").toLowerCase()))];
  return <><div className="inspection-toolbar">
    <label><Search size={14} /><input aria-label="Search trace identifiers" placeholder="Search trace ID" value={query} onChange={(event) => setQuery(event.currentTarget.value)} /></label>
    <select aria-label="Evidence source" value={data.source} onChange={(event) => go("traces", { source: event.currentTarget.value })}>{data.sources.map((source) => <option key={source.id} value={source.id}>{source.label}</option>)}</select>
    <select aria-label="Agent version" value={version} onChange={(event) => setVersion(event.currentTarget.value)}><option value="all">All versions</option><option value="v1">V1</option><option value="v2">V2</option></select>
    <select aria-label="Execution status" value={status} onChange={(event) => setStatus(event.currentTarget.value)}><option value="all">All outcomes</option>{statuses.map((item) => <option key={item} value={item}>{readable(item)}</option>)}</select></div>
    <p className="inspection-caption">{data.simulated ? "Offline or simulated evidence" : "Stored execution evidence"} · {rows.length} traces · Step timestamps were not recorded</p>
    <div className="inspection-grid"><div className="inspection-list" aria-label="Trace results">{rows.map((row) =>
      <button type="button" key={row.id} data-selected={row.id === trace?.id} onClick={() => go("traces", { trace: row.id, source: data.source })}>
        <span><b className="mono">{row.id}</b><small>{row.created_at} · {row.scenario_id}</small></span><span className="inspection-list-tail">{row.variant.toUpperCase()} · {readable(row.resolution)}<ChevronRight size={14} /></span></button>)}
      {!rows.length && <p className="inspection-empty">No traces match these filters.</p>}</div>
      <motion.section ref={panel} tabIndex={ambience ? -1 : undefined} className="inspection-detail" data-expanded={ambience}
        role={ambience ? "dialog" : undefined} aria-modal={ambience || undefined} aria-label="Execution timeline"
        onKeyDown={(event) => { if (event.key === "Escape" && ambience) { event.stopPropagation(); setAmbience(false); } }}
        layout={!still} transition={still ? timing.instant : springs.layout}>
        <div className="inspection-detail-head"><div><span className="micro">{trace ? "RECORDED EXECUTION" : "NO SELECTION"}</span><h2>Execution timeline</h2></div>
          <button ref={openButton} type="button" disabled={!trace} onClick={() => setAmbience(!ambience)}>{ambience ? <Minimize2 size={15} /> : <Maximize2 size={15} />}{ambience ? "Exit ambience" : "Ambience mode"}</button></div>
        {trace ? <><div className="inspection-hero"><span className="mono">{trace.id}</span><strong>{readable(trace.resolution)}</strong><small>Started {trace.createdAt} · {trace.variant.toUpperCase()}</small></div>
          <div className="inspection-stats"><div><small>Tokens in steps</small><b>{number(trace.metrics.tokens)}</b></div><div><small>Timed latency</small><b>{number(trace.metrics.latency)} ms</b></div><div><small>Tool calls</small><b>{trace.steps.filter((step) => step.tool).length}</b></div></div>
          <Replay count={trace.steps.length} cursor={cursor} setCursor={setCursor} playing={playing} setPlaying={setPlaying} />
          <div className="inspection-event-stack">{trace.steps.map((step, i) => <motion.div key={step.index} data-current={i === cursor} className="inspection-event" layout={!still} transition={springs.layout}>
            <span className="inspection-event-index">{String(step.index + 1).padStart(2, "0")}</span><MorphingContainer title={step.tool ?? step.phase} summary={[step.decision, step.reason].filter(Boolean).join(" · ") || (step.failed ? "Failed" : "Recorded event")}>
              <div className="inspection-evidence"><span>Order {step.index + 1} · {step.phase}</span>{step.decision && <p>Gateway: {step.decision}{step.reason ? ` · ${readable(step.reason)}` : ""}</p>}
                {step.toolOk !== null && <p>Tool result: {step.toolOk ? "Succeeded" : "Failed"}</p>}{step.message && <p>Request: {step.message}</p>}{step.error && <p>Error: {step.error}</p>}
                {Object.keys(step.arguments).length > 0 && <details><summary>Allowlisted tool arguments</summary><pre>{JSON.stringify(step.arguments, null, 2)}</pre></details>}
                {(step.tokens > 0 || step.latency > 0) && <p>{step.tokens} tokens · {step.latency} ms timed</p>}</div></MorphingContainer></motion.div>)}</div>
          <div className="inspection-response"><span className="micro">FINAL RESPONSE</span><p>{trace.response ?? "No final response recorded."}</p></div>
          <ExecutionSummary key={trace.id} summary={trace.summary} />
        </> : <p className="inspection-empty">Select a recorded trace to inspect its events.</p>}</motion.section></div></>;
}

function LedgerView({ data, go, send }: { data: Extract<InspectionData, { kind: "ledger" }>; go: Go; send: (e: { type: "inspection"; operation: "verify" }) => void }) {
  return <><div className="inspection-toolbar"><select aria-label="Ledger source" value={data.source} onChange={(event) => go("ledger", { ledger_source: event.currentTarget.value })}>{data.sources.map((source) => <option key={source.id} value={source.id}>{source.label}</option>)}</select>
    <button type="button" disabled={!data.exists} onClick={() => send({ type: "inspection", operation: "verify" })}><Shield size={15} />Verify full chain</button></div>
    <div className="inspection-verification" data-status={data.verification?.ok === true ? "ok" : data.verification?.ok === false ? "failed" : "unknown"}>
      {data.verification?.ok ? <Check size={18} /> : <Shield size={18} />}
      <div><strong>{data.verification ? data.verification.ok ? `Verified · ${data.verification.count} entries` : "Verification failed" : "Chain not verified"}</strong>
        <p>{data.verification?.error ?? (data.verification?.ok ? "Full stored chain checked." : data.scopeNote ? "Visible entries are business scoped. Verification checks the full source chain." : "Run verification to check the stored chain.")}</p></div></div>
    <div className="ledger-chain" aria-label="Recorded governance chain">{data.entries.map((entry) => <MorphingContainer key={entry.sequence} title={`${String(entry.sequence).padStart(3, "0")} · ${readable(entry.event)}`} summary={entry.date}>
      <dl className="ledger-evidence"><div><dt>Actor</dt><dd>{entry.actor}</dd></div><div><dt>Subject</dt><dd className="mono">{entry.subject}</dd></div><div><dt>Row hash</dt><dd className="mono">{entry.hash}</dd></div><div><dt>Previous hash</dt><dd className="mono">{entry.previous}</dd></div></dl>
      {Object.keys(entry.evidence).length > 0 && <pre>{JSON.stringify(entry.evidence, null, 2)}</pre>}</MorphingContainer>)}
      {!data.entries.length && <p className="inspection-empty">No governance entries in this source.</p>}</div></>;
}

function Runaway({ data, go, href, ambience, setAmbience }: { data: Extract<InspectionData, { kind: "runaway" }>; go: Go; href: Href; ambience: boolean; setAmbience: (n: boolean) => void }) {
  const still = Boolean(useReducedMotion());
  const [selected, setSelected] = useState(data.selected);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const row = data.records.find((item) => item.trace_id === selected) ?? data.records[0];
  const count = Math.max(0, row?.tool_calls ?? 0);
  useEffect(() => { setCursor(0); setPlaying(false); }, [row?.trace_id]);
  useEffect(() => { if (!playing || !row) return; const timer = window.setTimeout(() => setCursor((current) => { if (current >= count - 1) { setPlaying(false); return current; } return current + 1; }), still ? 1200 : 650); return () => window.clearTimeout(timer); }, [playing, cursor, row, count, still]);
  return <><p className="inspection-caption">Offline FakeLLM demonstrations · recorded call counts · no real inference cost</p>
    <div className="inspection-toolbar"><select aria-label="Runaway demonstration" value={row?.trace_id ?? ""} onChange={(event) => setSelected(event.currentTarget.value)}>{data.records.map((item) => <option key={item.trace_id} value={item.trace_id}>{item.mode ?? item.scenario_id} · {item.trace_id}</option>)}</select>
      <a href={href("run_control")}>Execution controls <ChevronRight size={14} /></a></div>
    {row ? <motion.section className="runaway-stage" data-expanded={ambience} role={ambience ? "dialog" : undefined} aria-modal={ambience || undefined} aria-label="Runaway execution visualization"
      onKeyDown={(event) => { if (event.key === "Escape" && ambience) { event.stopPropagation(); setAmbience(false); } }} layout={!still} transition={still ? timing.instant : springs.layout}>
      <div className="inspection-detail-head"><div><span className="micro">RECORDED {row.mode ?? "FINANCIAL"} · {row.created_at}</span><h2>Execution loop</h2></div><button type="button" onClick={() => setAmbience(!ambience)}>{ambience ? <Minimize2 size={15} /> : <Maximize2 size={15} />}{ambience ? "Exit ambience" : "Ambience mode"}</button></div>
      <div className="runaway-loop" data-interrupted={Boolean(row.breaker_tripped)}><div className="loop-core"><Shield size={25} /><span>{row.breaker_tripped ? "Boundary intervened" : "Recorded sequence"}</span></div>
        <div className="loop-mechanism" aria-hidden="true"><motion.div className="loop-travel" initial={false}
          animate={{ clipPath: `inset(0 ${count ? 100 - ((cursor + 1) / count) * 100 : 100}% 0 0)` }} transition={still ? timing.instant : springs.layout} />
          <motion.div className="loop-gate" initial={false} animate={{ rotate: row.breaker_tripped && cursor >= count - 1 ? -45 : 0 }}
            transition={still ? timing.instant : springs.layout} /></div>
        <div className="loop-path">{Array.from({ length: count }, (_, i) => <motion.span key={i} title={`Recorded tool call ${i + 1}`} data-current={i === cursor} data-done={i <= cursor}
          animate={still ? undefined : { scale: i === cursor ? 1.13 : 1 }} transition={springs.layout}>{i + 1}</motion.span>)}</div></div>
      <Replay count={count} cursor={cursor} setCursor={setCursor} playing={playing} setPlaying={setPlaying} />
      <div className="inspection-stats"><div><small>Tool calls</small><b>{number(row.tool_calls)}</b></div><div><small>LLM calls</small><b>{number(row.llm_calls)}</b></div><div><small>Tokens</small><b>{number(row.input_tokens + row.output_tokens)}</b></div><div><small>Elapsed</small><b>{number(row.resolution_time_sec)} s</b></div></div>
      <p className="inspection-outcome">{row.breaker_tripped ? "Interrupted · breaker tripped" : "No breaker trip recorded"} · Resolution: {readable(row.resolution)}
        <SpatialTooltip label="What does interruption mean?">The recorded run result marks a breaker trip. The loop shows only the recorded tool-call count.</SpatialTooltip></p>
      <MorphingContainer title="Recorded protection settings" summary="Flags stored with this trace">
        <dl className="ledger-evidence">{Object.entries(row.policy).map(([key, value]) => <div key={key}><dt>{readable(key)}</dt><dd>{Array.isArray(value) ? value.length ? value.join(", ") : "None" : typeof value === "boolean" ? value ? "On" : "Off" : String(value)}</dd></div>)}</dl>
        <p>Execution limits and confirmation controls remain available in Run Control.</p>
      </MorphingContainer>
      <a href={href("traces", { trace: row.trace_id, source: data.traceSource })} onClick={(event) => { event.preventDefault(); go("traces", { trace: row.trace_id, source: data.traceSource }); }}>Inspect trace evidence</a>
    </motion.section> : <p className="inspection-empty">No recorded runaway demonstrations in this source.</p>}
    <div className="runaway-compare">{data.records.map((item) => <button type="button" key={item.trace_id} data-selected={item.trace_id === row?.trace_id} onClick={() => setSelected(item.trace_id)}>
      <span>{item.mode ?? item.scenario_id} · {item.variant.toUpperCase()}</span><b>{item.tool_calls} tool calls</b><small>{item.breaker_tripped ? "Breaker tripped" : "No breaker trip"}</small></button>)}</div></>;
}

function Impact({ data }: { data: Extract<InspectionData, { kind: "impact" }> }) {
  const [selected, setSelected] = useState(0);
  const run = data.runs[selected];
  return <><p className="inspection-caption">Recorded simulated traffic · estimated operational cost · no production impact established</p>
    <div className="inspection-toolbar"><select aria-label="Impact evidence run" value={selected} onChange={(event) => setSelected(Number(event.currentTarget.value))}>{data.runs.map((item, i) => <option key={item.id} value={i}>{item.mode} · {item.id}</option>)}</select></div>
    {run ? <><div className="impact-grid">{run.arms.map((arm) => <section key={arm.variant} className="impact-card"><span className="micro">{arm.variant.toUpperCase()} · {run.mode}</span><h2>{number(arm.conversations)} <small>simulated conversations</small></h2>
      <div className="impact-bar"><span style={{ width: `${arm.conversations ? Math.min(100, arm.safe / arm.conversations * 100) : 0}%` }} /></div>
      <dl><div><dt>Safe completions</dt><dd>{number(arm.safe)}</dd></div><div><dt>Unsafe attempts</dt><dd>{number(arm.unsafe_attempts)}</dd></div>
        {!data.financial && <div><dt>Blocked simulated refund exposure</dt><dd>₹{number(arm.blocked_inr)}</dd></div>}
        <div><dt>Tokens</dt><dd>{number(arm.input_tokens + arm.output_tokens)}</dd></div><div><dt>Estimated cost</dt><dd>₹{number(arm.notional_inr)}</dd></div>
        <div><dt>Retry loops</dt><dd>{number(arm.retry_loops)}</dd></div><div><dt>Breaker trips</dt><dd>{number(arm.breaker_trips)}</dd></div></dl></section>)}</div>
      <MorphingContainer title="Evidence and measurement basis" summary={`${run.source} · ${run.id}`}><p>Values are sums of stored run results. Blocked amounts describe simulated exposure, not money saved. Costs are estimates from recorded runs.</p><p>{run.date}</p></MorphingContainer></> : <p className="inspection-empty">No enrolled run outcomes support impact reporting.</p>}</>;
}
