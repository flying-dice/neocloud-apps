---
type: decision
decided_on: 2026-12-20
---

# Status shows where the typing happens

While a session is starting, has lost its connection, or has ended, a strip at the bottom of the session, on the bar's colour, says so in one sentence, with its one action (Restart, Try Again) when there is one. It sits where typing happens, as Messages puts "can't reply" where its message field was. A start that failed leaves no output, so it is an empty-state page instead: the reason, and Try Again.

## Rationale

Options weighed: a banner under the bar (pushes the output and reads as a passing message, against rule 18), a line printed into the output (macOS Terminal's "[Process completed]": the person can't act on it and it scrolls away), and an alert (stops the person reading the output they still want). The strip keeps the output readable and unchanged (story 003), says why in the host's words (stories 005, 006, 007, 008) and offers the one next step. It is a status, not an action bar: the house rule against a bottom toolbar for one or two actions (rule 4) is about actions on a screen that works; here the session has stopped and the action is the only one there is.

## Related

- Story: [Know when the shell has ended](../stories/005-know-when-the-shell-ended.md)
- Story: [Recover from a failed start](../stories/006-recover-from-a-failed-start.md)
- Story: [Keep going through a dropped connection](../stories/007-keep-going-through-a-dropped-connection.md)
- Design: [Terminal](../designs/001-terminal.md)
