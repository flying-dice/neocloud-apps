---
type: story
importance: "Must have"
---

# See why something failed

As a person whose action failed, I want to read what Docker said, so that I know what to change.

## Acceptance criteria

- A failure opens with one sentence naming what was being done (“Couldn't start “redis-dev””), then Docker's words,
  unchanged.
- The person can copy Docker's words.
- A failure stays until the person has read it and dismissed it; it never passes by on its own, and a later success
  doesn't clear it.
- Where the failure happened stays as it was before the action (the container stays stopped, the form keeps its values).

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [Failures are alerts with Docker's words](../decisions/003-failures-are-alerts.md)
