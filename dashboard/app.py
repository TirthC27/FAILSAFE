"""FAILSAFE local evidence console."""

from __future__ import annotations

from urllib.parse import urlencode

import streamlit as st

from dashboard import control_plane, data, inspection, overview, public_demo, views, workspace
from dashboard.design_lab import design_lab

st.set_page_config(page_title="FAILSAFE", page_icon="◈", layout="wide")

COMPONENT_KEY = "failsafe_console"


@st.cache_resource
def prepare_public_fixture():
    """Create the labeled synthetic fixture once per public server process."""
    data.seed(data.DEMO_DB)
    data.seed_public_financial_fixture()
    return True


if public_demo.enabled():
    prepare_public_fixture()
GROUPS = (
    ("Overview", (("", "Overview", None),)),
    ("Playground", (("playground", "Playground", views.playground),)),
    (
        "Evaluation",
        (
            ("benchmark", "Benchmark", views.benchmark),
            ("experiment", "Experiment", views.experiment),
        ),
    ),
    (
        "Control Plane",
        (
            ("flags", "Flags", views.flags),
            ("run_control", "Run Control", views.run_control),
        ),
    ),
    (
        "Supervisor",
        (
            ("supervisor", "Supervisor", views.supervisor),
            ("approvals", "Approvals", views.approvals),
        ),
    ),
    (
        "Inspector",
        (
            ("traces", "Traces", views.traces),
            ("ledger", "Ledger", views.ledger),
        ),
    ),
    ("Protection", (("runaway", "Runaway protection", views.runaway), ("impact", "Impact", views.impact))),
    ("Development", (("design_lab", "Design Lab", design_lab),)),
)


def render_overview():
    render_shell("")


def remember_selection(current):
    event = st.session_state[COMPONENT_KEY].get("action")
    if not isinstance(event, dict):
        return
    if event.get("type") == "business" and event.get("value") in list(views.Business):
        business = views.Business(event["value"])
        st.session_state["selected_business"] = business
        st.query_params["business"] = business.value
        for key in (
            "trace",
            "source",
            "ledger_source",
            "play_run",
            "play_provider",
            "bench_run",
            "bench_provider",
            "experiment_run",
        ):
            if key in st.query_params:
                del st.query_params[key]
    if event.get("type") == "source":
        business = views.selected_business()
        if event.get("value") in [source.id for source in overview.sources(business)]:
            st.session_state[f"overview_source_{business}"] = event["value"]
    if event.get("type") == "workspace" and current in workspace.PAGES:
        if public_demo.permits(current, event):
            workspace.perform(current, views.selected_business(), event)
        else:
            state = workspace.scoped_state(current, views.selected_business())
            state.update(
                ack=event.get("request"),
                notice="Public evidence demo: execution is disabled.",
            )
    if event.get("type") == "control" and current in control_plane.PAGES:
        if public_demo.permits(current, event):
            control_plane.perform(current, views.selected_business(), event)
        else:
            st.session_state["phase4_ack"] = event.get("request")
            st.session_state["phase4_notice"] = (
                "Public evidence demo: operator actions are disabled."
            )
    if (
        event.get("type") == "inspection"
        and current in inspection.PAGES
        and public_demo.permits(current, event)
    ):
        inspection.perform(current, views.selected_business(), event)


