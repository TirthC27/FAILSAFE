import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { springs, timing, useStillMotion } from "../motion/presets";
import type { ExecutionSummaryData } from "./types";

export function ExecutionSummary({ summary }: { summary?: ExecutionSummaryData }) {
  const [open, setOpen] = useState(true);
  const still = useStillMotion();
  const id = useId();
  if (!summary) return null;
  return <section className="execution-summary" aria-label="Execution summary" data-open={open}>
    <button type="button" className="execution-summary-toggle" aria-expanded={open}
      aria-controls={id} onClick={() => setOpen(!open)}>
      <span><span className="micro">FROM RECORDED EVIDENCE</span><strong>Execution summary</strong></span>
      <motion.span aria-hidden="true" animate={{ rotate: open ? 180 : 0 }}
        transition={still ? timing.instant : springs.layout}><ChevronDown size={15} /></motion.span>
    </button>
    <AnimatePresence initial={false}>
      {open && <motion.div id={id} className="execution-summary-body"
        initial={still ? false : { opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
        transition={still ? timing.instant : { opacity: timing.reveal, height: springs.layout }}>
        <p>{summary.text}</p>
        <details><summary>Supporting trace facts</summary>
          <ul>{summary.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>
        </details>
      </motion.div>}
    </AnimatePresence>
  </section>;
}
