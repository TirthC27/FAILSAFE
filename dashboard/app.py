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


def remember_business():
    business = st.session_state.get("_business_selector")
    if business in set(views.Business):
        st.session_state["selected_business"] = views.Business(business)
        st.query_params["business"] = views.Business(business).value
    else:
        st.session_state["_business_selector"] = views.selected_business()


linked_business = st.query_params.get("business")
if linked_business in set(views.Business) and linked_business != views.selected_business():
    st.session_state["selected_business"] = views.Business(linked_business)
    st.session_state["_business_selector"] = views.Business(linked_business)
st.session_state.setdefault("_business_selector", views.selected_business())


with st.sidebar:
    st.markdown("## ◈ FAILSAFE")
    st.caption("When AI fails, your business doesn't have to.")
    st.markdown('<span class="failsafe-tag">SIMULATED TRAFFIC</span>', unsafe_allow_html=True)
    st.caption("Commercial costs are notional.")
    st.selectbox(
        "Business environment",
        list(views.Business),
        index=None,
        format_func=lambda business: business.label,
        key="_business_selector",
        on_change=remember_business,
    )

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
if "business" not in st.query_params and views.selected_business() == views.Business.FINANCIAL:
    st.query_params["business"] = views.Business.FINANCIAL.value
page.run()
