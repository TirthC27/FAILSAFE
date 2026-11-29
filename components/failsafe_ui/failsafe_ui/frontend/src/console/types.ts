export type Destination = { id: string; label: string; href: string };
export type Group = { label: string; pages: Destination[] };
export type Navigate = {
  type: "navigate"; page: string; trace?: string; source?: string; ledger_source?: string;
};
export type ConsoleAction = Navigate | { type: "business" | "source"; value: string } | { type: "refresh" } | { type: "inspection"; operation: "verify" } | import("../workspace/types").WorkspaceAction | { type: "control"; request: string; page: "flags" | "supervisor"; business: string; operation: "refresh" | "read_remote" | "stage_rollout" | "start_canary" | "pause_canary" | "analyze"; weight?: number; count?: number; resume?: string | null; confirmed?: boolean; run?: string; source?: string; assisted?: boolean };
export type Go = (page: string, details?: Omit<Navigate, "type" | "page">) => void;
export type Href = (page: string, details?: Omit<Navigate, "type" | "page">) => string;

export type Decision = "ALLOW" | "BLOCK" | "REQUIRE_APPROVAL";
type Rollout = { request: string; weight: number; status: string; date: string | null };
export type Execution = {
  id: string; scenario_id: string | null; variant: string; resolution: string | null; created_at: string;
};
export type Intervention = {
  id: number; trace_id: string; tool_name: string | null; reason_code: string | null;
  unsafe: number; variant: string; created_at: string; decision: Decision;
};
export type Governance = {
  sequence: number; created_at: string; event_type: string; subject_id: string; status: string | null; scope: string;
};
export type Evidence = {
  source: string;
  sampledAt: string;
  sources: { id: string; label: string }[];
  provenance: string;
  active: boolean;
  tokenBasis: string;
  allocation: { applied: Rollout | null; proposed: Rollout | null; flag: string };
  metrics: Record<"conversations" | "safeRate" | "scored" | "unsafe" | "blocked" | "decisions" | "tokens" | "cost", number | null>;
  executions: Execution[];
  decisions: Record<Decision, Intervention | null>;
  safety: Intervention[];
  governance: Governance[];
};
export type ConsoleData = {
  kind: "console";
  publicDemo?: boolean;
  page: string;
  base: string;
  business: string;
  businesses: { id: string; label: string }[];
  groups: Group[];
  overview: Evidence | null;
  workspace: import("../workspace/types").WorkspaceData | null;
  control: import("../control/types").ControlData | null;
  inspection: import("../inspection/Inspection").InspectionData | null;
};
