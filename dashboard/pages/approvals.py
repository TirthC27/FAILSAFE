"""Local operator review page for grounded change requests."""

import hmac
import os
from pathlib import Path
from urllib.parse import urlencode
from uuid import uuid4

import streamlit as st

from agentcircuit.config import project_value
from agentcircuit.gateway.breaker import DatabaseBreaker
from agentcircuit.governance.change_requests import ChangeRequestService, ChangeStatus
from agentcircuit.governance.executor import Executor
from agentcircuit.store import Store


def emergency(store: Store, service: ChangeRequestService) -> None:
    with st.expander("Development emergency kill switch"):
        st.warning("This enables the Development kill switch and blocks commerce mutations.")
        with st.form("emergency-kill-switch"):
            actor = st.text_input("Operator name")
            reason = st.text_area("Emergency reason")
            confirm = st.text_input("Type ENABLE DEVELOPMENT KILL SWITCH")
            submitted = st.form_submit_button("Confirm and execute emergency stop")
        if not submitted:
            return
        if confirm != "ENABLE DEVELOPMENT KILL SWITCH" or not actor.strip() or not reason.strip():
            st.error("Exact confirmation, operator name, and reason are required.")
            return
        try:
            from scripts.governance_fixture import adapter

            admin = adapter()
            current = admin.read_flag("agent_kill_switch")
            if current["enabled"] is True:
                st.info("The Development kill switch is already enabled.")
                return
            req = service.create(
                flag="agent_kill_switch",
                environment="Development",
                current_state={"enabled": False},
                proposed_state={"enabled": True},
                action_type="ENABLE_KILL_SWITCH",
                evidence={"origin": "HUMAN_EMERGENCY", "reason": reason},
                supervisor_confidence=1.0,
                grounding_valid=True,
                priority="URGENT",
                actor=actor,
                request_id=f"cr_emergency_{uuid4().hex[:12]}",
            )
            service.approve(req.id, actor=actor, reason=reason)
            service.ledger.append(
                "emergency_confirmed",
                actor=actor,
                subject_id=req.id,
                payload={"target": req.flag, "environment": req.environment},
            )
            observed = Executor(service, admin).apply(req.id, actor=actor)
            st.success(f"Verified: {req.id}, kill switch enabled={observed['enabled']}")
        except Exception as exc:
            st.error(f"Emergency execution did not verify ({type(exc).__name__}).")


def approved_actions(
    store: Store,
    service: ChangeRequestService,
    secret: str,
    flag: str | None = None,
    *,
    local_only=False,
) -> None:
    for req in service.list(ChangeStatus.APPROVED):
        if flag is not None and req.flag != flag:
            continue
        if local_only and (req.environment != "local" or req.action_type != "RESET_BREAKER"):
            continue
        with st.expander(f"Approved: {req.id} · {req.flag}"):
            st.json({"from": req.current_state, "to": req.proposed_state})
            if not st.button("Execute exact approved change", key=f"execute-{req.id}"):
                continue
            try:
                if req.action_type == "RESET_BREAKER" and req.environment == "local":
                    if not req.flag.startswith("breaker:"):
                        raise ValueError("Unexpected breaker target")
                    DatabaseBreaker(
                        store, req.flag.removeprefix("breaker:")
                    ).request_approved_probe(
                        req.id,
                        approval_secret=secret,
                    )
                else:
                    from scripts.governance_fixture import adapter

                    Executor(service, adapter()).apply(req.id)
            except Exception as exc:
                st.error(f"Execution did not verify ({type(exc).__name__}).")
            else:
                st.rerun()


