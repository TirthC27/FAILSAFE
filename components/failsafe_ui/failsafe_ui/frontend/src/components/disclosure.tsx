import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { springs, timing, useStillMotion } from "../motion/presets";

export function MorphingContainer({
  title, summary, icon, children,
}: {
  title: string;
  summary?: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const still = useStillMotion();
  const id = useId();
  return (
    <div className="disclosure" data-open={open}>
      <button
        type="button" className="disclosure-toggle" id={`${id}-toggle`}
        aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
      >
        {icon && <span className="disclosure-icon" aria-hidden="true">{icon}</span>}
        <span className="disclosure-name">
          <strong>{title}</strong>
          {summary && <span>{summary}</span>}
        </span>
        <motion.span
          className="chevron" aria-hidden="true" initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={still ? timing.instant : springs.layout}
        >
          <ChevronDown size={16} />
        </motion.span>
      </button>
      <div id={id} role="region" aria-labelledby={`${id}-toggle`} inert={!open}>
        <AnimatePresence initial={false} mode="sync">
          {open && (
            <motion.div
              className="disclosure-body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={still ? timing.instant : { height: springs.layout, opacity: timing.reveal }}
            >
              <div className="disclosure-content">{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export function ExpandableInspector({
  title, summary, icon, metadata, args, children,
}: {
  title: string;
  summary?: string;
  icon?: ReactNode;
  metadata: readonly { label: string; value: string }[];
  args?: Json;
  children?: ReactNode;
}) {
  return (
    <MorphingContainer title={title} summary={summary} icon={icon}>
      <dl className="metadata">
        {metadata.map(({ label, value }) => (
          <div key={label}><dt>{label}</dt><dd className="mono">{value}</dd></div>
        ))}
      </dl>
      {args !== undefined && <>
        <div className="micro json-label">Tool arguments</div>
        <pre className="mono" tabIndex={0} aria-label="Tool arguments">{JSON.stringify(args, null, 2)}</pre>
      </>}
      {children}
    </MorphingContainer>
  );
}
