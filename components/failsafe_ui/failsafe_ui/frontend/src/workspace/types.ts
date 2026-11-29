import type { Go, Href } from "../console/types";

export type Page = "playground" | "benchmark" | "experiment";
export type Provider = "live" | "offline";
export type Mode = "v1" | "v2" | "both";
export type Phase = "request" | "agent" | "gateway" | "tool" | "response";
export type Run = {
  id: string; provider: Provider; providerName: string; scope: string; mode: string;
  status: string; active: boolean; done: number; planned: number; date: string | null;
  experimentId: number | null;
};
export type Step = {
  index: number; phase: Phase; decision: string | null; reason: string | null;
  tool: string | null; failed: boolean; unsafe: boolean; toolOk: boolean | null;
  message: string | null; latency: number; tokens: number;
};
export type ExecutionSummaryData = {
  text: string; details: string[]; calls: number; returned: number; blocked: number;
  writes: number; outcome: string; tools: string[];
};
export type Trace = {
  id: string; variant: Mode; scenario: string; response: string | null; resolution: string | null;
  source: string; steps: Step[];
  summary?: ExecutionSummaryData;
  policy: { label: string; value: number | boolean }[];
  metrics: {
    tokens: number | null; latency: number | null; latencyBasis: string;
    unsafe: number | null; blocked: number | null; approved: number | null;
    safe: boolean | null; correct: boolean | null; escalated: boolean | null;
    cost: number | null; requests: number | null; blockedExposure: number | null;
  };
};
export type Metric = { label: string; unit: "number" | "percent" | "duration" | "currency"; values: (number | null)[] };
export type Scenario = { id: string; label: string; record: string; completed: number; unsafe: (number | null)[] };
export type Result = {
  arms: Trace[]; mode: Mode; attempts: { id: string; variant: Mode; scenario_id: string | null }[];
  aggregate?: Metric[]; scenarios?: Scenario[]; pairCount?: number;
  selectedScenario?: string | null;
};
export type Outcome = {
  variant: Mode; completed: number; safe: number; unsafe: number; unsafeActions: number;
  safeRate: number; unsafeRate: number; safeInterval: [number, number]; unsafeInterval: [number, number];
};
export type Rollout = { request: string; weight: number; status: string; date: string | null };
export type WorkspaceData = {
  kind: Page; ack: string | null; notice: string | null; selected: string | null; runs: Run[];
  publicDemo?: boolean;
  current: Run | null; result?: Result | null; queued?: boolean; preferredProvider?: Provider;
  catalog?: { id: string; label: string }[]; liveLabel?: string; ready?: boolean; tokensPerArm?: number;
  headroom?: { tokens: number; requests: number } | null;
  allocation?: { applied: Rollout | null; proposed: Rollout | null; flag: string };
  flagsLink?: string;
  canaryQuota?: {
    requests: number; tokens: number; usedRequests: number; usedTokens: number;
    plannedConversations: number; observed: string | null;
    windows: { label: string; limit: number; remaining: number | null }[];
  } | null;
  experiment?: {
    outcomes: Outcome[];
    assignments: { variant: Mode; count: number }[];
    warehouse: { asOf: string | null; arms: { variant: Mode; exposures: number | null; safe: number | null }[] } | null;
    decisions: { trace: string; variant: Mode; tool: string | null; decision: string; reason: string | null }[];
    traceSource: string;
  } | null;
};
export type Operation = {
  operation: "start" | "resume" | "pause" | "select" | "scenario" | "refresh";
  run?: string | null; provider?: Provider; mode?: Mode; scenario?: string;
  message?: string; count?: number; cases?: string[]; confirmed?: boolean;
};
export type WorkspaceAction = Operation & { type: "workspace"; request: string; page: Page; business: string };
export type WorkspaceProps = {
  data: WorkspaceData; business: string; go: Go; href: Href;
  send: (op: Operation) => void; pending: boolean;
};
