import { createContext, useContext } from "react";

export const MotionPreference = createContext(false);
export const useStillMotion = () => useContext(MotionPreference);

export const springs = {
  press: { type: "spring", stiffness: 560, damping: 38 },
  slider: { type: "spring", stiffness: 440, damping: 42 },
  layout: { type: "spring", stiffness: 340, damping: 35 },
} as const;

export const timing = {
  instant: { duration: 0 },
  reveal: { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const },
  number: { duration: 0.24, ease: "easeOut" },
  feedback: { duration: 0.22, ease: "easeOut" },
} as const;
