---
type: story
importance: "Must have"
---

# Keep going through a dropped connection

As a person on a flaky network, I want my session to survive a short connection loss, so that I do not lose my shell or my place.

## Acceptance criteria

- While the host does not answer, the person reads "The host isn't answering. What you type is sent when the connection is back." There is nothing for them to do.
- Everything typed meanwhile, and the latest size, is held and sent in order when the connection is back: characters, Backspace, Ctrl chords and the keys a touch keyboard lacks. A held Ctrl applies to the key typed after it.
- Keys typed while the shell is still starting are held in the same way.
- Output the shell produced meanwhile appears when the connection is back, up to the last 384 KiB of it.
- The shell is not restarted, and its output is not cleared.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Decision: [Status shows where the typing happens](../decisions/004-status-shows-where-the-typing-happens.md)
