---
type: story
importance: "Should have"
---

# Make text follow the system Text Size

As a person who needs larger or smaller text, I want the terminal text to follow my Text Size setting, so that I can read it without a separate setting.

## Acceptance criteria

- The output's size and line spacing follow the system Text Size setting, and change while Terminal is open when the setting does.
- After the text changes size, the shell is told the new columns and rows (story 004).
- Terminal has no text size setting of its own.

## Related

- Design: [Terminal](../designs/001-terminal.md)
- Story: [Follow the window size](004-follow-the-window-size.md)
