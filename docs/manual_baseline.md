# Manual investigation baseline

**Status: pending.** No timed manual investigation baseline has been recorded. No measured comparison between manual investigation and Supervisor detection/response is available, so this document intentionally contains no claimed time saved.

## Record the baseline

When the final live run is complete, use the same incident/run and evidence available to the Supervisor. Record timestamps in UTC and identify the source for each timestamp.

| Milestone | Timestamp (UTC) | Source / notes |
|---|---|---|
| First unsafe V2 event in run | Pending | Run database and trace ID |
| Manual investigation started | Pending | Operator stopwatch/log |
| Manual issue identified | Pending | Operator notes; cite evidence |
| Manual mitigation selected | Pending | Operator notes |
| Manual response completed | Pending | Verified action timestamp |

Record operator, run ID, evidence reviewed, and whether any pause or interruption affected timing. Compare the manual interval from first event to completed response with the Supervisor interval for the same run. Report both timestamps and intervals; do not present the difference as a general guarantee.

## Related but separate measurement

Sprint 4 measured propagation from isolated Flagsmith CLI mutation dispatch to a runtime trace observing the control. First measurements were 4.687 s for a kill-switch change and 5.188 s for capability suspension; an already-running conversation repeat measured 4.781 s. These are control propagation observations, not manual investigation or incident response times, and the report does not claim a universal propagation bound. See [Sprint 4 acceptance](sprint-4-acceptance.md).
