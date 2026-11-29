import { useEffect, useRef, useState } from "react";
import type { LabAction, LabEvent } from "../types/bridge";

export function useLabAction(revision: number, send: (event: LabEvent) => void) {
  const inFlight = useRef<number>(null);
  const [waiting, setWaiting] = useState<number | null>(null);
  const [failed, setFailed] = useState<number | null>(null);

  useEffect(() => {
    if (waiting !== revision) return;
    const timeout = window.setTimeout(() => {
      inFlight.current = null;
      setWaiting(null);
      setFailed(revision);
    }, 8000);
    return () => window.clearTimeout(timeout);
  }, [revision, waiting]);

  function submit(action: LabAction) {
    if (inFlight.current === revision) return;
    inFlight.current = revision;
    setWaiting(revision);
    setFailed(null);
    send({ ...action, revision });
  }

  return { pending: waiting === revision, error: failed === revision, submit };
}
