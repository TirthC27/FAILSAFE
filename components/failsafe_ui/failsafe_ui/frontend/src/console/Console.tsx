import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  ArrowDown, ArrowRight, ArrowUp, Box, Braces, ChevronDown, ChevronRight,
  Circle, Command, FlaskConical, Gauge, LayoutGrid, Menu, PanelLeftClose,
  PanelLeftOpen, Radar, Search, ShieldCheck, SlidersHorizontal, X,
} from "lucide-react";
import { MotionPreference, springs, timing } from "../motion/presets";
import { Overview } from "./Overview";
import { Workspace } from "../workspace/Workspace";
import { ControlPlane } from "../control/ControlPlane";
import { Inspection } from "../inspection/Inspection";
import { follow } from "./links";
import type { ConsoleAction, ConsoleData, Destination, Go, Href } from "./types";

const groupIcons = {
  Overview: LayoutGrid, Playground: FlaskConical, Evaluation: Gauge, "Control Plane": SlidersHorizontal,
  Supervisor: Radar, Inspector: Search, Protection: ShieldCheck, Development: Braces,
};

export function Console({ data, send }: { data: ConsoleData; send: (action: ConsoleAction) => void }) {
  const still = Boolean(useReducedMotion());
  const collapseKey = data.base + "/failsafe-rail";
  const [collapsed, setCollapsed] = useState(() => sessionStorage.getItem(collapseKey) === "true");
  const [drawer, setDrawer] = useState(false);
  const [ambience, setAmbience] = useState(false);
  const [command, setCommand] = useState(false);
  const commandButton = useRef<HTMLButtonElement>(null);
  const drawerButton = useRef<HTMLButtonElement>(null);
  const drawerClose = useRef<HTMLButtonElement>(null);
  const active = data.groups.find((group) => group.pages.some(({ id }) => id === data.page));
  const page = active?.pages.find(({ id }) => id === data.page);
  const business = data.businesses.find(({ id }) => id === data.business)?.label ?? data.business;
  const term = still ? timing.instant : springs.layout;
  const fullCanvas = Boolean(data.overview || data.workspace || data.control || data.inspection);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.failsafeCollapsed = String(collapsed);
    root.dataset.failsafeOverview = String(fullCanvas);
    root.dataset.failsafeAmbience = String(ambience);
    sessionStorage.setItem(collapseKey, String(collapsed));
    return () => {
      delete root.dataset.failsafeCollapsed;
      delete root.dataset.failsafeOverview;
      delete root.dataset.failsafeAmbience;
    };
  }, [ambience, collapseKey, collapsed, fullCanvas]);

  useEffect(() => {
    if (drawer) drawerClose.current?.focus();
  }, [drawer]);

  useLayoutEffect(() => {
    setAmbience(false);
    setCommand(false);
    setDrawer(false);
  }, [data.page]);

  const closeDrawer = () => {
    setDrawer(false);
    drawerButton.current?.focus();
  };

  useLayoutEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k" && !ambience) {
        event.preventDefault();
        if (event.repeat) return;
        if (drawer) closeDrawer();
        setCommand((open) => !open);
      }
      if (event.key === "Escape" && !command && drawer) closeDrawer();
    }
    document.addEventListener("keydown", shortcut, true);
    return () => document.removeEventListener("keydown", shortcut, true);
  }, [ambience, command, drawer]);

  const go: Go = (target, details) => {
    if (drawer) closeDrawer();
    if (command) setCommand(false);
    if (target !== data.page || details) {
      if (ambience) setAmbience(false);
      send({ type: "navigate", page: target, ...details });
    }
  };
  const href: Href = (target, details) => {
    const params = new URLSearchParams({ business: data.business });
    for (const [key, value] of Object.entries(details ?? {})) {
      if (value) params.set(key, value);
    }
    return `${data.base}/${target}?${params}`;
  };

  return (
    <MotionPreference.Provider value={still}>
      <div className="console" data-collapsed={collapsed} data-drawer={drawer} data-ambience={ambience}>
        {data.publicDemo && <div role="status" style={{ background: "#352f20", color: "#f7dfb1", padding: "8px 20px", fontSize: 12 }}>Public evidence demo · synthetic fixtures and recorded evidence · execution and operator actions disabled</div>}
        <LayoutGroup id="failsafe-shell">
          <div className="shell-chrome" inert={ambience}>
            {drawer && <button type="button" className="drawer-scrim" aria-label="Dismiss navigation" onClick={closeDrawer} tabIndex={-1} />}
            <aside className="shell-rail" id="failsafe-navigation" aria-label="Application sidebar">
              <div className="rail-top">
                <a className="rail-brand" href={href("")} aria-label="FAILSAFE Overview" onClick={(event) => follow(event, () => go(""))}>
                  <span className="console-brand-mark" aria-hidden="true"><Box size={21} strokeWidth={1.55} /></span>
                  <span className="rail-name">FAILSAFE</span>
                </a>
                <motion.button
                  type="button" className="rail-toggle console-icon" aria-controls="failsafe-navigation"
                  aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  whileTap={still ? undefined : { scale: 0.94 }} transition={springs.press}
                  onClick={() => setCollapsed(!collapsed)}
                >
                  {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
                </motion.button>
                <button ref={drawerClose} type="button" className="drawer-close console-icon" aria-label="Close navigation" onClick={closeDrawer}>
                  <X size={18} />
                </button>
              </div>
              <label className="rail-environment">
                <span className="micro">Business environment</span>
                <span className="environment-control">
                  <span className="environment-glyph" aria-hidden="true">{business[0]}</span>
                  <select
                    aria-label="Business environment" value={data.business}
                    onChange={(event) => send({ type: "business", value: event.currentTarget.value })}
                  >
                    {data.businesses.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                  </select>
                  <ChevronDown size={14} aria-hidden="true" />
                </span>
              </label>
              <nav className="primary-nav" aria-label="Primary navigation">
                {data.groups.map((group) => {
                  const Icon = groupIcons[group.label as keyof typeof groupIcons];
                  const main = group.pages[0];
                  const selected = active === group;
                  const development = group.label === "Development";
                  return (
                    <div key={group.label} className={development ? "nav-group nav-development" : "nav-group"}>
                      {development && <span className="micro rail-name nav-section">Development</span>}
                      <motion.a
                        className="nav-primary" href={main.href}
                        aria-label={development ? main.label : group.label}
                        title={development ? main.label : group.label}
                        aria-current={data.page === main.id ? "page" : undefined}
                        data-active={selected}
                        onClick={(event) => follow(event, () => {
                          if (collapsed && group.pages.length > 1 && !drawer) setCollapsed(false);
                          go(selected ? data.page : main.id);
                        })}
                        whileTap={still ? undefined : { scale: 0.976 }} transition={springs.press}
                      >
                        {selected && <motion.span className="nav-indicator" layoutId={still ? undefined : "active-route"} transition={term} aria-hidden="true" />}
                        <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
                        <span className="rail-name">{development ? main.label : group.label}</span>
                        {group.pages.length > 1 && <ChevronRight className="nav-chevron rail-name" size={13} aria-hidden="true" />}
                      </motion.a>
                      {selected && group.pages.length > 1 && (
                        <div className="nav-secondary">
                          {group.pages.map((entry) => (
                            <a href={entry.href} key={entry.id} aria-current={data.page === entry.id ? "page" : undefined}
                              onClick={(event) => follow(event, () => go(entry.id))}>{entry.label}</a>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>
            </aside>
            <header className="shell-topbar">
              <div className="breadcrumbs">
                <button ref={drawerButton} type="button" className="drawer-trigger console-icon" aria-label="Open navigation"
                  aria-controls="failsafe-navigation" aria-expanded={drawer} onClick={() => setDrawer(true)}>
                  <Menu size={20} />
                </button>
                <span className="crumb-parent">{active?.label ?? "FAILSAFE"}</span>
                {active?.label !== page?.label && <><ChevronRight size={13} /><strong>{page?.label}</strong></>}
              </div>
              <div className="top-tools">
                <span className="shell-status" data-active={data.overview?.active ?? false}>
                  <Circle size={7} fill="currentColor" aria-hidden="true" />
                  {data.overview?.active ? "Live worker active" : "Evidence console"}
                </span>
                <motion.button ref={commandButton} type="button" className="command-trigger"
                  aria-label="Open command menu" aria-keyshortcuts="Control+K Meta+K"
                  onClick={() => setCommand(true)} whileTap={still ? undefined : { scale: 0.976 }} transition={springs.press}>
                  <Search size={15} aria-hidden="true" /><span>Command</span><kbd>Ctrl K</kbd>
                </motion.button>
              </div>
            </header>
          </div>
          {data.overview && (
            <Overview evidence={data.overview} business={business} go={go} href={href}
              onSource={(value) => send({ type: "source", value })} onRefresh={() => send({ type: "refresh" })}
              ambience={ambience} setAmbience={setAmbience} />
          )}
          {data.workspace && <Workspace key={`${data.workspace.kind}-${data.business}`} data={data.workspace}
            business={business} businessId={data.business} go={go} href={href} send={send}
            ambience={ambience} setAmbience={setAmbience} />}
          {data.control && <ControlPlane key={`${data.control.kind}-${data.business}`} data={data.control}
            business={business} businessId={data.business} go={go} href={href} send={send}
            ambience={ambience} setAmbience={setAmbience} />}
          {data.inspection && <Inspection key={`${data.inspection.kind}-${data.business}`} data={data.inspection}
            business={business} go={go} href={href} send={send}
            ambience={ambience} setAmbience={setAmbience} />}
        </LayoutGroup>
        {command && (
          <CommandMenu groups={data.groups} still={still} go={go}
            onClose={() => { setCommand(false); commandButton.current?.focus(); }} />
        )}
      </div>
    </MotionPreference.Provider>
  );
}
function CommandMenu({
  groups, still, go, onClose,
}: { groups: ConsoleData["groups"]; still: boolean; go: Go; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const entries = groups.flatMap((group) => group.pages.map((page) => ({ ...page, group: group.label })));
  const filtered = entries.filter(({ label, group }) => `${group} ${label}`.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => {
    dialog.current?.showModal();
    input.current?.focus();
  }, []);
  useEffect(() => {
    dialog.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [index]);

  const dismiss = () => {
    dialog.current?.close();
    onClose();
  };
  const run = (entry: Destination) => {
    dismiss();
    go(entry.id);
  };
  return (
    <dialog ref={dialog} className="command-dialog" aria-label="Command menu"
      onCancel={(event) => { event.preventDefault(); dismiss(); }}>
      <motion.div className="command-panel" initial={still ? false : { opacity: 0, y: -5 }}
        animate={{ opacity: 1, y: 0 }} transition={still ? timing.instant : timing.reveal}>
        <div className="command-search">
          <Command size={18} aria-hidden="true" />
          <input ref={input} placeholder="Go to a page…" aria-label="Search destinations"
            role="combobox" aria-expanded="true" aria-controls="command-results" autoComplete="off"
            aria-activedescendant={filtered[index] ? `command-entry-${index}` : undefined}
            value={query} onChange={(event) => { setQuery(event.currentTarget.value); setIndex(0); }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                if (filtered.length) setIndex((index + filtered.length + (event.key === "ArrowDown" ? 1 : -1)) % filtered.length);
              }
              if (event.key === "Enter" && filtered[index]) run(filtered[index]);
            }} />
          <button className="console-icon" type="button" aria-label="Close command menu" onClick={dismiss}><X size={17} /></button>
        </div>
        <ul id="command-results" role="listbox" aria-label="Destinations" className="command-results">
          {filtered.map((entry, position) => (
            <li key={entry.id} role="option" aria-selected={position === index} id={`command-entry-${position}`}
              onClick={() => run(entry)}>
              <span>{entry.label}</span>{entry.group !== entry.label && <small>{entry.group}</small>}
              <ArrowRight size={14} aria-hidden="true" />
            </li>
          ))}
        </ul>
        {!filtered.length && <p className="empty-command" role="status">No matching destinations.</p>}
        <div className="command-footer"><ArrowUp size={12} /><ArrowDown size={12} /> select <kbd>Enter</kbd> open <kbd>Esc</kbd> close</div>
      </motion.div>
    </dialog>
  );
}
