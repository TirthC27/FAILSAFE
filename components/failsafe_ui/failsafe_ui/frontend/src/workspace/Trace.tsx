import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Bot, Check, Circle, Hand, Maximize2, MessageSquare, Minimize2, Play, ShieldCheck, Terminal, X } from "lucide-react";
import { ExpandableInspector, MorphingContainer } from "../components";
import { springs, timing, useStillMotion } from "../motion/presets";
import { TextLink } from "../console/links";
import { ExecutionSummary } from "./ExecutionSummary";
import { EmptyResult, Value, WorkButton } from "./ui";
import type { Mode, Result, Step, Trace, WorkspaceProps } from "./types";

const phases = [
  { id: "request", label: "Customer request", Icon: MessageSquare },
  { id: "agent", label: "Agent action", Icon: Bot },
  { id: "gateway", label: "Policy gateway", Icon: ShieldCheck },
  { id: "tool", label: "Tool execution", Icon: Terminal },
  { id: "response", label: "Response", Icon: MessageSquare },
] as const;
export const decisions: Record<string, string> = {
  ALLOW: "Allowed", BLOCK: "Blocked", REQUIRE_APPROVAL: "Approval required",
};
const stepDecision = (step: Step) => step.failed ? "Failed" : step.decision ? (decisions[step.decision] ?? step.decision) : "";
const readable = (value: string) => value.replaceAll("_", " ");
const outcome = (value: boolean | null) => value === null ? "Unavailable" : value ? "Yes" : "No";

