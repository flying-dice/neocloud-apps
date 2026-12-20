---
type: story
importance: "Must have"
---

# Open a shell

As a person using VOS, I want to open Terminal and have a working shell straight away, so that I can start typing commands without choosing anything first.

## Acceptance criteria

- Opening Terminal starts a shell with no question or choice first, and the person can type into it as soon as it is ready.
- While the shell starts, the person can tell it is starting, and nothing they type is lost (story 007).
- On a healthy connection the shell is ready within 2 seconds of opening Terminal.
- The shell is the host user's own login shell, started in their home folder, with the terminal type `xterm-256color`.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Decision: [Sessions are listed in one window, as Messages lists conversations](../decisions/001-sessions-listed-in-one-window.md)
