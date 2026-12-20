---
type: decision
decided_on: 2026-12-20
---

# Ending a running shell asks first

Ending a session whose shell runs asks "End this session?" in an alert, with Cancel as the default answer (Return keeps the shell) and End Session in red. Ending a session that has already ended asks nothing. Starting a new session never asks, because it no longer replaces one.

## Rationale

The earlier design asked before New Session, which replaced the window's one shell. With several sessions (decision 001), New Session adds one and only ending removes a shell, so the question moves to ending. An alert, not an action sheet, so that Cancel can be the default on a hardware keyboard (story 016).

## Related

- Story: [Confirm before ending a running shell](../stories/016-confirm-before-replacing-a-running-shell.md)
- Story: [End a session I no longer need](../stories/019-end-a-session.md)
- Design: [Terminal](../designs/001-terminal.md)
