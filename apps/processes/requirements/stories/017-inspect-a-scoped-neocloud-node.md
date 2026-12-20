---
type: story
importance: "Must have"
---

# Work within what the node reports

As a person with access to Processes on a NeoCloud node, I want to see what the node lets me see and end only what it
lets me end, with every ending confirmed, so that I can work safely within the operator's scope.

## Acceptance criteria

- Processes opens straight on the node's readings from its address. When the node can't provide readings, the person is
  told why and can try again.
- A reading the node doesn't supply for a program or for the machine is said to be unavailable, never shown as zero.
- A replacement program that reuses a PID is a different program and never inherits a pending ending.
- Endings can only be asked from Processes itself, each with an explicit confirmation that names the program and its
  PID; after an ending the readings refresh. The node stays the judge of permission, identity and delivery.

## Related

- Design: [Processes](../designs/001-processes.md)
- Decision: [End only the exact program chosen](../decisions/003-end-the-exact-program.md)