def render_shell(current):
    business = views.selected_business()
    base = "/" + str(st.get_option("server.baseUrlPath") or "").strip("/")
    base = base.rstrip("/")
    snapshot = (
        overview.snapshot(business, st.session_state.get(f"overview_source_{business}"))
        if not current
        else None
    )
    shell = {
        "kind": "console",
        "publicDemo": public_demo.enabled(),
        "page": current,
        "base": base,
        "business": business.value,
        "businesses": [{"id": item.value, "label": item.label} for item in views.Business],
        "groups": [
            {
                "label": group,
                "pages": [
                    {
                        "id": slug,
                        "label": label,
                        "href": f"{base}/{slug}?" + urlencode({"business": business.value}),
                    }
                    for slug, label, _ in entries
                ],
            }
            for group, entries in GROUPS
        ],
        "overview": snapshot,
        "workspace": workspace.snapshot(current, business) if current in workspace.PAGES else None,
        "control": control_plane.snapshot(current, business) if current in control_plane.PAGES else None,
        "inspection": inspection.snapshot(current, business) if current in inspection.PAGES else None,
    }
    try:
        from failsafe_ui import render_console
    except ImportError as exc:
        if exc.name != "failsafe_ui":
            raise
        st.error("Install the local React component package using docs/UI_PROGRESS.md.")
        result = None
    else:
        result = render_console(
            key=COMPONENT_KEY, data=shell, on_action_change=lambda: remember_selection(current)
        )
    if result is None:
        for target in pages.values():
            st.page_link(target, label=target.title, query_params={"business": business.value})
        return False
    event = result.get("action")
    if not isinstance(event, dict) or event.get("type") != "navigate":
        return True
    target = event.get("page")
    if not isinstance(target, str) or target not in pages:
        return True
    params = {"business": business.value}
    if target == "traces":
        trace = event.get("trace")
        source = event.get("source")
        if (
            isinstance(trace, str)
            and 0 < len(trace) <= 160
            and source in [item.id for item in inspection._trace_sources(business)]
        ):
            params.update(trace=trace, source=source)
        elif isinstance(source, str) and source in [item.id for item in inspection._trace_sources(business)]:
            params["source"] = source
    if target == "ledger":
        scope = event.get("ledger_source")
        if isinstance(scope, str) and scope in views.ledger_sources(business):
            params["ledger_source"] = scope
    if target == "runaway":
        trace = event.get("trace")
        if isinstance(trace, str) and 0 < len(trace) <= 160:
            params["trace"] = trace
    st.switch_page(pages[target], query_params=params)


linked_business = st.query_params.get("business")
if linked_business in set(views.Business):
    st.session_state["selected_business"] = views.Business(linked_business)

st.html(
    """
<style>
html {--failsafe-rail: 240px;}
html[data-failsafe-collapsed="true"] {--failsafe-rail: 65px;}
html[data-failsafe-overview="true"] [data-testid="stAppViewContainer"] {background: #111;}
html[data-failsafe-overview] [data-testid="stHeader"] {display: none;}
[data-testid="stMain"] .block-container:has(.st-key-failsafe_console) {
    max-width: none; padding: 0 0 3rem; margin-left: var(--failsafe-rail);
    width: calc(100% - var(--failsafe-rail)); gap: 0;
    transition: margin-left 220ms ease, width 220ms ease;
}
[data-testid="stMain"] .block-container:has(.st-key-failsafe_console)
    > [data-testid="stVerticalBlock"]
    > :not(.st-key-failsafe_console, :has(.st-key-failsafe_console)) {
    margin-inline: clamp(16px, 4vw, 60px);
    font-family: "FAILSAFE Geist", system-ui, sans-serif;
}
[data-testid="stMetric"] {border: 1px solid rgba(155, 168, 194, .28);
    border-radius: 12px; padding: 1rem 1.25rem;}
.failsafe-kicker {font-size: .84rem; letter-spacing: .12em; color: #638ff5;
    text-transform: uppercase; font-weight: 700;}
html[data-failsafe-ambience="true"] [data-testid="stMain"] {overflow: hidden;}
@media (max-width: 760px) {
    [data-testid="stMain"] .block-container:has(.st-key-failsafe_console) {
        margin-left: 0; width: 100%;
    }
}
@media (prefers-reduced-motion: reduce) {
    [data-testid="stMain"] .block-container:has(.st-key-failsafe_console) {transition: none;}
}
</style>
"""
)
pages = {
    slug: st.Page(
        view if slug else render_overview, title=label, url_path=slug or None, default=not slug
    )
    for _, entries in GROUPS
    for slug, label, view in entries
}
page = st.navigation(list(pages.values()), position="hidden")
if not page.url_path or not render_shell(page.url_path) or page.url_path not in workspace.PAGES | control_plane.PAGES | inspection.PAGES:
    if public_demo.enabled() and page.url_path:
        st.info("This legacy operator page is unavailable in the public evidence demo.")
    else:
        page.run()
