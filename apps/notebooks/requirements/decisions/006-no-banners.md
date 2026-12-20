---
type: decision
decided_on: 2026-12-20
---

# Results show where they happen

Whether a note is kept shows where its date shows while reading: `Saving…`, `Saved`, or in red `Not Saved` with why.
What the person must decide is an alert: deleting a note or a notebook, a note an agent changed while they had unsaved
text (Keep Mine, Use Theirs), and a note deleted elsewhere (Save as New Note, Discard). Notes that didn't load say so in
place of the notes, with Try Again. There are no banners or toasts (rule 18).

While a save is failing or a question waits, the person stays with the note: the back button goes, other notes and
places can't be chosen, and Done and New Note are off. Typing again tries the save again.

## Rationale

The old design used a banner for save failures and outside changes. Rule 18 and iOS 18 have none; the note's own status
line is where the person is already looking, and the outside changes are decisions, which iOS asks as alerts.

## Related

- Story: [Recover from a failure or an outside change](../stories/016-recover-from-a-failure.md)
- Story: [Write a note](../stories/002-write-a-note.md)
- Design: [Notebooks](../designs/001-notebooks.md)
