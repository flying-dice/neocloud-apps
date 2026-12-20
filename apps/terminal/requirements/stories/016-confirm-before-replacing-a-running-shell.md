---
type: story
importance: "Should have"
---

# Confirm before ending a running shell

As a person who chose to end a session by mistake, I want to be asked before a running shell is ended, so that I do not lose a long-running command.

## Acceptance criteria

- Ending a session whose shell is running asks first, saying that the shell and whatever it is running will stop.
- The safe answer, keeping the shell, is the default: a stray Return keeps it.
- Ending a session whose shell has already ended asks nothing.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Story: [End a session I no longer need](019-end-a-session.md)
- Decision: [Ending a running shell asks first](../decisions/007-ending-a-running-shell-asks-first.md)
