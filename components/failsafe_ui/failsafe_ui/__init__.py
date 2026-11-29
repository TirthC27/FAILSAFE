"""Official Streamlit Components v2 mount for the packaged FAILSAFE UI."""

import json
from collections.abc import Callable
from pathlib import Path
from typing import TypedDict

import streamlit as st


class LabData(TypedDict):
    revision: int
    allocation: int
    latency: int
    saved: bool
    renderCount: int


def _render(name, key, data, on_action_change):
    manifest_path = Path(__file__).parent / "frontend" / "assets" / "manifest.json"
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        st.error("The React bundle is missing. See docs/UI_PROGRESS.md for the build command.")
        return None

    component = st.components.v2.component(
        f"failsafe-ui.{name}",
        html='<div class="failsafe-root"></div>',
        css=manifest["style.css"]["file"],
        js=manifest["src/index.tsx"]["file"],
    )
    return component(key=key, width="stretch", data=dict(data), on_action_change=on_action_change)


def render_lab(*, key: str, data: LabData, on_action_change: Callable[[], None]) -> None:
    _render("design_lab", key, data, on_action_change)


def render_console(*, key: str, data: dict, on_action_change: Callable[[], None]):
    return _render("console", key, data, on_action_change)
