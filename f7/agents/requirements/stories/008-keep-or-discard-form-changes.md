---
type: story
importance: "Should have"
---

# Keep or discard unsaved form changes

As a person using VOS, I want a warning before I lose what I typed in a form, so that a stray tap does not cost me work.

## Acceptance criteria

- Cancel on a form with no changes closes it without asking.
- Cancel on a form with changes offers Discard Changes and Keep Editing: an action sheet at narrow widths, a popover under Cancel at wide widths.
- Keep Editing, Escape, or a click outside the popover returns to the form with every value intact.
- Discard Changes closes the form and leaves the agent as it was.
