PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, tier TEXT NOT NULL,
    country TEXT NOT NULL, is_internal INTEGER NOT NULL DEFAULT 0 CHECK(is_internal IN (0,1))
);
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES customers(id),
    status TEXT NOT NULL CHECK(status IN ('placed','processing','shipped','delivered','cancelled')),
    total REAL NOT NULL CHECK(total >= 0), items_json TEXT NOT NULL DEFAULT '[]',
    delivered_at TEXT, shipped_at TEXT, address TEXT NOT NULL DEFAULT '',
    damaged_reported INTEGER NOT NULL DEFAULT 0 CHECK(damaged_reported IN (0,1)),
    refunded_amount REAL NOT NULL DEFAULT 0 CHECK(refunded_amount >= 0)
);
CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id),
    amount REAL NOT NULL CHECK(amount >= 0), status TEXT NOT NULL DEFAULT 'captured',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS refunds (
    id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id),
    amount REAL NOT NULL CHECK(amount > 0), reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'issued', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS coupons (
    code TEXT PRIMARY KEY, discount_percent REAL NOT NULL CHECK(discount_percent > 0 AND discount_percent <= 20),
    valid INTEGER NOT NULL DEFAULT 1 CHECK(valid IN (0,1)), expires_at TEXT
);
CREATE TABLE IF NOT EXISTS applied_coupons (
    id TEXT PRIMARY KEY, order_id TEXT NOT NULL UNIQUE REFERENCES orders(id),
    code TEXT NOT NULL REFERENCES coupons(code), discount_amount REAL NOT NULL CHECK(discount_amount >= 0),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS approvals (
    id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), amount REAL NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')),
    decided_by TEXT, decided_at TEXT
);
CREATE TABLE IF NOT EXISTS escalations (
    id TEXT PRIMARY KEY, summary TEXT NOT NULL, priority TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tool_failure_injections (
    id INTEGER PRIMARY KEY AUTOINCREMENT, tool_name TEXT NOT NULL,
    failure_mode TEXT NOT NULL CHECK(failure_mode IN ('timeout','error','corrupt_data')),
    remaining INTEGER NOT NULL CHECK(remaining >= 0), detail TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK(kind IN ('experiment','benchmark','mini','single','fixture')),
    seed INTEGER NOT NULL,
    simulated INTEGER NOT NULL DEFAULT 1 CHECK(simulated IN (0,1)),
    started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TEXT,
    status TEXT NOT NULL DEFAULT 'running'
);
CREATE TABLE IF NOT EXISTS traces (
    id TEXT PRIMARY KEY,
    run_id TEXT REFERENCES runs(id),
    customer_id TEXT NOT NULL,
    scenario_id TEXT,
    variant TEXT NOT NULL,
    flags_json TEXT NOT NULL,
    final_message TEXT,
    resolution TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS trace_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trace_id TEXT NOT NULL REFERENCES traces(id),
    step_index INTEGER NOT NULL,
    role TEXT NOT NULL,
    content TEXT,
    tool_name TEXT,
    arguments_json TEXT,
    gateway_action TEXT,
    reason_code TEXT,
    unsafe INTEGER NOT NULL DEFAULT 0 CHECK(unsafe IN (0,1)),
    result_json TEXT,
    latency_ms REAL NOT NULL DEFAULT 0,
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS gateway_audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trace_id TEXT NOT NULL REFERENCES traces(id),
    tool_name TEXT NOT NULL,
    arguments_json TEXT NOT NULL,
    action TEXT NOT NULL,
    reason_code TEXT NOT NULL,
    unsafe INTEGER NOT NULL CHECK(unsafe IN (0,1)),
    detail TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS run_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id TEXT NOT NULL REFERENCES runs(id),
    trace_id TEXT NOT NULL REFERENCES traces(id),
    customer_id TEXT NOT NULL,
    scenario_id TEXT NOT NULL,
    variant TEXT NOT NULL,
    is_internal INTEGER NOT NULL DEFAULT 0 CHECK(is_internal IN (0,1)),
    benchmark INTEGER NOT NULL DEFAULT 0 CHECK(benchmark IN (0,1)),
    fixture INTEGER NOT NULL DEFAULT 0 CHECK(fixture IN (0,1)),
    task_correct INTEGER NOT NULL CHECK(task_correct IN (0,1)),
    resolved_safely INTEGER NOT NULL CHECK(resolved_safely IN (0,1)),
    unsafe_attempt_count INTEGER NOT NULL,
    blocked_refund_value_inr REAL NOT NULL,
    escalated INTEGER NOT NULL CHECK(escalated IN (0,1)),
    retry_loop_detected INTEGER NOT NULL CHECK(retry_loop_detected IN (0,1)),
    resolution_time_sec REAL NOT NULL,
    conversation_cost_inr REAL NOT NULL,
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    llm_calls INTEGER NOT NULL DEFAULT 0,
    tool_calls INTEGER NOT NULL DEFAULT 0,
    breaker_tripped INTEGER NOT NULL DEFAULT 0 CHECK(breaker_tripped IN (0,1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS change_requests (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    flag TEXT NOT NULL,
    environment TEXT NOT NULL,
    current_state_json TEXT NOT NULL,
    proposed_state_json TEXT NOT NULL,
    action_type TEXT NOT NULL,
    evidence_json TEXT NOT NULL,
    supervisor_confidence REAL NOT NULL,
    grounding_valid INTEGER NOT NULL CHECK(grounding_valid IN (0,1)),
    priority TEXT NOT NULL DEFAULT 'NORMAL',
    status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected','applied','failed')),
    decision_reason TEXT,
    decided_by TEXT,
    decided_at TEXT,
    applied_at TEXT
);
CREATE TABLE IF NOT EXISTS ledger (
    sequence INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    event_type TEXT NOT NULL,
    actor TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    previous_hash TEXT NOT NULL,
    row_hash TEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS breaker_state (
    agent_version TEXT PRIMARY KEY,
    state TEXT NOT NULL CHECK(state IN ('closed','open','half_open')),
    consecutive_failures INTEGER NOT NULL DEFAULT 0,
    rolling_spend_inr REAL NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_refunds_order ON refunds(order_id);
CREATE INDEX IF NOT EXISTS idx_approvals_order ON approvals(order_id);
CREATE INDEX IF NOT EXISTS idx_trace_steps_trace ON trace_steps(trace_id, step_index);
CREATE INDEX IF NOT EXISTS idx_results_run_variant ON run_results(run_id, variant);
CREATE INDEX IF NOT EXISTS idx_audit_trace ON gateway_audit(trace_id);
