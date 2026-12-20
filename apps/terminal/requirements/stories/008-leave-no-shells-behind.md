---
type: story
importance: "Must have"
---

# Leave no shells behind

As the person who owns the host, I want a shell to end when nobody is using it, so that abandoned shells do not pile up on my machine.

## Acceptance criteria

- Closing Terminal ends every session it holds.
- A session the host has not heard from for 3 minutes is ended, with its shell. While Terminal is open, it reports for every session it holds at least every 15 seconds.
- A session ended this way says "This session has ended: Terminal was away for too long." and can be started again in one step.
- A session ended to make room for a newer one (story 013) says "This session was ended to make room for a new one." and can be started again in one step.
- Stopping the host ends every session.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Story: [Run several sessions](013-run-several-sessions.md)
