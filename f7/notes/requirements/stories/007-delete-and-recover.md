---
type: story
importance: "Must have"
---

# Delete and recover a note

As a person using VOS, I want a deleted note to wait for a while before it is gone, so that a slip does not cost me writing.

## Acceptance criteria

- Delete (the trash button) needs no confirmation; the note moves to Recently Deleted and is no longer pinned, and a message "Note deleted" offers Undo (also Command-Z) for a few seconds; Undo returns the note as it was, pinned or not.
- Recently Deleted lists deleted notes and says they are removed after 30 days; a note deleted more than 30 days ago is gone.
- A deleted note opens read-only, with when it was deleted and when it was last edited, and Recover and Delete buttons.
- Recover returns the note to its folder, or to the first folder when its folder has been deleted, and confirms with "Recovered to X".
- Deleting a note with no text removes it for good instead.
