---
type: decision
decided_on: 2026-12-20
---

# Deleting asks nothing, and nothing pops up after

Deleting a note asks no question and shows no "Note deleted · Undo" message. The note goes to Recently Deleted for 30 days; Command-Z on a hardware keyboard brings back the last one.

## Rationale

The Framework7 build showed a passing message with Undo. The house has no toasts (style guide rule 18): iOS 18 shows a result where it happens. Here the row leaves the list and the Recently Deleted count goes up, both in view on iPad. A deleted note is recoverable for 30 days, so a confirmation would only slow every delete down; Files on the iOS 18.6 simulator deletes the same way (Delete moves to Recently Deleted without asking) and asks only before deleting for good.

## Related

- Story: [Delete and recover a note](../stories/007-delete-and-recover.md)
- Story: [Delete a note forever](../stories/008-delete-forever.md)
- Design: [Notes](../designs/001-notes.md)
