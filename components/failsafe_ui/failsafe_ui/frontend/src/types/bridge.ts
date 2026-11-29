export type LabData = {
  revision: number;
  allocation: number;
  latency: number;
  saved: boolean;
  renderCount: number;
};

export type LabAction =
  | { action: "save"; allocation: number }
  | { action: "sample" };

export type LabEvent = LabAction & { revision: number };
