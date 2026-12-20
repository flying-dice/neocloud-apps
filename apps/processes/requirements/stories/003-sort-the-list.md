---
type: story
importance: "Must have"
---

# Sort the programs

As a person looking for the heaviest or a particular program, I want to order the programs by processor use, memory,
PID or name, so that the order answers the question I have.

## Acceptance criteria

- The orders are processor use (busiest first, the default), memory (largest first), PID (lowest first) and name (A to
  Z, ignoring case).
- The person can tell which order is in use.
- Programs that tie keep the lower PID first, so they do not swap places between readings.
- Changing the order never changes which program is open.

## Related

- Design: [Processes](../designs/001-processes.md)
- Decision: [The order and the refresh rate are submenus of ⋯](../decisions/009-view-choices-are-submenus.md)
