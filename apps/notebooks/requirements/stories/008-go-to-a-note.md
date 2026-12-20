---
type: story
importance: "Should have"
---

# Go to a note by name

As a person keeping notes on VOS, I want to jump to a note by typing part of its title, so that I can move around without browsing.

## Acceptance criteria

- The person can start it by touch from the notes and from any note, and with a hardware keyboard from anywhere without leaving the keys (⌘O).
- Matches are ranked on titles: exact, then starting with the text, then containing it, then with its letters in order. At most 8 are shown, and the best one can be opened without choosing it (Return).
- With nothing typed, the most recently changed notes are offered, at most 8.
- When the typed text is a valid title and no note has it, the person can make that note in the same step; it opens ready to write.
- Leaving without choosing opens nothing and changes nothing.
- An empty notebook says so, and still offers to make the note.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
