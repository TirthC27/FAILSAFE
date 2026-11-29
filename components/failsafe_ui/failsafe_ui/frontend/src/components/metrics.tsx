import { AnimatePresence, motion } from "motion/react";
import { Check, Circle, OctagonX, Pause, Play, ShieldAlert } from "lucide-react";
import { timing, useStillMotion } from "../motion/presets";

export type NumberUnit = "integer" | "percent" | "currency" | "tokens" | "duration";

export function AnimatedNumber({
  value, unit = "integer", locale = "en-US", currency = "USD",
}: {
  value: number;
  unit?: NumberUnit;
  locale?: string;
  currency?: string;
}) {
  const still = useStillMotion();
  const options: Record<NumberUnit, Intl.NumberFormatOptions> = {
    integer: { maximumFractionDigits: 0 },
    percent: { style: "percent", maximumFractionDigits: 2 },
    currency: { style: "currency", currency },
    tokens: { maximumFractionDigits: 0 },
    duration: { style: "unit", unit: "millisecond", maximumFractionDigits: 2 },
  };
  const formatted = Number.isFinite(value)
    ? new Intl.NumberFormat(locale, options[unit]).format(unit === "percent" ? value / 100 : value)
    : "—";
  const text = unit === "tokens" && Number.isFinite(value) ? `${formatted} tokens` : formatted;
  return (
    <span className="animated-number mono">
      <span className="sr-only">{text}</span>
      <AnimatePresence initial={false}>
        <motion.span
          key={text} aria-hidden="true"
          initial={{ opacity: 0, y: still ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: still ? 0 : -6 }}
          transition={still ? timing.instant : timing.number}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const statuses = {
  idle: { label: "Idle", Icon: Circle },
  running: { label: "Running", Icon: Play },
  paused: { label: "Paused", Icon: Pause },
  completed: { label: "Completed", Icon: Check },
  blocked: { label: "Blocked", Icon: ShieldAlert },
  failed: { label: "Failed", Icon: OctagonX },
};
export type Status = keyof typeof statuses;

export function ExecutionStatus({ status }: { status: Status }) {
  const still = useStillMotion();
  const { label, Icon } = statuses[status];
  return (
    <div className={`execution execution--${status}`} role="status">
      <span className="execution-symbol" aria-hidden="true">
        <motion.span
          key={status}
          initial={still ? false : { opacity: 0, scale: 0.72, rotate: -16 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={still ? timing.instant : timing.feedback}
        >
          <Icon size={19} strokeWidth={1.65} />
        </motion.span>
      </span>
      <span>{label}</span>
    </div>
  );
}
