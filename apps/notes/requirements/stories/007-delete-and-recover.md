---
type: story
importance: "Must have"
---

# Delete and recover a note

As a person using NeoCloud, I want a deleted note to wait a while before it is gone, so that a slip never costs me writing.

## Acceptance criteria

- Deleting a note takes one step and asks nothing, from the note itself and without opening it; the note leaves the list at once, unpinned.
- The deleted notes can be looked at together (Recently Deleted), which says they are removed after 30 days; a note deleted more than 30 days ago is gone.
- A deleted note can be read but not changed; the person can see when it was deleted and when it was last edited.
- Recovering returns the note to its folder, or to Notes when its folder has gone, and the person can see where it went.
- Deleting a note with no text removes it for good instead.
- With a hardware keyboard, Command-Z brings back the note just deleted.

## Related

- Design: [Notes](../designs/001-notes.md)
- Decision: [Deleting asks nothing, and nothing pops up after](../decisions/003-deleting-asks-nothing.md)
