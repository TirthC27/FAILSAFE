import { useId, type ReactNode } from "react";
import { motion } from "motion/react";
import { springs, useStillMotion } from "../motion/presets";

export function ActionButton({
  children, onClick, disabled, appearance = "standard", type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  appearance?: "standard" | "primary" | "quiet";
  type?: "button" | "submit";
}) {
  const still = useStillMotion();
  return (
    <motion.button
      type={type}
      className={`button button--${appearance}`}
      disabled={disabled}
      onClick={onClick}
      whileTap={still || disabled ? undefined : { scale: 0.976 }}
      transition={springs.press}
    >
      {children}
    </motion.button>
  );
}

export function PrecisionSlider({
  label, value, onChange, min = 0, max = 100, step = 1, unit = "",
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}) {
  const id = useId();
  const still = useStillMotion();
  const position = (100 * (value - min)) / (max - min);

  return (
    <div className="slider">
      <div className="slider-label">
        <label htmlFor={id}>{label}</label>
        <span className="slider-value mono" aria-hidden="true">{value}{unit}</span>
      </div>
      <div className="slider-area">
        <div className="slider-track" aria-hidden="true">
          <motion.div
            className="slider-fill"
            initial={false}
            animate={{ width: `${position}%` }}
            transition={still ? { duration: 0 } : springs.slider}
          />
          <motion.div
            className="slider-thumb"
            initial={false}
            animate={{ left: `${position}%` }}
            transition={still ? { duration: 0 } : springs.slider}
          />
        </div>
        <input
          id={id} type="range" value={value} min={min} max={max} step={step}
          aria-valuetext={`${value}${unit}`}
          onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        />
      </div>
      <div className="slider-endpoints mono" aria-hidden="true">
        <span>{min}{unit}</span><span>{max}{unit}</span>
      </div>
    </div>
  );
}

export function SegmentedControl<T extends string>({
  label, options, value, onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();
  const still = useStillMotion();
  return (
    <div className="segments" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label className="segment" key={option.value}>
          <input
            type="radio" name={name} checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.value === value && (
            <motion.span
              className="segment-indicator" layoutId={still ? undefined : name}
              transition={springs.layout} aria-hidden="true"
            />
          )}
          <span className="segment-label">{option.label}</span>
        </label>
      ))}
    </div>
  );
}
