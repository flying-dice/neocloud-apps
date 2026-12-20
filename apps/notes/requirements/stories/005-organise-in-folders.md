---
type: story
importance: "Must have"
---

# Add and delete folders

As a person using NeoCloud, I want folders for my notes, so that related notes sit together.

## Acceptance criteria

- A first folder called Notes exists from the start and can't be deleted.
- The person can see every folder with how many notes it holds, beside All Notes and the deleted notes.
- Adding a folder asks only for its name, and can't be finished while the name is blank.
- A name already in use (ignoring case), "All Notes" or "Recently Deleted" is refused with a sentence naming the clash; the name typed is kept so it can be changed. A name can't be longer than 60 characters.
- A new folder shows at once, empty, and opens.
- Deleting a folder asks first, naming the folder in full and saying how many of its notes will wait among the deleted notes. Afterwards those notes are there (blank ones are gone) and the person sees all notes.
- A folder name too long for the space it has is cut with an ellipsis; when asked to confirm, it is named in full.

## Related

- Design: [Notes](../designs/001-notes.md)
- Decision: [A new folder is named in an alert](../decisions/004-a-new-folder-is-named-in-an-alert.md)
