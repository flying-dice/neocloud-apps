---
type: story
importance: "Could have"
---

# Confirm a multi-line paste

As a person pasting text from somewhere else, I want to be asked before several lines run at once, so that pasted text cannot run commands I have not read.

## Acceptance criteria

- Pasting more than one line asks first, saying how many lines ("Paste 3 lines?") and that the shell runs each line as soon as it arrives. A CRLF or CR counts as one line break, and a trailing break adds no line.
- Declining pastes nothing. Agreeing types every line.
- Pasting one line never asks.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Story: [Copy and paste](010-copy-and-paste.md)