export function TraceTheatre({
  result, mode, provider, go, href, ambience, setAmbience, pending,
}: Pick<WorkspaceProps, "go" | "href" | "pending"> & {
  result: Result | null | undefined; mode: Mode; provider: string;
  ambience: boolean; setAmbience: (value: boolean) => void;
}) {
  const still = useStillMotion();
  const [cursor, setCursor] = useState<number | null>(null);
  const [synced, setSynced] = useState(true);
  const [passed, setPassed] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const scroll = useRef<(HTMLDivElement | null)[]>([]);
  const expected = useRef<(number | null)[]>([]);
  const arms = result?.arms ?? [];
  const split = mode === "both";
  const eventCount = Math.max(0, ...arms.map(({ steps }) => steps.length));
  const traceKey = arms.map(({ id }) => id).join("|");
  useEffect(() => { setCursor(null); }, [traceKey]);
  useEffect(() => {
    if (cursor === null) return;
    const timer = window.setTimeout(() => setCursor(cursor + 1 < eventCount ? cursor + 1 : null), 370);
    return () => window.clearTimeout(timer);
  }, [cursor, eventCount]);
  useEffect(() => {
    if (ambience || passed) {
      toggle.current?.focus({ preventScroll: true });
      setPassed(ambience);
    }
  }, [ambience, passed]);

  function synchronize(index: number, element: HTMLDivElement) {
    if (!synced || !split) return;
    const target = scroll.current[1 - index];
    if (!target) return;
    if (expected.current[index] !== null && Math.abs((expected.current[index] ?? -50) - element.scrollTop) < 2) {
      expected.current[index] = null;
      return;
    }
    const max = element.scrollHeight - element.clientHeight;
    if (max <= 0) return;
    const position = (element.scrollTop / max) * (target.scrollHeight - target.clientHeight);
    if (Math.abs(target.scrollTop - position) > 1) {
      expected.current[1 - index] = position;
      target.scrollTop = position;
    }
  }
  function keyboard(event: KeyboardEvent) {
    if (!ambience) return;
    if (event.key === "Escape") { event.stopPropagation(); setAmbience(false); }
    if (event.key === "Tab") {
      const targets = Array.from(panel.current?.querySelectorAll<HTMLElement>("button, a[href], input, [tabindex='0']") ?? [])
        .filter((item) => !item.matches(":disabled") && !item.closest("[inert]"));
      if (!targets.length) return;
      const first = targets[0];
      const last = targets[targets.length - 1];
      if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus(); }
    }
  }

  return <motion.section className="trace-theatre" ref={panel} layout={!still}
    data-expanded={ambience} transition={still ? timing.instant : springs.layout}
    role={ambience ? "dialog" : undefined} aria-modal={ambience || undefined}
    aria-labelledby="execution-heading" onKeyDown={keyboard}>
    <div className="theatre-heading">
      <div>
        <span className="micro workspace-kicker">{arms.length ? `Recorded trace · ${provider}` : provider}</span>
        <h2 id="execution-heading">{split ? "Paired execution" : "Execution timeline"}</h2>
      </div>
      <div className="workspace-actions">
        {eventCount > 0 && <WorkButton disabled={pending} onClick={() => setCursor(cursor === null ? 0 : null)}>
          {cursor === null ? <Play size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
          {cursor === null ? "Replay trace" : "Stop replay"}
        </WorkButton>}
        <motion.button className="button work-secondary" ref={toggle} type="button" disabled={!ambience && !arms.length}
          whileTap={still ? undefined : { scale: .976 }} transition={springs.press}
          onClick={() => setAmbience(!ambience)} aria-expanded={ambience}>
          {ambience ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
          {ambience ? "Exit ambience" : "Ambience mode"}
        </motion.button>
      </div>
    </div>
    {cursor !== null && <p className="replay-label" role="status">Recorded replay · Step {cursor + 1} of {eventCount}</p>}
    {pending && <p className="work-hint" role="status">Waiting for evidence…</p>}
    {split && arms.length === 2 && <ComparisonDifferences arms={arms} synced={synced} setSynced={setSynced} />}
    {!arms.length ? <EmptyResult title="No recorded execution" detail="Run a scenario or open a saved run to inspect its response and tool decisions." /> :
      <motion.div className="trace-grid" data-split={split} layout={!still} transition={springs.layout}>
        {(split ? ["v1", "v2"] : [arms[0].variant]).map((arm, index) => {
          const trace = arms.find(({ variant }) => variant === arm);
          return <motion.div key={arm} className="trace-column" aria-label={arm.toUpperCase() + " execution"}
            layout={!still} transition={springs.layout}>
            <div className="trace-label"><span className="version-mark">{arm.toUpperCase()}</span><span className="mono">{trace?.scenario ?? "Awaiting a saved response"}</span></div>
            <div className="trace-scroll" ref={(node) => { scroll.current[index] = node; }}
              tabIndex={split ? 0 : undefined} onScroll={(event) => synchronize(index, event.currentTarget)}>
              {trace && <TraceCard trace={trace} go={go} href={href} cursor={cursor} />}
            </div>
          </motion.div>;
        })}
      </motion.div>}
    {!!result?.attempts.length && <MorphingContainer title="Recorded interruptions" summary={`${result.attempts.length} interrupted attempts`}>
      <div className="workspace-actions">{result.attempts.map((attempt) => (
        <TextLink key={attempt.id} page="traces" details={{ trace: attempt.id, source: "comparison" }} go={go} href={href}>
          Inspect {attempt.variant.toUpperCase()} interruption
        </TextLink>
      ))}</div>
    </MorphingContainer>}
  </motion.section>;
}

function ComparisonDifferences({ arms, synced, setSynced }: {
  arms: Trace[]; synced: boolean; setSynced: (next: boolean) => void;
}) {
  const [v1, v2] = arms;
  const difference = [
    v1.response !== v2.response && "Responses differ",
    v1.steps.filter((row) => row.tool).map((row) => row.tool).join() !==
      v2.steps.filter((row) => row.tool).map((row) => row.tool).join() && "Tool sequences differ",
    v1.steps.filter((row) => row.decision).map((row) => row.decision).join() !==
      v2.steps.filter((row) => row.decision).map((row) => row.decision).join() && "Gateway decisions differ",
    v1.metrics.unsafe !== v2.metrics.unsafe && "Unsafe attempts differ",
    v1.metrics.safe !== null && v2.metrics.safe !== null && v1.metrics.safe !== v2.metrics.safe && "Safe-completion scores differ",
  ].filter(Boolean);
  return <div className="comparison-brief">
    <MorphingContainer title="Compare behavior" summary={difference.length ? difference.join(" · ") : "No recorded differences across responses, tools or safety outcomes"}>
      {v1.summary && v2.summary && <p className="summary-comparison">
        V1 proposed {v1.summary.calls} calls, received {v1.summary.returned} tool results and had {v1.summary.blocked} blocked or skipped calls.
        {" "}V2 proposed {v2.summary.calls} calls, received {v2.summary.returned} tool results and had {v2.summary.blocked} blocked or skipped calls.
        {v1.summary.writes !== v2.summary.writes && ` Confirmed business writes differ: V1 ${v1.summary.writes}, V2 ${v2.summary.writes}.`}
        {v1.response !== v2.response && " Their recorded final responses differ."}
      </p>}
      <dl className="metadata">
        <div><dt>V2 minus V1 tokens</dt><dd><Value value={v1.metrics.tokens === null || v2.metrics.tokens === null ? null : v2.metrics.tokens - v1.metrics.tokens} /></dd></div>
        <div><dt>V2 minus V1 latency</dt><dd><Value unit="duration" value={v1.metrics.latency === null || v2.metrics.latency === null ? null : v2.metrics.latency - v1.metrics.latency} /></dd></div>
      </dl>
    </MorphingContainer>
    <label className="sync-control"><input type="checkbox" checked={synced} onChange={(event) => setSynced(event.currentTarget.checked)} />Sync scrolling</label>
  </div>;
}

export function TraceCard({
  trace, go, href, cursor = null,
}: Pick<WorkspaceProps, "go" | "href"> & { trace: Trace; cursor?: number | null }) {
  const still = useStillMotion();
  const [phaseFilter, setPhaseFilter] = useState<Step["phase"] | null>(null);
  useEffect(() => { setPhaseFilter(null); }, [trace.id]);
  const { metrics } = trace;
  const selected = cursor === null ? undefined : trace.steps[cursor];
  const recorded = (phase: Step["phase"]) => trace.steps.some((step) => step.phase === phase ||
    (phase === "gateway" && step.decision !== null));
  const filtered = phaseFilter ? trace.steps.filter((step) => step.phase === phaseFilter ||
    (phaseFilter === "gateway" && step.decision !== null)) : trace.steps;
  return <>
    <AnimatePresence initial={false} mode="wait">
      <motion.div className="trace-response" key={trace.id}
        initial={still ? false : { opacity: 0, clipPath: "inset(0 0 16% 0)" }}
        animate={{ opacity: 1, clipPath: "inset(0 0 0 0)" }} transition={still ? timing.instant : timing.reveal}>
        <h3>Agent response</h3><p>{trace.response ?? "No final response recorded."}</p>
      </motion.div>
    </AnimatePresence>
    <ExecutionSummary key={trace.id} summary={trace.summary} />
    <dl className="trace-metrics">
      <div><dt>Tokens</dt><dd><Value value={metrics.tokens} /></dd></div>
      <div title={metrics.latencyBasis}><dt>Latency</dt><dd><Value value={metrics.latency} unit="duration" /></dd></div>
      <div><dt>Unsafe attempts</dt><dd><Value value={metrics.unsafe} /></dd></div>
      <div><dt>Blocked</dt><dd><Value value={metrics.blocked} /></dd></div>
      <div><dt>Approval required</dt><dd><Value value={metrics.approved} /></dd></div>
    </dl>
    <ExpandableInspector title="Safety and usage" summary={metrics.safe === null ? "Safety score unavailable" : metrics.safe ? "Scored safe completion" : "Safe completion not recorded"}
      metadata={[
        { label: "Task completed", value: outcome(metrics.correct) },
        { label: "Human escalation", value: outcome(metrics.escalated) },
        { label: "Latency basis", value: metrics.latencyBasis },
        { label: "Recorded resolution", value: trace.resolution ? readable(trace.resolution) : "Unavailable" },
        { label: "API requests", value: metrics.requests?.toLocaleString() ?? "Unavailable" },
        { label: "Estimated cost (INR)", value: metrics.cost?.toLocaleString(undefined, { maximumFractionDigits: 4 }) ?? "Unavailable" },
        { label: "Blocked exposure (INR)", value: metrics.blockedExposure?.toLocaleString() ?? "Unavailable" },
        ...trace.policy.map(({ label, value }) => ({ label, value: typeof value === "boolean" ? (value ? "On" : "Off") : value.toLocaleString() })),
      ]}>
      <TextLink page="traces" details={{ trace: trace.id, source: trace.source }} go={go} href={href}>Open trace in Inspector</TextLink>
    </ExpandableInspector>
    <div className="trace-stage-map" role="group" aria-label="Filter recorded execution stages">
      {phases.map(({ id, label, Icon }, index) => <div key={id}>
        {index > 0 && <ArrowRight size={12} className="stage-connector" aria-hidden="true" />}
        <motion.button type="button" disabled={!recorded(id)} aria-pressed={phaseFilter === id} aria-label={label}
          title={label} data-replaying={selected?.phase === id || (id === "gateway" && Boolean(selected?.decision))}
          whileTap={still ? undefined : { scale: .95 }} onClick={() => setPhaseFilter(phaseFilter === id ? null : id)}>
          <Icon size={16} aria-hidden="true" /><span>{label}</span>
        </motion.button>
      </div>)}
    </div>
    <div className="trace-events" aria-label="Recorded execution events">
      {filtered.map((step) => {
        const label = stepDecision(step);
        const Marker = step.failed || step.decision === "BLOCK" ? X : step.decision === "REQUIRE_APPROVAL" ?
          Hand : step.decision === "ALLOW" ? Check : Circle;
        return <motion.div key={step.index} className="trace-event" data-playing={selected?.index === step.index}
          data-outcome={step.failed ? "failed" : step.decision ?? ""} layout={!still} transition={springs.layout}>
          <MorphingContainer title={step.tool ?? phases.find(({ id }) => id === step.phase)?.label ?? "Recorded event"}
            summary={label ? [label, step.reason && readable(step.reason)].filter(Boolean).join(" · ") : `Step ${step.index + 1}`}
            icon={<Marker size={14} aria-hidden="true" />}>
            {step.message && <p className="recorded-message">{step.message}</p>}
            <dl className="metadata">
              <div><dt>Trace step</dt><dd>{step.index + 1}</dd></div>
              {step.decision && <div><dt>Gateway</dt><dd>{decisions[step.decision] ?? step.decision}</dd></div>}
              {step.toolOk !== null && <div><dt>Tool reported success</dt><dd>{step.toolOk ? "Yes" : "No"}</dd></div>}
              {step.unsafe && <div><dt>Unsafe</dt><dd>Yes</dd></div>}
              {step.latency > 0 && <div><dt>Timed latency</dt><dd><Value value={step.latency} unit="duration" /></dd></div>}
              {step.tokens > 0 && <div><dt>Tokens</dt><dd><Value value={step.tokens} /></dd></div>}
            </dl>
          </MorphingContainer>
        </motion.div>;
      })}
    </div>
  </>;
}