def render(*, database: Path | None = None, business=None, local_only=False) -> None:
    st.title("FAILSAFE approvals")
    expected = project_value("APPROVAL_ACTOR_TOKEN")
    if not expected or len(expected) < 24:
        st.error("Set a local operator token of at least 24 characters before opening this page.")
        return
    token = st.text_input("Operator token", type="password")
    if not hmac.compare_digest(token.encode(), expected.encode()):
        return
    configured = os.environ.get("FAILSAFE_GOVERNANCE_DB", ".cache/sprint3-governance-fixture.db")
    store = Store(database or Path(configured))
    service = ChangeRequestService(store, approval_secret=expected)
    try:
        if local_only:
            st.caption("Review and apply stored circuit-breaker reset requests for this business.")
        elif business is None:
            emergency(store, service)
        else:
            rollout_form(service, business)
        approved_actions(
            store,
            service,
            expected,
            business.flag if business is not None else None,
            local_only=local_only,
        )
        trace_id = st.query_params.get("trace")
        if trace_id:
            steps = store.all(
                "SELECT step_index,role,tool_name,reason_code,unsafe FROM trace_steps "
                "WHERE trace_id=? ORDER BY step_index",
                (trace_id,),
            )
            st.subheader("Trace evidence")
            st.dataframe(steps)
        requests = [
            req
            for req in service.list(ChangeStatus.PENDING)
            if business is None or req.flag == business.flag
            if not local_only or req.environment == "local" and req.action_type == "RESET_BREAKER"
        ]
        if not requests:
            st.info("No pending requests.")
            return
        for req in requests:
            with st.expander(f"{req.priority} · {req.flag} · {req.id}"):
                st.caption(f"{req.environment} · grounding passed: {req.grounding_valid}")
                st.caption(f"Evidence origin: {req.evidence.get('origin', 'breaker telemetry')}")
                left, right = st.columns(2)
                with left:
                    st.markdown("Current state")
                    st.json(req.current_state)
                with right:
                    st.markdown("Proposed state")
                    st.json(req.proposed_state)
                for evidence in req.evidence.get("trace_ids", []):
                    query = urlencode({"trace": evidence, "source": "live"})
                    st.link_button(f"Open trace {evidence}", f"/traces?{query}")
                with st.form(f"decision-{req.id}"):
                    actor = st.text_input("Approver name")
                    reason = st.text_area("Decision reason")
                    approve = st.form_submit_button("Approve")
                    reject = st.form_submit_button("Reject")
                if approve or reject:
                    try:
                        op = service.approve if approve else service.reject
                        op(req.id, actor=actor, reason=reason)
                    except ValueError as exc:
                        st.error(str(exc))
                    else:
                        st.rerun()
    finally:
        store.close()


def rollout_form(service, business):
    from agentcircuit.sim.canary import DEFAULT_WEIGHT, WEIGHTS, create_rollout_proposal
    from scripts.canary_rollout import provision_flag
    from scripts.governance_fixture import adapter

    with st.expander("Provision the isolated Development flag"):
        confirm = st.checkbox("I authorize creating this control-only flag at 0% V2.")
        if st.button("Provision control-only flag", disabled=not confirm):
            try:
                state = provision_flag(adapter(), business)
            except Exception as exc:
                st.error(f"Flag provisioning failed ({type(exc).__name__}).")
            else:
                st.success(f"Flag read back with {state['v2_allocation']}% V2.")
    preferred = st.session_state.get(f"desired_rollout_{business.value}", DEFAULT_WEIGHT)
    analysis_id = st.session_state.get(f"rollout_evidence_{business.value}")
    if analysis_id:
        st.caption(f"Selected Supervisor evidence · {analysis_id}")
    with st.form("canary_rollout_proposal"):
        weight = st.selectbox(
            "Proposed allocation",
            WEIGHTS,
            index=WEIGHTS.index(preferred),
            format_func=lambda n: f"V1 {100 - n}% / V2 {n}%",
        )
        proposer = st.text_input("Proposer name")
        propose = st.form_submit_button("Request rollout change")
    if propose:
        if not proposer.strip():
            st.error("Enter a proposer name.")
            return
        try:
            req = create_rollout_proposal(
                service, adapter(), business, weight, proposer, analysis_id=analysis_id
            )
        except Exception as exc:
            st.error(f"Could not create proposal ({type(exc).__name__}).")
        else:
            st.session_state.pop(f"rollout_evidence_{business.value}", None)
            st.success(f"Pending human approval · {req.id}")


if __name__ == "__main__":
    render()
