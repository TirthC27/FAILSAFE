import { useState } from "react";
import { FlaskConical, Play } from "lucide-react";
import { SegmentedControl, SpatialTooltip } from "../components";
import { Estimate, PageTitle, ProviderInput, RunBadge, WorkButton, WorkNotice } from "./ui";
import { TraceTheatre } from "./Trace";
import type { Mode, Provider, WorkspaceProps } from "./types";

const modes = [
  { value: "v1", label: "V1" }, { value: "v2", label: "V2" }, { value: "both", label: "Compare both" },
] as const;

export function Playground({
  data, business, go, href, send, pending, ambience, setAmbience,
}: WorkspaceProps & { ambience: boolean; setAmbience: (open: boolean) => void }) {
  const catalog = data.catalog ?? [];
  const [provider, setProvider] = useState<Provider>(data.current?.provider ?? data.preferredProvider ?? "live");
  const [mode, setMode] = useState<Mode>(data.result?.mode ?? "v2");
  const [scenario, setScenario] = useState(catalog[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const current = data.current?.provider === provider ? data.current : null;
  const result = current || (!data.current && provider === "offline") ? data.result : null;
  const selectedMode = result?.mode ?? mode;
  const runs = data.runs.filter((run) => run.provider === provider);
  const resume = current?.status === "running" && !current.active;
  const disabled = pending || data.publicDemo || (provider === "live" && !data.ready);
  const providerLabel = provider === "offline" ? "Offline replay" : data.liveLabel ?? "Live inference";

  return <div className="workspace playground" data-immersive={ambience}>
    <div className="work-surround" inert={ambience}>
      <PageTitle title="Playground" description="Run a synthetic customer scenario and inspect what each agent actually did." business={business} />
    </div>
    <div className="work-grid work-play" data-split={mode === "both"}>
      <section className="work-config work-surround" aria-labelledby="play-inputs" inert={ambience}>
        <div className="work-section-head"><h2 id="play-inputs">Execution setup</h2><FlaskConical size={17} aria-hidden="true" /></div>
        <div className="work-form">
          <div className="work-field"><span>Provider</span>
            <ProviderInput provider={provider} label={data.liveLabel ?? "Live inference"} onChange={setProvider} />
          </div>
          <div className="work-field"><span>Agent version</span><SegmentedControl label="Agent version" options={modes} value={mode} onChange={setMode} /></div>
          <label className="work-field">Saved Playground run
            <select value={current?.id ?? ""} disabled={pending} onChange={(event) => send({ operation: "select", run: event.target.value || null })}>
              <option value="">New conversation</option>
              {runs.map((run) => <option key={run.id} value={run.id}>{run.id} · {run.status}</option>)}
            </select>
          </label>
          <label className="work-field">Customer scenario
            <select value={scenario} onChange={(event) => setScenario(event.target.value)} disabled={Boolean(current) || pending}>
              {catalog.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <div className="work-field">
            <label htmlFor="customer-message">Customer message <span className="muted">Optional</span></label>
            <textarea id="customer-message" value={message} maxLength={1000} placeholder="Use the fixture message or write a custom request."
              disabled={Boolean(current) || pending} onChange={(event) => setMessage(event.target.value)} />
            <div className="workspace-footnote"><span>Use {"{id}"} for the synthetic record.</span><span className="mono">{message.length}/1000</span></div>
          </div>
          <Estimate data={data} arms={current ? Math.max(0, current.planned - current.done) : mode === "both" ? 2 : 1} provider={provider} />
          <WorkButton primary disabled={disabled || Boolean(current && !resume) || !scenario}
            onClick={() => send({ operation: resume ? "resume" : "start", provider, mode, scenario, message, run: current?.id })}>
            <Play size={15} aria-hidden="true" />{pending ? "Submitting…" : resume ? "Resume comparison" : "Run conversation"}
          </WorkButton>
          <div className="workspace-footnote"><span>Excluded from canary enrollment.</span><SpatialTooltip label="About agent selection">The selected version runs explicitly. Comparison runs both agents on the same scenario.</SpatialTooltip></div>
        </div>
        <WorkNotice>{data.notice}</WorkNotice>
      </section>
      <div className="work-main">
        {current && <div className="work-runline work-surround" inert={ambience}><RunBadge run={current} /><span className="mono">{current.id} · {current.done}/{current.planned} saved</span></div>}
        <TraceTheatre key={provider} result={result} mode={selectedMode} provider={providerLabel} pending={pending}
          go={go} href={href} ambience={ambience} setAmbience={setAmbience} />
      </div>
    </div>
  </div>;
}
