---
type: story
importance: "Must have"
---

# Recover from a failed start

As a person whose shell could not be started, I want to be told why and to try again, so that I am not left with nothing.

## Acceptance criteria

- The person reads the host's own sentence for why, for example "8 sessions are open already. End one first.", or "The shell couldn't be started." when the host gives none.
- The sentence is one a person can act on, never a code.
- Trying again takes one step.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Decision: [Status shows where the typing happens](../decisions/004-status-shows-where-the-typing-happens.md)
