import { useEffect, useState } from "react";
import {
  Activity, ArrowDown, ArrowRight, Box, Braces, Contrast, Layers3, RotateCcw, SlidersHorizontal,
} from "lucide-react";
import { motion } from "motion/react";
import {
  AnimatedNumber, ConfirmationControl, ExecutionStatus, ExpandableInspector,
  MorphingContainer, PrecisionSlider, SegmentedControl, SpatialTooltip, type Status,
} from "../components";
import { ActionButton } from "../components/controls";
import { useLabAction } from "../hooks/useLabAction";
import { MotionPreference } from "../motion/presets";
import type { LabData, LabEvent } from "../types/bridge";

const views = [
  { label: "V1 only", value: "v1" },
  { label: "V2 only", value: "v2" },
  { label: "Compare both", value: "compare" },
] as const;

const statusOptions: readonly { name: Status; label: string; detail: string }[] = [
  { name: "idle", label: "Idle", detail: "Waiting for an example run." },
  { name: "running", label: "Running", detail: "Loading the example trace." },
  { name: "paused", label: "Paused", detail: "The example is waiting for input." },
  { name: "completed", label: "Completed", detail: "The example trace is available." },
  { name: "blocked", label: "Blocked", detail: "The example is held for review." },
  { name: "failed", label: "Failed", detail: "Example read timed out. Select another state to reset." },
];

const palette = [
  ["canvas", "Canvas"], ["surface", "Surface"], ["text", "Text"], ["accent", "Accent"],
  ["risk", "Risk"], ["success", "Success"], ["warning", "Warning"],
] as const;

const traceMetadata = [
  { label: "Trace ID", value: "trace_demo_04" },
  { label: "Started", value: "10:42:08 UTC" },
  { label: "Decision", value: "Escalate" },
];

function useSystemMotionPreference() {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const preference = window.matchMedia(query);
    const update = () => setReduced(preference.matches);
    preference.addEventListener("change", update);
    update();
    return () => preference.removeEventListener("change", update);
  }, []);
  return reduced;
}

function MotionStudy({ still }: { still: boolean }) {
  const [take, setTake] = useState(0);
  return (
    <figure className="motion-study">
      <div className="study-drawing" aria-hidden="true">
        <div className="study-axis study-axis--horizontal" />
        <div className="study-axis study-axis--vertical" />
        <div className="plates" key={take}>
          <div className="plate plate--base"><span /><span /></div>
          <div className="plate plate--middle"><span /><span /></div>
          <div className="plate plate--top"><span /><span /></div>
        </div>
      </div>
      <figcaption>
        <span className="micro">Motion study <span aria-hidden="true">/</span> Offset planes</span>
        <button
          type="button" className="icon-button" aria-label="Replay motion study"
          onClick={() => setTake(take + 1)} disabled={still}
        >
          <RotateCcw size={15} aria-hidden="true" />
        </button>
      </figcaption>
    </figure>
  );
}

