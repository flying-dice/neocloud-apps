---
type: story
importance: "Must have"
---

# Find a note

As a person with many notes, I want to search, so that I can find a note by something I remember writing in it.

## Acceptance criteria

- Search is at hand wherever notes are listed, except among the deleted notes.
- A note matches when its text contains every search word, in any order, ignoring case, in whichever folder it is filed: the folder being looked at doesn't narrow the search, and the person is told the results come from all folders.
- Deleted notes are never found.
- Each result says which folder the note is in.
- When nothing matches, the person is told so, with what they searched for repeated in full.
- Changing folder or starting a note clears the search.
- A long search stays on one line while typed, showing its end; nothing scrolls or scales sideways.

## Related

- Design: [Notes](../designs/001-notes.md)
