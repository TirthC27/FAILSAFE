"""FAILSAFE local evidence console."""

from __future__ import annotations

import streamlit as st

from dashboard import views

st.set_page_config(page_title="FAILSAFE", page_icon="◈", layout="wide")
st.markdown(
    """
<style>
[data-testid="stMain"] .block-container {max-width: 1220px; padding-top: 2.4rem;}
[data-testid="stSidebar"] {border-right: 1px solid rgba(155, 168, 194, .22);}
[data-testid="stMetric"] {border: 1px solid rgba(155, 168, 194, .28);
border-radius: 12px; padding: 1rem 1.25rem;}
.failsafe-kicker {font-size: .84rem; letter-spacing: .12em; color: #638ff5;
text-transform: uppercase; font-weight: 700;}
.failsafe-tag {display:inline-block; padding:.25rem .6rem; margin-bottom:.5rem;
border:1px solid #7996d0; border-radius:.4rem; color:#638ff5;}
</style>
""",
    unsafe_allow_html=True,
)
with st.sidebar:
    st.markdown("## ◈ FAILSAFE")
    st.caption("When AI fails, your business doesn't have to.")
    st.markdown('<span class="failsafe-tag">SIMULATED TRAFFIC</span>', unsafe_allow_html=True)
    st.caption("Commercial costs are notional.")

page = st.navigation(
    {
        "Demonstration": [
            st.Page(views.overview, title="Overview", default=True),
            st.Page(views.playground, title="Playground"),
            st.Page(views.traces, title="Traces"),
            st.Page(views.supervisor, title="Supervisor"),
            st.Page(views.approvals, title="Approvals"),
            st.Page(views.ledger, title="Ledger"),
        ],
        "Evidence and operations": [
            st.Page(views.experiment, title="Experiment"),
            st.Page(views.flags, title="Flags"),
            st.Page(views.run_control, title="Run Control"),
            st.Page(views.benchmark, title="Benchmark"),
            st.Page(views.impact, title="Impact"),
            st.Page(views.runaway, title="Runaway protection"),
        ],
    }
)
page.run()
