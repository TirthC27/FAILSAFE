# Flagsmith SDK verification notes

Verified against the official experimentation guide and installed Python SDK 6.7.0 on
2026-11-28.

- Experimentation requires `flagsmith>=6.3.0` and `Flagsmith(..., enable_events=True)`.
  Supplying event processor configuration does not itself enable events.
- `get_experiment_flag(feature_name, identifier, traits=None)` resolves the identity and
  records exposure only for an enabled, non-default experiment flag with a variant.
- Read the variation key from `flag.variant`; enrollment is
  `flag.experiment.in_experiment`. The SDK emits `control` for the base option.
  FAILSAFE maps it to application V1 and keeps the keyed `v2` variation as V2.
- `track_event(...)` records conversions. Metric event names are exact and case-sensitive,
  and exposure/conversion must use the same identifier.
- Event delivery is buffered. `flush_events()` synchronously flushes buffered events;
  `close(timeout_seconds=...)` flushes and stops the processor. The SDK does not guarantee
  automatic close at interpreter shutdown, so scripts use `close()` in `finally`/context
  shutdown paths.
- In 6.7.0, `max_buffer_items` also bounds queue capacity. A one-item buffer can
  evict the exposure if a conversion is queued before the background worker sends
  it. The smoke uses capacity two, explicitly flushes, and checks the accepted
  batch contains both events for the same identity.
- Unmatched conversion events are ignored by the experiment. First processing can take
  hours, which is a live-demo timing risk rather than an application error.

Primary sources:

- https://docs.flagsmith.com/experimentation/run-an-experiment
- https://github.com/Flagsmith/flagsmith-python-client/blob/main/flagsmith/flagsmith.py
- https://github.com/Flagsmith/flagsmith-python-client/blob/main/flagsmith/analytics.py
- https://github.com/Flagsmith/flagsmith-python-client/blob/main/CHANGELOG.md

