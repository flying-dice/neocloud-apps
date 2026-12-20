---
type: story
importance: "Should have"
---

# Choose how often to refresh

As a person watching a misbehaving program, I want to choose how often the readings update, so that I can follow it
closely or let the machine rest.

## Acceptance criteria

- The choices are every second, every 2 seconds, every 5 seconds and never; every 2 seconds is the default.
- The person can tell how often the readings update, or that they don't.
- With never, nothing is read on a timer, and the person can still ask for a reading at once. The machine is also read
  once when the window comes back, once when the node reconnects, and once after ending a program.
- A window that is put away is not read; it is read again when it comes back.
- A reading never starts before the previous one has finished, so slow readings don't pile up.

## Related

- Design: [Processes](../designs/001-processes.md)
- Decision: [How readings refresh](../decisions/006-how-readings-refresh.md)
- Decision: [The order and the refresh rate are submenus of ⋯](../decisions/009-view-choices-are-submenus.md)
