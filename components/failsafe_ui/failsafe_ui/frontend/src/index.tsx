import type { FrontendRenderer, FrontendRendererArgs } from "@streamlit/component-v2-lib";
import { createRoot, type Root } from "react-dom/client";
import { DesignLab } from "./playground/DesignLab";
import { Console } from "./console/Console";
import type { LabData, LabEvent } from "./types/bridge";
import type { ConsoleAction, ConsoleData } from "./console/types";
import sans from "../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2?no-inline";
import mono from "../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2?no-inline";
import "./styles/lab.css";
import "./styles/console.css";
import "./styles/workspace.css";
import "./styles/inspection.css";

type BridgeState = { action: LabEvent | ConsoleAction };
type BridgeData = (LabData & { kind?: never }) | ConsoleData;
const roots = new WeakMap<FrontendRendererArgs["parentElement"], Root>();

// Shell and Lab can load this bundle under separate component URLs on the same page.
for (const [family, url] of [["FAILSAFE Geist", sans], ["FAILSAFE Geist Mono", mono]]) {
  if (![...document.fonts].some((font) => font.family === family)) {
    document.fonts.add(new FontFace(family, `url("${url}")`, { weight: "100 900" }));
  }
}

const render: FrontendRenderer<BridgeState, BridgeData> = ({ parentElement, data, setTriggerValue }) => {
  const mount = parentElement.querySelector(".failsafe-root");
  if (!mount) throw new Error("FAILSAFE component mount element is missing.");

  let root = roots.get(parentElement);
  if (!root) {
    root = createRoot(mount);
    roots.set(parentElement, root);
  }
  const send = (event: BridgeState["action"]) => setTriggerValue("action", event);
  root.render(data.kind === "console" ? <Console data={data} send={send} /> : <DesignLab data={data} send={send} />);

  return () => {
    roots.get(parentElement)?.unmount();
    roots.delete(parentElement);
  };
};

export default render;
