import { useEffect, useRef, useState } from "react";
import { follow } from "../console/links";
import type { ConsoleAction } from "../console/types";
import type { Go, Href } from "../console/types";
import { PageTitle } from "./ui";
import { Playground } from "./Playground";
import { Benchmark, Experiment } from "./Evaluation";
import type { Operation, WorkspaceData } from "./types";

export function Workspace({
  data, business, businessId, go, href, send, ambience, setAmbience,
}: {
  data: WorkspaceData; business: string; businessId: string; go: Go; href: Href;
  send: (event: ConsoleAction) => void; ambience: boolean; setAmbience: (open: boolean) => void;
}) {
  const [request, setRequest] = useState<string | null>(null);
  const waiting = useRef<string | null>(null);
  const deferred = useRef<Operation | null>(null);
  const pending = request !== null && request !== data.ack;
  useEffect(() => {
    if (request !== null && request === data.ack) setRequest(null);
    if (waiting.current === data.ack) {
      waiting.current = null;
      if (deferred.current) {
        const next = deferred.current;
        deferred.current = null;
        dispatch(next);
      }
    }
  }, [data.ack, request]);

  function dispatch(op: Operation, background = false) {
    if (waiting.current !== null && waiting.current !== data.ack) {
      if (!background && !pending) deferred.current = op;
      return;
    }
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (value) => value.toString(16).padStart(2, "0")).join("");
    waiting.current = id;
    if (!background) setRequest(id);
    send({ type: "workspace", request: id, page: data.kind, business: businessId, ...op });
  }
  function update(op: Operation) { dispatch(op); }
  useEffect(() => {
    if ((!data.current?.active && !data.queued) || pending || data.kind === "playground") return;
    const timer = window.setTimeout(() => dispatch({ operation: "refresh" }, true), 2200);
    return () => window.clearTimeout(timer);
  });

  const props = { data, business, go, href, send: update, pending };
  if (data.kind === "playground") return <Playground {...props} ambience={ambience} setAmbience={setAmbience} />;
  const tab = data.kind;
  return (
    <div className="workspace">
      <PageTitle title="Evaluation" description="Compare agent behavior across paired benchmarks and enrolled experiments." business={business} />
      <nav className="evaluation-tabs" aria-label="Evaluation tabs">
        {(["benchmark", "experiment"] as const).map((item) => (
          <a key={item} href={href(item)} aria-current={tab === item ? "page" : undefined}
            onClick={(event) => follow(event, () => go(item))}>
            {item === "benchmark" ? "Benchmark" : "Experiment"}
          </a>
        ))}
      </nav>
      {tab === "benchmark" ? <Benchmark {...props} /> : <Experiment {...props} />}
    </div>
  );
}
