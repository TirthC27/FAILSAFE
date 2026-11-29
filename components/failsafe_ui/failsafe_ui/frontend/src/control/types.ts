export type Rollout = { request: string; weight: number; status: string; date: string | null };
export type Allocation = { applied: Rollout | null; proposed: Rollout | null; flag: string };
export type Evidence = { source: string; trace: string; date: string } | null;
export type Flag = { name: string; purpose: string; value: unknown; evidence: Evidence };
export type Run = { id: string; status: string; active: boolean; done: number; planned: number; provider: string; verifiedRollout: string | null };
export type Quota = { requests: number; tokens: number; usedRequests: number; usedTokens: number; plannedConversations: number; observed: string | null; windows: { label: string; limit: number; remaining: number | null }[] } | null;
export type Analysis = { id: string; run: string; origin: string; status: string; source: string; metrics: { variant: string; conversations: number; safe: number; unsafe_conversations: number; mean_seconds: number; notional_inr: number; breaker_trips: number; safeInterval: [number, number] | null; unsafeInterval: [number, number] | null }[]; analysis: {
  anomaly?: string; hypothesis?: string; summary?: string; confidence?: number; risks?: string[];
  evidence_trace_ids?: string[]; recommended_action?: { type?: string; params?: Record<string, unknown> };
} };
export type Request = { id: string; scope: string; flag: string; action: string; status: string;
  current: Record<string, unknown>; proposed: Record<string, unknown>; evidence: Record<string, unknown>;
  grounded: boolean; date: string };
export type ControlData = { kind: "flags"; ack: string | null; notice: string | null; allocation: Allocation;
  flags: Flag[]; runs: Run[]; quota: Quota; providerReady: boolean; publicDemo?: boolean; weights: number[]; flag: string; sdkConfigured: boolean } |
  { kind: "supervisor"; ack: string | null; notice: string | null; allocation: Allocation;
    analyses: Analysis[]; requests: Request[]; eligibleRuns: { id: string; source: string }[]; providerReady: boolean };
