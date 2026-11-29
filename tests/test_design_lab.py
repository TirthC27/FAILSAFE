import pytest

from dashboard.design_lab import apply_event

INITIAL = {"revision": 0, "sample": 0, "allocation": 25, "saved": False}


@pytest.mark.parametrize(
    "payload",
    [
        None,
        [],
        {"action": "save", "revision": False, "allocation": 20},
        {"action": "save", "revision": 0, "allocation": True},
        {"action": "save", "revision": 0, "allocation": "20"},
        {"action": "save", "revision": 0, "allocation": -1},
        {"action": "save", "revision": 0, "allocation": 101},
        {"action": "save", "revision": 0, "allocation": 20, "unexpected": 1},
        {"action": "save", "revision": 1, "allocation": 20},
        {"action": "sample", "revision": 0, "allocation": 20},
        {"action": "approve", "revision": 0},
    ],
)
def test_invalid_actions_leave_session_unchanged(payload):
    assert apply_event(payload, INITIAL) is INITIAL


@pytest.mark.parametrize("allocation", [0, 43, 100])
def test_save_validates_bounds_and_rejects_replay(allocation):
    event = {"action": "save", "revision": 0, "allocation": allocation}
    state = apply_event(event, INITIAL)
    assert state == {"revision": 1, "sample": 0, "allocation": allocation, "saved": True}
    assert apply_event(event, state) is state


def test_samples_cycle_and_reject_replay():
    state = INITIAL
    for next_sample in [1, 2, 0]:
        event = {"action": "sample", "revision": state["revision"]}
        state = apply_event(event, state)
        assert state["sample"] == next_sample
        assert state["allocation"] == INITIAL["allocation"]
        assert apply_event(event, state) is state
    assert state["revision"] == 3
