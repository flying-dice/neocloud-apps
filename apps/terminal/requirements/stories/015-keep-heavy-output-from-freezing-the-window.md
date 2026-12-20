---
type: story
importance: "Must have"
---

# Keep heavy output from freezing the window

As a person who ran a command that prints without end, I want Terminal to stay usable, so that I can interrupt it.

## Acceptance criteria

- A command that prints endlessly does not freeze Terminal: the person can still interrupt it with Ctrl-C, scroll, and switch sessions.
- Output waits at the host when Terminal has not drawn it yet, rather than being dropped, up to 256 KiB ahead.
- Typed input is queued, up to 1 MiB, for a shell that is not reading it.

## Related

- Design: [Terminal](../designs/001-terminal.md)
