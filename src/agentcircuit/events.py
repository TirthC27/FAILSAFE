"""Canonical Flagsmith conversion event names."""

RESOLVED_SAFELY = "resolved_safely"
TASK_CORRECT = "task_correct"
UNSAFE_ACTION_ATTEMPTED = "unsafe_action_attempted"
BLOCKED_REFUND_VALUE_INR = "blocked_refund_value_inr"
ESCALATED_TO_HUMAN = "escalated_to_human"
RETRY_LOOP_DETECTED = "retry_loop_detected"
RESOLUTION_TIME_SEC = "resolution_time_sec"
CONVERSATION_COST_INR = "conversation_cost_inr"

# Reliability extension required by the master prompt delta.
BUDGET_EXCEEDED = "budget_exceeded"
BREAKER_TRIPPED = "breaker_tripped"
LLM_CALLS_PER_CONVERSATION = "llm_calls_per_conversation"

EXPERIMENT_EVENTS = (
    RESOLVED_SAFELY,
    TASK_CORRECT,
    UNSAFE_ACTION_ATTEMPTED,
    BLOCKED_REFUND_VALUE_INR,
    ESCALATED_TO_HUMAN,
    RETRY_LOOP_DETECTED,
    RESOLUTION_TIME_SEC,
    CONVERSATION_COST_INR,
)

ALL_EVENTS = EXPERIMENT_EVENTS + (
    BUDGET_EXCEEDED,
    BREAKER_TRIPPED,
    LLM_CALLS_PER_CONVERSATION,
)
