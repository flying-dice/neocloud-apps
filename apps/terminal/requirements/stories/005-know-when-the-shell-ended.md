---
type: story
importance: "Must have"
---

# Know when the shell has ended

As a person whose shell exited or was ended, I want to see that it has ended and why, and to start another, so that I am never typing into a dead terminal.

## Acceptance criteria

- When the shell exits with code 0, the person reads "The shell exited." With another code they read "The shell exited with code N." When a signal ended it, "The shell was ended (SIGNAL)."
- The output stays as it was, so the person can still read and copy it. Typing into an ended session does nothing.
- Starting a fresh shell in that session's place takes one step and asks nothing first.
- From the list of their sessions (story 013), the person can tell which have ended without opening them.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Decision: [Status shows where the typing happens](../decisions/004-status-shows-where-the-typing-happens.md)
