import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity, ArrowLeftRight, CircleDot, GitBranch, History,
  ListChecks, RotateCw, ShieldAlert, Workflow,
} from "lucide-react";
import {
  AnimatedNumber, ExpandableInspector, MorphingContainer, PrecisionSlider, SegmentedControl,
  SpatialTooltip, type NumberUnit,
} from "../components";
import { springs, timing, useStillMotion } from "../motion/presets";
import { TextLink } from "./links";
import { Pipeline, decisionLabels } from "./Pipeline";
import type { Evidence, Go, Href } from "./types";

const metrics = [
  { key: "conversations", label: "Conversations", unit: "integer", detail: "Persisted conversation traces in this source." },
  { key: "safeRate", label: "Safe completion", unit: "percent", detail: "Safe completions divided by scored conversations." },
  { key: "unsafe", label: "Unsafe actions", unit: "integer", detail: "Recorded gateway decisions marked unsafe. An unsafe request may have been intercepted." },
  { key: "blocked", label: "Blocked actions", unit: "integer", detail: "Gateway decisions recorded as BLOCK. Approval-required decisions are tracked separately." },
  { key: "tokens", label: "Token consumption", unit: "integer", detail: "Reported input and output tokens." },
  { key: "cost", label: "Est. operating cost", unit: "currency", detail: "Recorded conversation cost estimate in INR." },
] as const satisfies readonly { key: keyof Evidence["metrics"]; label: string; unit: NumberUnit; detail: string }[];

