---
type: story
importance: "Must have"
---

# List notes as an agent

As an agent working for the person, I want to list notes, optionally by folder or search words, so that I can find the right one.

## Acceptance criteria

- Notes come back newest edit first, each with id, title, preview, folder name, whether it is pinned, and when it was edited; deleted notes are not listed.
- A folder is given by name, ignoring case; an unknown folder fails with "There is no folder called “X”."
- Search words (all must appear, in any order) match the text of a note, ignoring case, and are at most 100 characters.
- The operation changes nothing.

## Related

- Design: [Notes API](../designs/002-notes-api.md)
