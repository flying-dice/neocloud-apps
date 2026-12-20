---
type: story
importance: "Must have"
---

# Recover from a failure

As a person using NeoCloud, I want to be told when something didn't work and keep what I typed, so that a bad moment never loses a note.

## Acceptance criteria

- When saving fails, the person is told so beside the note, that their text is still there, and can try saving again from there.
- While a save has failed, leaving the note (choosing another note or place, going back, starting a note, deleting) asks first; the person can try saving again or stay, and the text is never lost.
- The next successful save clears the failure.
- While typed text is unsaved, a refresh of the notes (for example after an agent changed one) never replaces it.
- When the notes can't be loaded, the person is told once, in one place, and can try again.

## Related

- Design: [Notes](../designs/001-notes.md)
- Decision: [A failed save is told in the note](../decisions/005-a-failed-save-is-told-in-the-note.md)
