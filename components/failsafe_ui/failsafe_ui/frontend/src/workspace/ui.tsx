import type { ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowRight, CircleDot, FlaskConical, RotateCw } from "lucide-react";
import { AnimatedNumber, SegmentedControl } from "../components";
import { springs, useStillMotion } from "../motion/presets";
import type { Provider, Run, WorkspaceData } from "./types";

export function PageTitle({ title, description, business }: { title: string; description: string; business: string }) {
  return (
    <div className="workspace-title">
      <div><h1>{title}<span>.</span></h1><p>{description}</p></div>
      <span className="workspace-tag micro"><FlaskConical size={13} />{business} · Synthetic customers</span>
    </div>
  );
}

export function WorkButton({
  children, onClick, disabled, primary = false,
}: { children: ReactNode; onClick: () => void; disabled?: boolean; primary?: boolean }) {
  const still = useStillMotion();
  return (
    <motion.button type="button" className={`button ${primary ? "work-primary" : "work-secondary"}`}
      onClick={onClick} disabled={disabled} whileTap={still || disabled ? undefined : { scale: .976 }} transition={springs.press}>
      {children}
    </motion.button>
  );
}

export function RunBadge({ run, queued = false }: { run: Run | null; queued?: boolean }) {
  const status = queued ? "Worker starting" : run?.active ? "Worker active" :
    run?.status === "running" ? "Checkpoint saved" : run?.status ?? "No run selected";
  return <span className="workspace-tag micro" data-running={run?.active || queued}><CircleDot size={12} />{status}</span>;
}

export function ProviderInput({ provider, label, onChange }: { provider: Provider; label: string; onChange: (value: Provider) => void }) {
  return <SegmentedControl label="Execution provider" value={provider} options={[
    { value: "live", label }, { value: "offline", label: "Offline replay" },
  ]} onChange={onChange} />;
}

export function Estimate({
  arms, data, provider,
}: { arms: number; data: WorkspaceData; provider: Provider }) {
  if (provider === "offline") return <p className="work-hint">{data.publicDemo
    ? "Offline execution is view-only in this public demo. Inspect the recorded synthetic traces."
    : "FakeLLM uses scripted fixtures. External inference calls are disabled in this mode."}</p>;
  return <div className="work-estimate">
    <span className="micro">Live allowance estimate</span>
    <p><b>{(arms * (data.tokensPerArm ?? 0)).toLocaleString()}</b> tokens <b>{arms * 4}</b> requests</p>
    <p>{data.headroom ? `Tracked headroom · ${data.headroom.tokens.toLocaleString()} tokens · ${data.headroom.requests.toLocaleString()} requests` : "Tracked headroom unavailable"}</p>
    {!data.ready && <p className="work-warning">{data.publicDemo
      ? "Live inference is disabled in the public evidence demo. Recorded traces remain available for inspection."
      : "Configure the live inference provider to start."}</p>}
  </div>;
}

export function Value({
  value, unit = "number",
}: { value: number | null | undefined; unit?: "number" | "percent" | "duration" | "currency" }) {
  if (value === null || value === undefined) return <span aria-label="Unavailable">—</span>;
  return <AnimatedNumber value={value} unit={unit === "number" ? "integer" : unit} currency="INR" />;
}

export function WorkNotice({ children }: { children?: ReactNode }) {
  return children ? <p className="work-warning workspace-notice" role="status">{children}</p> : null;
}

export function Refresh({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return <WorkButton onClick={onClick} disabled={disabled}><RotateCw size={14} aria-hidden="true" />Refresh evidence</WorkButton>;
}

export function EmptyResult({ title, detail }: { title: string; detail: string }) {
  return <div className="work-empty"><ArrowRight size={21} aria-hidden="true" /><h3>{title}</h3><p>{detail}</p></div>;
}
