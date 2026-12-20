---
type: decision
decided_on: 2026-12-20
---

# Results show where they happen

Whether a note is kept shows where its date shows while reading: `Saving…`, `Saved`, or in red `Not Saved` with why.
What the person must decide is an alert: deleting a note or a notebook, a note an agent changed while they had unsaved
text (Keep Mine, Use Theirs), and a note deleted elsewhere (Save as New Note, Discard). Notes that didn't load say so in
place of the notes, with Try Again. There are no banners or toasts (rule 18).

While a save is failing or a question waits, the person stays with the note, and the hold shows itself where it
happens:

- **The status line says why**, in red: `Not Saved. VOS didn’t answer. Keep typing to try again; you can leave this
  note once it’s saved.`, or `Not Saved. This note changed somewhere else. Choose whose text to keep before you leave
  it.` while the alert waits.
- **What would leave the note is off, and looks it.** Done and New Note are off. In the note's ⋯, Rename, Go to Note…
  and Delete Note are off; Bookmark stays, as it neither leaves the note nor touches its text. On iPhone the back
  button stays in its place, off (grey), so the leading edge isn't empty. On iPad the notes column is off and dimmed:
  its rows grey as Settings greys a disabled row, its search fades, and its ⋯ and the sidebar button are off; the places
  column, when it shows, is off too. ⌘O (Go to Note) is off.
- **Typing again tries the save again**; once it is saved, everything comes back.

The full-screen button on iPad stays: it changes the window, not the note.

## Rationale

- The design review found the first version's hold invisible: on iPad the notes column stayed at full tint while
  choosing a note did nothing, the note's ⋯ still offered Go to Note… and Rename, and on iPhone the back button simply
  went. A control that does nothing must look off (iOS greys disabled controls; it doesn't hide them), and the reason
  belongs on the status line the person is already looking at (rule 18). Captured in `unsaved` with the note's ⋯ open.
- SwiftUI can't turn off the system back button or the split view's sidebar button, only hide them. Each is replaced,
  only while the person is held, by the same control, off, in the same place (measured on the iOS 18.6 simulators: the
  chevron and `All Notes` within 2 pt of the system back button; the sidebar symbol where the system one sits).

The old design used a banner for save failures and outside changes. Rule 18 and iOS 18 have none; the note's own status
line is where the person is already looking, and the outside changes are decisions, which iOS asks as alerts.

## Related

- Story: [Recover from a failure or an outside change](../stories/016-recover-from-a-failure.md)
- Story: [Write a note](../stories/002-write-a-note.md)
- Design: [Notebooks](../designs/001-notebooks.md)
