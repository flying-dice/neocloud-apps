---
type: story
importance: "Must have"
---

# Read the output

As a person reading what a command printed, I want output that is readable, in colour, and that I can scroll back through, so that I can find what a command said.

## Acceptance criteria

- Output is readable in the light and the dark appearance: ordinary text has a contrast of at least 4.5:1 against its ground, and each of the 16 standard colours at least 3:1.
- Output is set in a monospaced face, so columns line up, and bold text is distinguishable from ordinary text.
- The last 5,000 lines of a session are kept and can be scrolled back to. Older lines are dropped.
- While the person has scrolled back, new output does not move what they are reading, and they can return to the newest line in one step. Typing also returns to it.
- Nothing dims or recolours the output when the shell ends, the connection drops or the session loses focus.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Decision: [The output follows the appearance](../decisions/002-output-follows-the-appearance.md)
