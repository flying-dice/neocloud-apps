---
type: story
importance: "Must have"
---

# Write a note

As a person using NeoCloud, I want to start a note and just type, so that I never have to think about saving.

## Acceptance criteria

- Starting a note takes one step from anywhere a note can be started, and the new note is ready to type into at once, with the keyboard up.
- The new note goes into the folder being looked at, or the first folder (Notes) when looking at all notes.
- A note can't be started while looking at deleted notes.
- A note is plain text of at most 20,000 characters; typing beyond that is not accepted.
- From 19,000 characters the person can see how many of the 20,000 are used; at the limit they are told that text beyond it isn't kept.
- What is typed is saved about 0.6 seconds after typing stops, when the person leaves the note, and when the app loses focus. There is nothing to press to save.
- The person can see when the note was last edited. Saving identical text, pinning and moving don't change it.
- A note that is blank when the person leaves it is gone for good, and never waits among the deleted notes.
- Long unbroken text (a word, a link, a token), the first line included, wraps so the whole of it can be read; nothing in a note scrolls sideways.
- The person can put the keyboard away without leaving the note.

## Related

- Design: [Notes](../designs/001-notes.md)
- Decision: [A note is one plain text](../decisions/002-a-note-is-one-plain-text.md)
- Decision: [No new note among the deleted](../decisions/007-no-new-note-among-the-deleted.md)
