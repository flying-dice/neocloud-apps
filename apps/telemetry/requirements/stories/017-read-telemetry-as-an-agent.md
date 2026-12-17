---
type: story
importance: "Could have"
---

# Read telemetry as an agent

As an agent, I want to list failed traces and read one with its logs, so that I can explain why a call failed without asking a person to copy it.

## Acceptance criteria

- An agent can list traces, filtered to failed ones or to an app, newest first, with a limit.
- An agent can read one trace with its steps and logs.
- An agent can list logs by level, layer, app, text or trace.
- Every operation is read-only and bounded.
