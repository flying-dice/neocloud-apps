---
type: decision
decided_on: 2026-12-20
---

# A failed save is told in the note

When a save fails, the note's date line turns into the failure ("Not saved: your text is still here.") with Try Again beside it, in red. Leaving the note then asks first, in an alert with Try Again and Stay.

## Rationale

The house has no toasts or banners (rule 18), and a message belongs beside what it is about (story 009). The note's date line is where the person already looks for the note's state, so the failure replaces it until the next save succeeds. Leaving can't silently lose text, so it asks; the alert's choices keep the text either way.

## Related

- Story: [Recover from a failure](../stories/009-recover-from-a-failure.md)
- Design: [Notes](../designs/001-notes.md)