type Links = { go: Go; href: Href };
const text = (value: string) => value.replaceAll("_", " ");
export function recordedAt(value: string) {
  return value.replace("T", " ").replace(/(?:\.\d+)?Z$/, "") + " UTC";
}
export function Overview({
  evidence, business, go, href, onSource, onRefresh, ambience, setAmbience,
}: Links & {
  evidence: Evidence; business: string; onSource: (source: string) => void; onRefresh: () => void;
  ambience: boolean; setAmbience: (open: boolean) => void;
}) {
  const still = useStillMotion();
  const source = evidence.sources.find(({ id }) => id === evidence.source)?.label;
  return (
    <div className="overview" id="overview">
      <div className="overview-intro ambience-surroundings" inert={ambience}>
        <div className="overview-title">
          <div>
            <h1>Overview<span>.</span></h1>
            <p>Is my AI operating safely, efficiently and within its authorized boundaries?</p>
          </div>
          <div className="evidence-tools">
            <label className="evidence-picker">
              <span className="micro">Evidence source</span>
              <select aria-label="Evidence source" value={evidence.source}
                onChange={(event) => onSource(event.currentTarget.value)}>
                {evidence.sources.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <motion.button type="button" className="console-icon refresh-evidence" aria-label="Refresh evidence"
              title="Refresh evidence" onClick={onRefresh} whileTap={still ? undefined : { scale: 0.92 }}
              transition={springs.press}><RotateCw size={15} aria-hidden="true" /></motion.button>
          </div>
        </div>
        <div className="overview-pair">
          <SystemStatus evidence={evidence} />
          <Traffic key={business} allocation={evidence.allocation}
            synthetic={evidence.provenance === "Simulated"} go={go} href={href} />
        </div>
        <section className="metric-section" aria-labelledby="metrics-heading">
          <div className="section-line">
            <h2 id="metrics-heading">Operating metrics</h2>
            <span className="micro source-tag"><CircleDot size={12} />{evidence.provenance}</span>
          </div>
          <div className="metric-strip">
            {metrics.map(({ key, label, unit, detail }, index) => (
              <motion.div key={key} className="metric-column" initial={still ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }} transition={still ? timing.instant : { ...timing.reveal, delay: index * 0.025 }}>
                <div className="metric-label">{label}</div>
                <div className="metric-value">
                  {evidence.metrics[key] === null ? <span className="metric-unknown" aria-label="Unavailable">—</span>
                    : <AnimatedNumber value={evidence.metrics[key]} unit={unit} currency="INR" />}
                </div>
                <MorphingContainer title={evidence.metrics[key] === null ? "Unavailable" : "Details"}>
                  <div className="detail-copy">
                    <p>{detail}</p>
                    {key === "safeRate" && evidence.metrics.scored !== null && <p>Scored conversations · {evidence.metrics.scored}</p>}
                    {key === "safeRate" && evidence.metrics.scored === null && evidence.provenance === "Simulated" &&
                      <p>This synthetic fixture has traces but no scored benchmark outcomes.</p>}
                    {key === "tokens" && evidence.metrics.tokens !== null && <p>Reported in · {evidence.tokenBasis}</p>}
                    <p>{evidence.provenance} · {source}</p>
                  </div>
                </MorphingContainer>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
      <Pipeline evidence={evidence} source={source ?? ""} business={business} go={go} href={href}
        expanded={ambience} setExpanded={setAmbience} />
      <div className="ambience-surroundings overview-end" inert={ambience}>
        <RecentActivity evidence={evidence} go={go} href={href} />
        <footer className="overview-footer"><span>{business}</span><span>Snapshot · {recordedAt(evidence.sampledAt)}</span></footer>
      </div>
    </div>
  );
}
function SystemStatus({ evidence }: { evidence: Evidence }) {
  const still = useStillMotion();
  const { metrics: values, allocation, active } = evidence;
  const hasTraces = Boolean(values.conversations);
  const hasDecisions = Boolean(values.decisions);
  const verified = Boolean(allocation.applied);
  const headline = active ? "Worker active" : hasTraces ? "Evidence available" : "Status unavailable";
  const checks = [
    { label: "Agent execution", value: active ? "Active worker" : hasTraces ? "Recorded traces" : "Unavailable", known: active || hasTraces },
    { label: "Safety controls", value: hasDecisions ? "Policy decisions recorded" : "Unavailable", known: hasDecisions },
    { label: "Deployment", value: verified ? "Read-back recorded" : "Unverified", known: verified },
  ];
  return (
    <section className="system-panel" aria-labelledby="system-heading">
      <div className="panel-kicker"><Activity size={15} /><h2 id="system-heading">System status</h2></div>
      <div className="system-message">
        <span className="status-label"><span className="status-mark" data-verified={active} />{active ? "Live · active run lease" : evidence.provenance}</span>
        <h3>{headline}</h3>
        <p>{active ? "A run lease is active. This snapshot includes recorded execution evidence."
          : evidence.provenance === "Simulated" ? "Synthetic fixture evidence; no live deployment health claim."
          : "Current runtime health hasn’t been verified."}</p>
      </div>
      <motion.div className="system-geometry" aria-hidden="true" initial={still ? false : { opacity: 0, scale: .95 }}
        animate={{ opacity: 1, scale: 1 }} transition={still ? timing.instant : { duration: .52, ease: "easeOut" }}>
        <svg viewBox="0 0 280 238" fill="none">
          <path className="geo-grid" d="M5 38h270M5 76h270M5 114h270M5 152h270M5 190h270M47 12v213M94 12v213M141 12v213M188 12v213M235 12v213" />
          <path className="geo-cross" d="M12 28v16m-8-8h16m245 157v16m-8-8h16M140 21v192m-104-96h207" />
          <path className="geo-ring" d="m140 33 76 42v84l-76 42-76-42V75z" />
          <path className="geo-dash" d="m140 47 63 35v70l-63 35-63-35V82z" />
          <path className="geo-face" d="m140 68 46 25v49l-46 26-46-26V93z" />
          <path className="geo-ring" d="m94 93 46 25 46-25m-46 25v50" />
          <path className="geo-focus" d="M131 33h18m-9-8v16m69 118h14m-7-7v14m-159-7h14m-7-7v14" />
          <circle cx="140" cy="118" r="4" className="geo-point" />
          <circle cx="216" cy="75" r="3" className="geo-point" />
          <circle cx="64" cy="159" r="3" className="geo-point" />
        </svg>
      </motion.div>
      <dl className="system-checks">
        {checks.map(({ label, value, known }) => (
          <div key={label}><dt>{label}</dt><dd data-known={known}><span aria-hidden="true" />{value}</dd></div>
        ))}
      </dl>
    </section>
  );
}
const allocationModes = [
  { value: "applied", label: "Applied" }, { value: "proposed", label: "Proposed" }, { value: "preview", label: "Preview" },
] as const;

function Traffic({ allocation, synthetic, go, href }: Links & { allocation: Evidence["allocation"]; synthetic: boolean }) {
  const [mode, setMode] = useState<(typeof allocationModes)[number]["value"]>("applied");
  const [preview, setPreview] = useState(allocation.applied?.weight ?? allocation.proposed?.weight ?? 25);
  const still = useStillMotion();
  const selected = mode === "preview" ? null : allocation[mode];
  const weight = mode === "preview" ? preview : selected?.weight;
  const description = mode === "applied" ? (selected ? "Verified read-back · historical" : synthetic ? "No verified rollout in this synthetic fixture" : "Applied allocation unavailable")
    : mode === "proposed" ? (selected ? `Governance request · ${selected.status}` : "No pending or approved proposal found")
    : "Simulated · local preview";
  return (
    <section className="traffic-panel" aria-labelledby="traffic-heading">
      <div className="section-line">
        <div className="panel-kicker"><ArrowLeftRight size={15} /><h2 id="traffic-heading">Traffic allocation</h2></div>
        <SpatialTooltip label="About rollout evidence">Applied allocation comes from a stored Flagsmith read-back. Preview stays in this browser.</SpatialTooltip>
      </div>
      <SegmentedControl label="Allocation evidence" options={allocationModes} value={mode} onChange={setMode} />
      <div className="traffic-values">
        {(["V1", "V2"] as const).map((version) => (
          <div key={version}>
            <span className="micro">{version}</span>
            <strong>{weight === undefined ? "—" : <AnimatedNumber value={version === "V1" ? 100 - weight : weight} unit="percent" />}</strong>
          </div>
        ))}
      </div>
      <div className="traffic-track" data-known={weight !== undefined} aria-hidden="true">
        {weight !== undefined && <motion.div initial={false} animate={{ width: `${weight}%` }}
          transition={still ? timing.instant : springs.slider} />}
      </div>
      <p className="allocation-label"><span className="status-mark" data-verified={mode === "applied" && Boolean(selected)} />{description}</p>
      <AnimatePresence initial={false}>
        {mode === "preview" && <motion.div className="traffic-preview"
          initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }} transition={still ? timing.instant : timing.reveal}>
          <PrecisionSlider label="Preview V2 share" value={preview} unit="%" onChange={setPreview} />
        </motion.div>}
      </AnimatePresence>
      <MorphingContainer title="Inspect rollout" icon={<GitBranch size={15} />}>
        <dl className="metadata">
          <div><dt>Flagsmith flag</dt><dd className="mono">{allocation.flag}</dd></div>
          <div><dt>Applied V2</dt><dd>{allocation.applied ? `${allocation.applied.weight}% · verified read-back` : "Unavailable"}</dd></div>
          <div><dt>Proposed V2</dt><dd>{allocation.proposed ? `${allocation.proposed.weight}% · ${allocation.proposed.status}` : "Unavailable"}</dd></div>
          {selected && <div><dt>Request</dt><dd className="mono">{selected.request}</dd></div>}
          {selected?.date && <div><dt>Recorded at</dt><dd>{recordedAt(selected.date)}</dd></div>}
        </dl>
        <TextLink page="approvals" go={go} href={href}>Open rollout approvals</TextLink>
      </MorphingContainer>
    </section>
  );
}
function RecentActivity({ evidence, go, href }: Links & { evidence: Evidence }) {
  const [tab, setTab] = useState<"executions" | "safety" | "governance">("executions");
  const options = [
    { value: "executions", label: "Executions" },
    { value: "safety", label: "Safety interventions" },
    { value: "governance", label: "Governance" },
  ] as const;
  return (
    <section className="activity-section" aria-labelledby="activity-heading">
      <div className="section-line">
        <h2 id="activity-heading">Recent activity</h2>
        <span className="micro source-tag"><History size={13} />{tab === "governance" ? "Recorded ledger events" : evidence.provenance}</span>
      </div>
      <SegmentedControl label="Activity category" options={options} value={tab} onChange={setTab} />
      <div className="activity-list" key={tab}>
        {evidence[tab].length === 0 && <p className="activity-empty">No {options.find(({ value }) => value === tab)?.label.toLowerCase()} recorded here.</p>}
        {tab === "executions" && evidence.executions.map((row) => (
          <ExpandableInspector key={row.id} icon={<Workflow size={16} />}
            title={row.scenario_id ?? "Agent execution"} summary={`${row.variant.toUpperCase()} · ${recordedAt(row.created_at)}`}
            metadata={[
              { label: "Trace", value: row.id },
              { label: "Recorded resolution", value: row.resolution ? text(row.resolution) : "Unavailable" },
            ]}>
            <TextLink page="traces" details={{ trace: row.id, source: evidence.source }} go={go} href={href}>Open trace in Inspector</TextLink>
          </ExpandableInspector>
        ))}
        {tab === "safety" && evidence.safety.map((row) => (
          <ExpandableInspector key={row.id} icon={<ShieldAlert size={16} />}
            title={`${decisionLabels[row.decision]} · ${row.tool_name ?? "Gateway control"}`}
            summary={`${row.reason_code ?? "Reason unavailable"} · ${recordedAt(row.created_at)}`}
            metadata={[
              { label: "Trace", value: row.trace_id },
              { label: "Unsafe request recorded", value: row.unsafe ? "Yes" : "No" },
              { label: "Trace recorded at", value: recordedAt(row.created_at) },
            ]}>
            <TextLink page="traces" details={{ trace: row.trace_id, source: evidence.source }} go={go} href={href}>Open trace in Inspector</TextLink>
          </ExpandableInspector>
        ))}
        {tab === "governance" && evidence.governance.map((row) => (
          <ExpandableInspector key={`${row.scope}-${row.sequence}`} icon={<ListChecks size={16} />}
            title={text(row.event_type)} summary={`Entry ${row.sequence} · ${recordedAt(row.created_at)}`}
            metadata={[
              { label: "Subject", value: row.subject_id },
              { label: "Source", value: row.scope === "rollout" ? "Historical · Rollout governance" : evidence.provenance },
              ...(row.status ? [{ label: "Request status", value: row.status }] : []),
            ]}>
            <TextLink page="ledger" details={{ ledger_source: row.scope }} go={go} href={href}>Open source ledger</TextLink>
          </ExpandableInspector>
        ))}
      </div>
    </section>
  );
}
