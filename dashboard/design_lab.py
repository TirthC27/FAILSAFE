"""Streamlit session state and event validation for the Design Lab."""

from __future__ import annotations

import streamlit as st

COMPONENT_KEY = "failsafe_design_lab"
SESSION_KEY = "_failsafe_lab_state"
SAMPLES = (128, 96, 143)


def apply_event(payload, state):
    """Accept a single supported action for the current session revision."""
    if not isinstance(payload, dict) or type(payload.get("revision")) is not int:
        return state
    if payload["revision"] != state["revision"]:
        return state

    if payload.get("action") == "sample" and payload.keys() == {"action", "revision"}:
        return {
            **state,
            "revision": state["revision"] + 1,
            "sample": (state["sample"] + 1) % len(SAMPLES),
        }
    if payload.get("action") == "save" and payload.keys() == {"action", "revision", "allocation"}:
        allocation = payload["allocation"]
        if type(allocation) is int and 0 <= allocation <= 100:
            return {
                **state,
                "revision": state["revision"] + 1,
                "allocation": allocation,
                "saved": True,
            }
    return state


def _receive_action():
    payload = st.session_state[COMPONENT_KEY].get("action")
    st.session_state[SESSION_KEY] = apply_event(payload, st.session_state[SESSION_KEY])


def design_lab():
    try:
        from failsafe_ui import render_lab
    except ModuleNotFoundError as exc:
        if exc.name != "failsafe_ui":
            raise
        st.title("Design Lab")
        st.error("The React component package is missing. See docs/UI_PROGRESS.md for setup.")
        return

    state = st.session_state.setdefault(
        SESSION_KEY, {"revision": 0, "sample": 0, "allocation": 25, "saved": False}
    )
    render_count = st.session_state.get("_failsafe_lab_render_count", 0) + 1
    st.session_state["_failsafe_lab_render_count"] = render_count
    render_lab(
        key=COMPONENT_KEY,
        data={
            "revision": state["revision"],
            "allocation": state["allocation"],
            "latency": SAMPLES[state["sample"]],
            "saved": state["saved"],
            "renderCount": render_count,
        },
        on_action_change=_receive_action,
    )
