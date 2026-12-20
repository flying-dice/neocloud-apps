---
type: story
importance: "Should have"
---

# End a session I no longer need

As a person with sessions I have finished with, I want to end one, so that its shell stops and it no longer gets in the way of the ones I am using.

## Acceptance criteria

- The person can end any session they hold, running or not, from the session itself or from the list of sessions.
- An ended-for-good session leaves the list, its shell stops on the host, and no other session is touched.
- Ending a running shell asks first (story 016).
- After the session the person was reading goes, Terminal shows another of their sessions, or, when none is left, says there is none and offers a new one.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Story: [Run several sessions](013-run-several-sessions.md)
- Story: [Confirm before ending a running shell](016-confirm-before-replacing-a-running-shell.md)
