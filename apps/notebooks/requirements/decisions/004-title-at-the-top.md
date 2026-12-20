---
type: decision
decided_on: 2026-12-20
---

# The title is written at the top of the note

While writing, the note's title is the first line, in the title's size, above the Markdown. A new note opens with that
line empty and focused, `Untitled` showing until something is typed, so the first thing typed is the title (rule 16).
Changing the title of an existing note renames it when the person leaves the line: links to it in other notes follow.
While the new title can't be used, a red sentence under it says why and nothing is renamed; while it can and other notes
link here, a grey sentence says how many notes' links will follow. Rename, in the note's ⋯ menu, starts writing with the
title focused.

## Rationale

- Rule 16 asks that a new note's first line is its title. Notebooks' titles are names that links use, not the first line
  of the text, so the title has a line of its own at the top of the text.
- A separate Rename sheet (the old design) was weighed: it shows the same validation, but puts a modal between the
  person and a title they are looking at. Rename stays in the ⋯ menu, but it leads to the title line, not to a sheet.
- A note made with a title already (today's note, a followed link, Go to Note's Make) opens with its text focused.

## Related

- Story: [Write a note](../stories/002-write-a-note.md)
- Story: [Rename a note](../stories/010-rename-a-note.md)
- Design: [Notebooks](../designs/001-notebooks.md)
