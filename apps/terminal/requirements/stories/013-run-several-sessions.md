---
type: story
importance: "Should have"
---

# Run several sessions

As a person working in more than one place, I want several shells open at once and to move between them, so that I can run a build in one and read logs in another, even on a phone.

## Acceptance criteria

- The person can start another session at any time, up to 8 at once, without leaving the ones they have.
- They can see every session they hold, which are still running, and the last thing each printed, and switch to any in one step.
- Switching never restarts, clears or scrolls a session; each keeps its own output, size and place.
- A new session opens ready to type into.
- Output and exit news for one session never appear in another.
- When 8 sessions are open on the host, a new one replaces the session that has been silent longest, if it has been silent for 90 seconds or more (longer than the one-a-minute timer of a throttled background page). Otherwise the new one fails with "8 sessions are open already. End one first." (story 006).

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Decision: [Sessions are listed in one window, as Messages lists conversations](../decisions/001-sessions-listed-in-one-window.md)
- Story: [End a session I no longer need](019-end-a-session.md)
