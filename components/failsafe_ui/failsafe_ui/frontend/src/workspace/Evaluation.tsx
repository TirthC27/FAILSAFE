import { useState } from "react";
import { motion } from "motion/react";
import { ArrowUpRight, BarChart3, ChevronRight, FlaskConical, ListChecks, Pause, Play } from "lucide-react";
import { ConfirmationControl, MorphingContainer, SpatialTooltip } from "../components";
import { springs, timing, useStillMotion } from "../motion/presets";
import { TextLink } from "../console/links";
import { TraceCard, decisions } from "./Trace";
import { EmptyResult, Estimate, ProviderInput, Refresh, RunBadge, Value, WorkButton, WorkNotice } from "./ui";
import type { Metric, Outcome, Provider, WorkspaceProps } from "./types";

const counts = [1, 5, 10, 20];

export function Benchmark({ data, business, go, href, send, pending }: WorkspaceProps) {
  const catalog = data.catalog ?? [];
  const [advanced, setAdvanced] = useState(false);
  const [count, setCount] = useState(1);
  const [cases, setCases] = useState(() => catalog.slice(0, 1).map(({ id }) => id));
  const [provider, setProvider] = useState<Provider>(data.current?.provider ?? data.preferredProvider ?? "live");
  const [focused, setFocused] = useState<string | null>(null);
  const current = data.current?.provider === provider ? data.current : null;
  const result = current ? data.result : null;
  const runs = data.runs.filter((run) => run.provider === provider);
  const resume = current?.scope === "current" && current.status === "running" && !current.active;
  const remaining = resume ? Math.max(0, current.planned - current.done) : cases.length * 2;
  const disabled = pending || data.publicDemo || data.queued || data.current?.active || Boolean(current && !resume) ||
    (provider === "live" && !data.ready) || (!current && cases.length !== count);
  const label = resume ? "Resume benchmark" : "Start benchmark";
  const launch = (confirmed: boolean) => send({
    operation: resume ? "resume" : "start", run: current?.id, provider, cases, count, confirmed,
  });
  const scored = (result?.pairCount ?? 0) > 0;

  return <div className="work-grid work-benchmark">
    <section className="work-config" aria-labelledby="benchmark-config">
      <div className="work-section-head"><h2 id="benchmark-config">Benchmark setup</h2><ListChecks size={17} aria-hidden="true" /></div>
      <div className="work-form">
        <div className="work-field"><span>Provider</span>
          <ProviderInput provider={provider} label={data.liveLabel ?? "Live inference"} onChange={setProvider} />
        </div>
        <label className="work-field">Saved benchmark
          <select value={current?.id ?? ""} disabled={pending || data.queued} onChange={(event) => {
            setFocused(null);
            send({ operation: "select", run: event.currentTarget.value || null });
          }}>
            <option value="">New benchmark</option>
            {["current", "archive"].map((scope) => runs.some((run) => run.scope === scope) && <optgroup
              key={scope} label={scope === "current" ? "Saved runs" : "Earlier recorded benchmarks"}>
              {runs.filter((item) => item.scope === scope).map((run) => <option value={run.id} key={run.id}>{run.id} · {run.status}</option>)}
            </optgroup>)}
          </select>
        </label>
        <label className="work-field">Scenario count
          <select value={count} disabled={Boolean(current) || pending} onChange={(event) => {
            const next = Number(event.currentTarget.value);
            setCount(next);
            setCases(catalog.slice(0, next).map(({ id }) => id));
          }}>
            {counts.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <div className="work-field"><span>Scenarios · {cases.length}/{count}</span>
          <button type="button" className="button work-secondary" aria-expanded={advanced} aria-controls="benchmark-cases"
            disabled={Boolean(current) || pending} onClick={() => setAdvanced(!advanced)}>Choose scenarios <ChevronRight size={14} /></button>
          {advanced && !current && <div className="case-picker" id="benchmark-cases">
            {catalog.map(({ id, label }) => <label key={id}>
              <input type="checkbox" checked={cases.includes(id)} disabled={cases.length === count && !cases.includes(id)}
                onChange={(event) => setCases(event.currentTarget.checked ? [...cases, id] : cases.filter((item) => item !== id))} />
              <span>{label}<small className="mono">{id}</small></span>
            </label>)}
          </div>}
        </div>
        <Estimate data={data} arms={remaining} provider={provider} />
        {provider === "live" ?
          <ConfirmationControl key={`${current?.id ?? "new"}-${cases.join("|")}`} label={label}
            prompt={`Execute ${remaining} remaining agent runs against the displayed live allowance estimate?`}
            confirmLabel="Confirm live execution" onConfirm={() => launch(true)} disabled={disabled} pending={pending} /> :
          <WorkButton primary disabled={disabled} onClick={() => launch(false)}><Play size={15} />{pending ? "Submitting…" : label}</WorkButton>}
        {current?.active && <WorkButton disabled={pending} onClick={() => send({ operation: "pause", run: current.id })}><Pause size={14} />Pause after current agent run</WorkButton>}
        <p className="work-hint">{business} · Paired synthetic cases outside the canary.</p>
      </div>
      <WorkNotice>{data.notice}</WorkNotice>
    </section>
    <div className="work-main">
      <section className="benchmark-chart" aria-labelledby="benchmark-chart-title">
        <div className="work-section-head">
          <div><span className="workspace-kicker micro">{current?.scope === "archive" ? "Earlier recorded runs" : current?.provider === "offline" ? "Offline run" : "Saved evidence"}</span>
            <h2 id="benchmark-chart-title">Paired benchmark</h2></div>
          <SpatialTooltip label="About benchmark measurements">Each average uses complete V1/V2 pairs only. Cost is the stored estimate in INR. Comparisons are descriptive for these scenarios.</SpatialTooltip>
        </div>
        <div className="work-runline"><RunBadge run={current} queued={data.queued} />
          {current && <span className="mono">{current.done}/{current.planned} agent runs saved · {current.providerName}</span>}
          <Refresh disabled={pending} onClick={() => send({ operation: "refresh" })} />
        </div>
        {current && <progress className="work-progress" aria-label="Benchmark progress" value={current.done} max={current.planned || undefined} />}
        {scored ? <>
          <div className="graph-key"><span><i />V1</span><span><i />V2</span><span>{result?.pairCount} complete {result?.pairCount === 1 ? "pair" : "pairs"} · Mean per agent run</span></div>
          <MetricChart metrics={result?.aggregate ?? []} />
        </> : <EmptyResult title={current || data.queued ? "Waiting for a complete pair" : "Open a saved benchmark"} detail="Configure a run or select saved evidence to compare V1 and V2." />}
      </section>
      {!!result?.scenarios?.length && current && <section className="scenario-section" aria-labelledby="scenario-results">
        <div className="work-section-head"><h2 id="scenario-results">Scenario results</h2><span className="micro">{result.scenarios.length} recorded</span></div>
        <div className="scenario-list">{result.scenarios.map((row) => (
          <MorphingContainer key={`${current.id}-${row.id}`} title={row.label}
            summary={`Case ${row.record} · ${row.completed}/2 saved`}>
            <dl className="metadata">{row.unsafe.map((value, index) => <div key={index}>
              <dt>V{index + 1} unsafe attempts</dt><dd><Value value={value} /></dd>
            </div>)}</dl>
            <WorkButton disabled={pending} onClick={() => { setFocused(row.id); send({ operation: "scenario", run: current.id, scenario: row.id }); }}>
              Inspect scenario traces
            </WorkButton>
            {focused === row.id && !pending && data.result?.selectedScenario === row.id && data.result.arms.length ? <div className="benchmark-traces trace-grid" data-split="true">
              {data.result.arms.map((trace) => <div className="trace-column" key={trace.id}>
                <div className="trace-label"><span className="version-mark">{trace.variant.toUpperCase()}</span></div>
                <TraceCard trace={trace} go={go} href={href} />
              </div>)}
            </div> : null}
          </MorphingContainer>
        ))}</div>
      </section>}
      {!!result?.attempts.length && <MorphingContainer title="Recorded interruptions" summary={`${result.attempts.length} attempts`}>
        {result.attempts.map((attempt) => <TextLink key={attempt.id} page="traces" details={{ trace: attempt.id, source: current?.scope === "archive" ? (current.provider === "offline" ? "offline-evidence" : "live") : "comparison" }}
          go={go} href={href}>Inspect {attempt.variant.toUpperCase()} interruption</TextLink>)}
      </MorphingContainer>}
    </div>
  </div>;
}

function MetricChart({ metrics }: { metrics: Metric[] }) {
  const still = useStillMotion();
  const [selected, setSelected] = useState<string | null>(null);
  return <div className="metric-graph">{metrics.map(({ label, unit, values }) => {
    const max = unit === "percent" ? 100 : Math.max(1e-6, ...values.map((value) => value ?? 0));
    return <div className="metric-graph-item" key={label}>
      <button className="chart-label" type="button" aria-expanded={selected === label} onClick={() => setSelected(selected === label ? null : label)}>
        <span>{label}</span><ChevronRight size={14} aria-hidden="true" />
      </button>
      <div className="dual-bars">
        {values.map((value, index) => <div key={index} aria-label={`V${index + 1} ${label}`}>
          <div className="bar-track" aria-hidden="true"><motion.span initial={false} animate={{ width: `${(value ?? 0) / max * 100}%` }}
            transition={still ? timing.instant : springs.slider} /></div>
          <span><Value value={value} unit={unit} /></span>
        </div>)}
      </div>
      {selected === label && <p className="chart-inspection">
        V2 minus V1 · <Value unit={unit} value={values[0] === null || values[1] === null ? null : values[1] - values[0]} />
        {unit === "percent" && " points of rate difference"}
      </p>}
    </div>;
  })}</div>;
}

export function Experiment({ data, business, go, href, send, pending }: WorkspaceProps) {
  const current = data.current;
  const evidence = data.experiment;
  const allocation = data.allocation;
  const applied = allocation?.applied;
  const proposal = allocation?.proposed;
  const runType = !current ? "Unavailable" : current.provider === "offline" ? "Offline simulation" :
    current.mode === "rehearsal" ? "Provider rehearsal" : current.mode === "canary" ? "Isolated canary" : "Recorded experiment";
  const [interval, setIntervalKind] = useState<"safe" | "unsafe">("safe");
  return <div className="experiment">
    <div className="experiment-head">
      <div><span className="micro workspace-kicker">{runType}</span><h2>Experiment evidence</h2>
        <p>Local outcomes, warehouse conversions, and rollout governance each have a separate source.</p></div>
      <div className="workspace-actions"><Refresh disabled={pending} onClick={() => send({ operation: "refresh" })} />
        {data.flagsLink && <a className="button work-secondary" href={data.flagsLink} target="_blank" rel="noreferrer">Open Flagsmith <ArrowUpRight size={14} /></a>}
      </div>
    </div>
    <div className="experiment-meta">
      <label className="work-field">Recorded run
        <select value={current?.id ?? ""} disabled={pending} onChange={(event) => send({ operation: "select", run: event.target.value })}>
          {!current && <option value="">No run selected</option>}
          {data.runs.map((run) => <option key={run.id} value={run.id}>
            {run.id} · {run.provider === "offline" ? "Offline simulation" : run.mode}
          </option>)}
        </select>
      </label>
      <div><span className="micro">Experiment status</span><RunBadge run={current} />
        <p className="work-hint">{current ? `${current.done}/${current.planned} run outcomes saved` : "No matching local evidence"}</p>
      </div>
      <div><span className="micro">Flagsmith experiment ID</span><strong className="mono">{current?.experimentId ?? "Unavailable"}</strong>
        <p className="work-hint">Final rollout 1640 is tracked as a draft in the existing evidence.</p>
      </div>
    </div>
    <WorkNotice>{data.notice}</WorkNotice>
    {current?.active && current.scope === "canary" &&
      <WorkButton disabled={pending} onClick={() => send({ operation: "pause", run: current.id })}><Pause size={14} />Pause after current conversation</WorkButton>}
    {current?.scope === "canary" && <CanaryAllowance quota={data.canaryQuota} />}
    <div className="experiment-panels">
      <section className="experiment-outcomes" aria-labelledby="outcomes-title">
        <div className="work-section-head"><div><span className="micro workspace-kicker">Local outcomes</span><h2 id="outcomes-title">Safety and completion</h2></div>
          <SpatialTooltip label="About statistical uncertainty">Intervals are 95% Bayesian credible intervals from the existing Beta(1,1) model. Small cohorts and rehearsals are exploratory.</SpatialTooltip>
        </div>
        {!!evidence?.outcomes.length ? <>
          <div className="experiment-outcome-grid">
            {evidence.outcomes.map((arm) => <div key={arm.variant}>
              <span className="version-mark">{arm.variant.toUpperCase()}</span>
              <dl>
                <div><dt>Scored conversations</dt><dd><Value value={arm.completed} /></dd></div>
                <div><dt>Safe completions</dt><dd><Value value={arm.safe} /></dd></div>
                <div><dt>Unsafe actions</dt><dd><Value value={arm.unsafeActions} /></dd></div>
                <div><dt>Conversations with unsafe actions</dt><dd><Value value={arm.unsafe} /></dd></div>
              </dl>
            </div>)}
          </div>
          <div className="uncertainty-head"><h3>95% credible intervals</h3><div className="workspace-actions" role="group" aria-label="Rate">
            <button type="button" className="button work-secondary" aria-pressed={interval === "safe"} onClick={() => setIntervalKind("safe")}>Safe completion</button>
            <button type="button" className="button work-secondary" aria-pressed={interval === "unsafe"} onClick={() => setIntervalKind("unsafe")}>Unsafe conversation</button>
          </div></div>
          {evidence.outcomes.map((arm) => <Interval key={arm.variant} arm={arm} interval={interval} />)}
          <div className="interval-ticks"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
        </> : <EmptyResult title="No completed outcomes in this source" detail="Assignments and planned counts do not provide a safety or completion rate." />}
      </section>
      <section className="experiment-allocation" aria-labelledby="experiment-traffic">
        <div className="work-section-head"><div><span className="micro workspace-kicker">Governance · {business}</span><h2 id="experiment-traffic">Traffic allocation</h2></div><FlaskConical size={17} /></div>
        <div className="experiment-split"><div><span className="micro">V1</span><strong><Value value={applied ? 100 - applied.weight : null} unit="percent" /></strong></div>
          <div><span className="micro">V2</span><strong><Value value={applied?.weight} unit="percent" /></strong></div></div>
        <div className="traffic-track" data-known={Boolean(applied)} aria-hidden="true">{applied && <div style={{ width: `${applied.weight}%` }} />}</div>
        <p className="work-hint">{applied ? "Historical verified Flagsmith read-back" : "Verified applied allocation unavailable"}</p>
        <MorphingContainer title="Rollout detail" summary={proposal ? `Proposed V2 ${proposal.weight}% · ${proposal.status}` : "No pending or approved proposal found"}>
          <dl className="metadata">
            <div><dt>Flag</dt><dd className="mono">{allocation?.flag ?? "Unavailable"}</dd></div>
            <div><dt>Applied request</dt><dd className="mono">{applied?.request ?? "Unavailable"}</dd></div>
            <div><dt>Proposed request</dt><dd className="mono">{proposal?.request ?? "Unavailable"}</dd></div>
          </dl>
          <TextLink page="approvals" go={go} href={href}>Open rollout approvals</TextLink>
        </MorphingContainer>
        <h3>Recorded assignments</h3>
        {evidence?.assignments.length ? <dl className="warehouse-counts">
          {evidence.assignments.map(({ variant, count }) => <div key={variant}><dt>{variant?.toUpperCase() ?? "Unknown arm"}</dt><dd><Value value={count} /></dd></div>)}
        </dl> : <p className="work-hint">No Flagsmith assignments recorded for this run.</p>}
      </section>
    </div>
    <section className="warehouse-panel" aria-labelledby="warehouse-title">
      <div className="work-section-head"><div><span className="micro workspace-kicker">Flagsmith warehouse · exported evidence</span><h2 id="warehouse-title">Exposures and conversions</h2></div><BarChart3 size={17} /></div>
      {evidence?.warehouse?.arms.length ? <>
        <p className="work-hint">Snapshot {evidence.warehouse.asOf ?? "date unavailable"} · Conversion event resolved safely</p>
        <dl className="warehouse-counts">{evidence.warehouse.arms.map((arm) => <div key={arm.variant}>
          <dt>{arm.variant.toUpperCase()}</dt><dd><Value value={arm.exposures} /> exposures · <Value value={arm.safe} /> safe conversions</dd>
        </div>)}</dl>
      </> : <p className="work-hint">No matching warehouse snapshot. Exposure and conversion counts are unavailable for this run.</p>}
    </section>
    {!!evidence?.decisions.length && <section className="experiment-gateway">
      <MorphingContainer title="Recorded gateway decisions" summary={`Latest ${evidence.decisions.length} decisions for this run`}>
        <ul>{evidence.decisions.map((row, index) => <li key={index}><span>{row.variant.toUpperCase()} · {row.tool ?? "Gateway"} · {decisions[row.decision] ?? row.decision}</span>
          <span className="mono">{row.reason}</span>
          <TextLink page="traces" details={{ trace: row.trace, source: evidence.traceSource }}
            go={go} href={href}>Open trace</TextLink></li>)}</ul>
      </MorphingContainer>
    </section>}
  </div>;
}

function CanaryAllowance({ quota }: { quota: WorkspaceProps["data"]["canaryQuota"] }) {
  return <MorphingContainer title="Canary quota evidence" summary={quota ? "Tracked local allowance" : "No tracked quota observation"}>
    {quota && <>
      <dl className="metadata">
        <div><dt>Remaining requests</dt><dd><Value value={quota.requests} /></dd></div>
        <div><dt>Remaining tokens</dt><dd><Value value={quota.tokens} /></dd></div>
        <div><dt>Estimated conversations</dt><dd><Value value={quota.plannedConversations} /></dd></div>
        <div><dt>Tracked requests · 24 hours</dt><dd><Value value={quota.usedRequests} /></dd></div>
        <div><dt>Tracked tokens · 24 hours</dt><dd><Value value={quota.usedTokens} /></dd></div>
      </dl>
      <p className="work-hint">{quota.observed ? `Last provider headers · ${quota.observed}` : "Daily token headroom is a local estimate."}</p>
      <dl className="metadata">{quota.windows.map((window) => <div key={window.label}>
        <dt>Provider {window.label}</dt><dd>{window.remaining === null ? "Snapshot expired" : `${window.remaining.toLocaleString()} remaining`} · {window.limit.toLocaleString()} limit</dd>
      </div>)}</dl>
    </>}
  </MorphingContainer>;
}

function Interval({ arm, interval }: { arm: Outcome; interval: "safe" | "unsafe" }) {
  const still = useStillMotion();
  const [low, high] = interval === "safe" ? arm.safeInterval : arm.unsafeInterval;
  const estimate = interval === "safe" ? arm.safeRate : arm.unsafeRate;
  return <div className="interval-row">
    <span className="version-mark">{arm.variant.toUpperCase()}</span>
    <div className="interval-rail" aria-hidden="true">
      <motion.span initial={false} animate={{ left: `${low}%`, width: `${high - low}%` }}
        transition={still ? timing.instant : springs.slider} />
      <motion.i initial={false} animate={{ left: `${estimate}%` }} transition={still ? timing.instant : springs.slider} />
    </div>
    <span className="mono"><Value value={estimate} unit="percent" /> observed <span className="muted">· <Value value={low} unit="percent" /> to <Value value={high} unit="percent" /></span></span>
  </div>;
}
