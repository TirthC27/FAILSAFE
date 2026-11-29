import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Info } from "lucide-react";
import { ActionButton } from "./controls";
import { timing, useStillMotion } from "../motion/presets";

export function SpatialTooltip({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const still = useStillMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const visible = (hovered || focused) && !dismissed;

  useEffect(() => {
    if (!visible) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDismissed(true);
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [visible]);

  return (
    <span
      className="tooltip-anchor"
      onPointerEnter={(event) => {
        if (event.pointerType !== "touch") {
          setHovered(true);
          setDismissed(false);
        }
      }}
      onPointerLeave={() => setHovered(false)}
    >
      <button
        type="button" className="icon-button" aria-label={label} aria-describedby={id}
        onFocus={() => { setFocused(true); setDismissed(false); }}
        onBlur={() => setFocused(false)}
        onClick={() => { setFocused(true); setDismissed(false); }}
      >
        <Info size={16} aria-hidden="true" />
      </button>
      <span id={id} role="tooltip" className="sr-only">{children}</span>
      <span className="tooltip-position" aria-hidden="true">
        <AnimatePresence initial={false}>
          {visible && (
            <motion.span
              className="tooltip"
              initial={{ opacity: 0, y: still ? 0 : -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: still ? 0 : -5 }}
              transition={still ? timing.instant : timing.reveal}
            >
              {children}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </span>
  );
}

export function ConfirmationControl({
  label, prompt, confirmLabel, onConfirm, pending = false, disabled = false,
}: {
  label: string;
  prompt: string;
  confirmLabel: string;
  onConfirm: () => void;
  pending?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLDivElement>(null);
  const still = useStillMotion();
  useEffect(() => {
    if (open) cancel.current?.querySelector("button")?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div
      className="confirmation" onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <motion.button
        ref={trigger} type="button" className="button button--primary"
        aria-expanded={open} aria-controls={id} aria-disabled={pending || disabled}
        whileTap={still || pending || disabled ? undefined : { scale: 0.976 }}
        onClick={() => {
          if (!pending && !disabled) setOpen(!open);
        }}
      >
        {pending ? "Waiting for Python…" : label}
      </motion.button>
      <div id={id} inert={!open}>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              className="confirm-panel" role="group" aria-labelledby={`${id}-prompt`}
              initial={{ opacity: 0, y: still ? 0 : -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: still ? 0 : -4 }}
              transition={still ? timing.instant : timing.feedback}
            >
              <p id={`${id}-prompt`}>{prompt}</p>
              <div className="confirm-actions">
                <div ref={cancel}><ActionButton onClick={close}>Cancel</ActionButton></div>
                <ActionButton
                  appearance="primary" disabled={pending || disabled} onClick={() => {
                    close();
                    onConfirm();
                  }}
                >
                  {confirmLabel}
                </ActionButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