export function DesignLab({ data, send }: { data: LabData; send: (event: LabEvent) => void }) {
  const [light, setLight] = useState(false);
  const [previewStill, setPreviewStill] = useState(false);
  const [view, setView] = useState<(typeof views)[number]["value"]>("compare");
  const [allocation, setAllocation] = useState(data.allocation);
  const [status, setStatus] = useState<Status>("idle");
  const systemStill = useSystemMotionPreference();
  const still = systemStill || previewStill;
  const { pending, error, submit } = useLabAction(data.revision, send);
  const statusDetail = statusOptions.find((option) => option.name === status)?.detail;

  return (
    <MotionPreference.Provider value={still}>
      <main className="lab" data-theme={light ? "light" : "dark"} data-still={still}>
        <div className="lab-frame">
          <header className="lab-masthead">
            <div className="wordmark"><span className="brand-mark" aria-hidden="true" />FAILSAFE</div>
            <div className="preferences">
              <button type="button" className="preference" aria-pressed={light} onClick={() => setLight(!light)}>
                <Contrast size={15} aria-hidden="true" /> Light preview
              </button>
              <button
                type="button" className="preference" aria-pressed={still} disabled={systemStill}
                onClick={() => setPreviewStill(!previewStill)}
              >
                <Activity size={15} aria-hidden="true" /> {systemStill ? "Reduced by system" : "Reduced motion"}
              </button>
            </div>
          </header>

          <section className="hero" aria-labelledby="lab-heading">
            <div className="hero-copy">
              <div className="micro hero-kicker"><span aria-hidden="true" />Interface foundations</div>
              <h1 id="lab-heading">Design Lab<span>.</span></h1>
              <p>Interaction studies for a governed agent console. Explore the controls, inspect an example trace, and review a draft change.</p>
              <button
                type="button" className="hero-link"
                onClick={(event) => {
                  const heading = event.currentTarget.closest(".lab")?.querySelector<HTMLElement>("#bench-heading");
                  heading?.focus({ preventScroll: true });
                  heading?.scrollIntoView({ behavior: still ? "instant" : "smooth" });
                }}
              >
                Explore the workbench <ArrowDown size={15} aria-hidden="true" />
              </button>
            </div>
            <MotionStudy still={still} />
          </section>

          <section className="workbench" aria-labelledby="bench-heading">
            <div className="section-heading">
              <h2 id="bench-heading" tabIndex={-1}>Interaction workbench</h2>
              <span className="micro sample-label">Illustrative data</span>
            </div>
            <div className="workbench-grid">
              <section className="surface bench-panel configuration" aria-labelledby="config-heading">
                <div className="panel-heading">
                  <div className="panel-icon"><SlidersHorizontal size={18} aria-hidden="true" /></div>
                  <div><h3 id="config-heading">Rollout draft</h3><p>Compare versions and adjust the example allocation.</p></div>
                </div>
                <div className="control-block">
                  <div className="control-caption">Comparison mode</div>
                  <SegmentedControl label="Comparison mode" options={views} value={view} onChange={setView} />
                </div>
                <div className="control-block allocation">
                  <PrecisionSlider label="V2 traffic" value={allocation} onChange={setAllocation} unit="%" />
                </div>
                <div className="disclosure-offset">
                  <MorphingContainer title="Allocation details" summary="Traffic split" icon={<Box size={17} />}>
                    <dl className="metadata">
                      <div><dt>V1 traffic</dt><dd className="mono">{100 - allocation}%</dd></div>
                      <div><dt>V2 traffic</dt><dd className="mono">{allocation}%</dd></div>
                      <div><dt>Saved in session</dt><dd className="mono">{data.allocation}%</dd></div>
                    </dl>
                  </MorphingContainer>
                </div>
                <div className="review-row">
                  <ConfirmationControl
                    label="Review draft" prompt={`Save ${allocation}% V2 traffic in this lab session?`}
                    confirmLabel="Save draft" pending={pending}
                    onConfirm={() => submit({ action: "save", allocation })}
                  />
                  <div className="save-context">
                    {data.saved && (
                      <motion.span
                        key={data.allocation} className="save-result" role="status"
                        initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }}
                      >
                        Saved draft · {data.allocation}% V2
                      </motion.span>
                    )}
                    <span>Session only</span>
                  </div>
                </div>
              </section>

              <div className="bench-aside">
                <section className="surface sample-panel" aria-labelledby="sample-heading">
                  <div className="sample-top">
                    <h3 id="sample-heading">Response time</h3>
                    <SpatialTooltip label="About response time">Each sample is a fixed fixture sent by Python.</SpatialTooltip>
                  </div>
                  <div className="latency" aria-live="polite"><AnimatedNumber value={data.latency} unit="duration" /></div>
                  <div className="sample-bottom">
                    <span className="micro">Latency sample</span>
                    <ActionButton appearance="quiet" disabled={pending} onClick={() => submit({ action: "sample" })}>
                      Next sample <ArrowRight size={14} aria-hidden="true" />
                    </ActionButton>
                  </div>
                </section>

                <section className="surface status-panel" aria-labelledby="status-heading">
                  <div className="sample-top"><h3 id="status-heading">Execution state</h3><Activity size={16} aria-hidden="true" /></div>
                  <div className="status-preview">
                    <ExecutionStatus status={status} />
                    <p>{statusDetail}</p>
                  </div>
                  <label className="status-picker">
                    <span>Preview a state</span>
                    <select value={status} onChange={(event) => {
                      const next = statusOptions.find((option) => option.name === event.currentTarget.value);
                      if (next) setStatus(next.name);
                    }}>
                      {statusOptions.map((option) => <option key={option.name} value={option.name}>{option.label}</option>)}
                    </select>
                  </label>
                </section>
              </div>
            </div>
            {error && <p className="bridge-error" role="alert">Python did not acknowledge the action. Try again.</p>}
          </section>

          <section className="trace" aria-labelledby="trace-heading">
            <div className="section-heading"><h2 id="trace-heading">Trace inspector</h2></div>
            <ExpandableInspector
              title="Review refund request" summary="trace_demo_04 · Support gateway"
              icon={<Braces size={17} />} metadata={traceMetadata}
              args={{ tool: "refund_review", arguments: { order_id: "order_demo_274", amount: 48, currency: "USD" } }}
            />
          </section>

          <section className="foundations" aria-labelledby="foundations-heading">
            <div className="section-heading"><h2 id="foundations-heading">Design tokens</h2><Layers3 size={17} aria-hidden="true" /></div>
            <div className="palette">
              {palette.map(([token, name]) => (
                <div className="swatch" key={token}>
                  <div className={`swatch-color swatch--${token}`} aria-hidden="true" />
                  <span>{name}</span>
                </div>
              ))}
            </div>
            <div className="type-specimen surface">
              <div><span className="micro">Geist Sans</span><p>Decisions with context.</p></div>
              <div><span className="micro">Geist Mono</span><p className="mono">10:42:08 UTC / 0123456789</p></div>
            </div>
          </section>

          <footer className="lab-footer micro">
            <span>Streamlit Components v2</span>
            <span>Python renders <span className="render-count" data-testid="lab-render-count">{data.renderCount}</span></span>
          </footer>
        </div>
      </main>
    </MotionPreference.Provider>
  );
}
