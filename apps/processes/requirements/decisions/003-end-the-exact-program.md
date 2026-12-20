---
type: decision
---

# End only the exact program chosen

A program is known by the node's identity for it (the machine's boot, its PID and its start time), not by its PID alone.
An ending names that identity and the node checks it against the program that has the PID now before anything is
signalled. Each window holds one choice; the node holds at most 64 and lets go of the oldest. Every ending is confirmed
first, from Processes itself, and the confirmation names the program and its PID.

## Rationale

PIDs are reused, and a busy machine can give a quit program's PID to another between the person looking and the person
confirming. Ending the wrong program is the one mistake the app must never make.

## Related

- Story: [End only the program I chose](../stories/009-end-only-the-program-you-chose.md)
- Story: [Ask a program to quit](../stories/007-ask-a-program-to-quit.md)
- Story: [Force a program to stop](../stories/008-force-a-program-to-stop.md)
- Story: [Work within what the node reports](../stories/017-inspect-a-scoped-neocloud-node.md)
