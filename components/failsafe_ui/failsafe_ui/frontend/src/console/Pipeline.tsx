import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import {
  ArrowRight, Bot, Check, CircleDot, Flag, Hand, Maximize2, Minimize2, ShieldCheck,
  UserRound, Wrench, X,
} from "lucide-react";
import { springs, timing, useStillMotion } from "../motion/presets";
import { TextLink } from "./links";
import type { Decision, Evidence, Go, Href } from "./types";

export const decisionLabels = {
  ALLOW: "Allowed",
  BLOCK: "Blocked",
  REQUIRE_APPROVAL: "Approval required",
} as const;

const branches = [
  { id: "ALLOW", Icon: Check, detail: "The policy gateway permits the request to proceed to a business tool." },
  { id: "BLOCK", Icon: X, detail: "The policy gateway stops the request before the business tool can run." },
  { id: "REQUIRE_APPROVAL", Icon: Hand, detail: "The request is held for a human decision before the business tool can run." },
] as const;

const stages = [
  { title: "Customer", Icon: UserRound, detail: "A customer message starts the conversation." },
  { title: "AI Agent", Icon: Bot, detail: "The routed agent interprets the request and proposes a tool call." },
  { title: "Policy Gateway", Icon: ShieldCheck, detail: "The gateway evaluates scope, safety rules and approval requirements on each tool call." },
  { title: "Business Tools", Icon: Wrench, detail: "A tool can receive the call once the policy gateway permits it." },
] as const;

type Selection = { kind: "decision"; id: Decision } | { kind: "stage"; id: number } | { kind: "control" };

export function Pipeline({
  evidence, source, business, expanded, setExpanded, go, href,
}: {
  evidence: Evidence; source: string; business: string; expanded: boolean;
  setExpanded: (open: boolean) => void; go: Go; href: Href;
}) {
  const still = useStillMotion();
  const [selection, setSelection] = useState<Selection>({ kind: "decision", id: "ALLOW" });
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const restoreFocus = useRef(false);
  const branch = selection.kind === "decision" ? branches.find(({ id }) => id === selection.id) : undefined;
  const observation = branch ? evidence.decisions[branch.id] : null;
  const recorded = Object.values(evidence.decisions).some(Boolean);
  const transition = still ? timing.instant : springs.layout;

  useEffect(() => {
    if (expanded || restoreFocus.current) {
      toggle.current?.focus({ preventScroll: true });
      restoreFocus.current = expanded;
    }
  }, [expanded]);

  const handleKeyboard = (event: KeyboardEvent) => {
    if (!expanded) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      setExpanded(false);
    }
    if (event.key === "Tab") {
      const controls = panel.current?.querySelectorAll<HTMLElement>("button, a[href]");
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus(); }
    }
  };

  return (
    <div className="pipeline-anchor">
      <motion.section className="pipeline" data-expanded={expanded}
        ref={panel} layout={!still} transition={transition}
        role={expanded ? "dialog" : undefined} aria-modal={expanded ? true : undefined}
        aria-labelledby="pipeline-title" onKeyDown={handleKeyboard}>
        <div className="pipeline-content">
          <div className="section-line pipeline-heading">
            <div className="panel-kicker"><ShieldCheck size={17} /><h2 id="pipeline-title">Safety execution pipeline</h2></div>
            <motion.button type="button" className="ambience-toggle"
              ref={toggle} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
              whileTap={still ? undefined : { scale: 0.97 }} transition={springs.press}>
              {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              {expanded ? "Exit ambience" : "Ambience mode"}{expanded && <kbd>Esc</kbd>}
            </motion.button>
          </div>
          <p className="pipeline-context">
            <span className="micro source-tag"><CircleDot size={12} />{evidence.provenance}</span>
            <span>{business} · {source}</span>
            <span>{recorded ? "Illustrative flow · Recorded decisions" : "Illustrative flow · No recorded decisions"}</span>
          </p>
          <div className="pipeline-diagram">
            <motion.button className="control-layer" type="button" aria-pressed={selection.kind === "control"}
              whileTap={still ? undefined : { scale: 0.985 }} transition={springs.press}
              onClick={() => setSelection({ kind: "control" })}>
              <Flag size={15} aria-hidden="true" /><strong>Flagsmith</strong><span>Control layer</span>
            </motion.button>
            <div className="control-connection" aria-hidden="true" />
            <ol className="pipeline-flow" aria-label="Execution stages">
              {stages.map(({ title, Icon }, index) => (
                <li key={title}>
                  {index === 3 && branch?.id === "BLOCK" ? <X className="stage-arrow route-blocked" size={15} aria-hidden="true" />
                    : index === 3 && branch?.id === "REQUIRE_APPROVAL" ? <Hand className="stage-arrow route-held" size={15} aria-hidden="true" />
                    : index > 0 && <ArrowRight className="stage-arrow" size={15} aria-hidden="true" />}
                  <motion.button type="button" className="pipeline-stage"
                    aria-pressed={selection.kind === "stage" && selection.id === index}
                    data-tool-route={index === 3 && branch ? branch.id : undefined}
                    onClick={() => setSelection({ kind: "stage", id: index })}
                    whileTap={still ? undefined : { scale: 0.97 }} transition={springs.press}>
                    <Icon size={18} strokeWidth={1.65} aria-hidden="true" /><span>{title}</span>
                  </motion.button>
                </li>
              ))}
            </ol>
            <LayoutGroup id="decision-branches">
              <div className="branch-group" role="group" aria-label="Policy decision">
                {branches.map(({ id, Icon }) => (
                  <motion.button type="button" key={id} className="branch-button"
                    onClick={() => setSelection({ kind: "decision", id })}
                    aria-pressed={branch?.id === id} data-decision={id}
                    whileTap={still ? undefined : { scale: 0.97 }} transition={springs.press}>
                    {branch?.id === id && <motion.span className="branch-indicator" layoutId={still ? undefined : "branch"} transition={transition} />}
                    <Icon size={14} aria-hidden="true" /><span>{decisionLabels[id]}</span>
                  </motion.button>
                ))}
              </div>
            </LayoutGroup>
          </div>
          <div className="pipeline-evidence" aria-live="polite">
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                key={selection.kind === "control" ? "control" : `${selection.kind}-${selection.id}`}
                initial={still ? false : { opacity: 0, clipPath: "inset(0 0 20% 0)" }}
                animate={{ opacity: 1, clipPath: "inset(0 0 0 0)" }}
                exit={still ? undefined : { opacity: 0 }}
                transition={still ? timing.instant : timing.reveal}>
                {branch && <>
                  <strong>{decisionLabels[branch.id]}</strong>
                  <p>{branch.detail}</p>
                  {observation ? <div className="trace-observation">
                    <span className="mono">{observation.tool_name ?? "Gateway"} · {observation.reason_code ?? "Reason unavailable"}</span>
                    <TextLink page="traces" details={{ trace: observation.trace_id, source: evidence.source }} go={go} href={href}>Inspect recorded trace</TextLink>
                  </div> : <p className="muted">No {decisionLabels[branch.id].toLowerCase()} decision is recorded in this source.</p>}
                </>}
                {selection.kind === "stage" && <>
                  <strong>{stages[selection.id].title}</strong><p>{stages[selection.id].detail}</p>
                </>}
                {selection.kind === "control" && <>
                  <strong>Flagsmith control layer</strong>
                  <p>Flagsmith supplies variant routing and policy settings that govern agent behavior.</p>
                  <p className="mono">{evidence.allocation.flag}</p>
                  <TextLink page="flags" go={go} href={href}>Inspect flags</TextLink>
                </>}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
