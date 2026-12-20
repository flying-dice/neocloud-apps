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

The title shows once, reading or writing. Many notes, agents' especially, open their Markdown with `# Title`. While
writing, a leading `# Title` that repeats the note's title is the title line: the Markdown under it starts after that
heading (and the blank lines around it), so the title isn't written twice. The heading stays in the stored Markdown,
where agents read it. Renaming rewrites it with the title (`# Old` becomes `# New`), so the two never part: while the new
title is being typed the heading is still the title line, and once it is used the heading carries the new title. A
heading the person writes that doesn't repeat the title is part of the text, and reads as a heading under the title.

## Rationale

- Rule 16 asks that a new note's first line is its title. Notebooks' titles are names that links use, not the first line
  of the text, so the title has a line of its own at the top of the text.
- A separate Rename sheet (the old design) was weighed: it shows the same validation, but puts a modal between the
  person and a title they are looking at. Rename stays in the ⋯ menu, but it leads to the title line, not to a sheet.
- A note made with a title already (today's note, a followed link, Go to Note's Make) opens with its text focused.
- How the title line and a leading `# Title` relate (the design review found the title written twice in `write`, and
  that a renamed note would show both). Options weighed: renaming rewrites a matching heading (alone, the writer still
  shows the title twice, and the two differ while the new title is typed); the writer folds a matching heading into
  the title line (alone, a rename would leave `# Old` in the text, shown under the new title); stripping the heading
  from the stored Markdown (changes what agents read, against the index's Plain text). Both of the first two, built:
  the writer folds it and renaming rewrites it, so the title shows once in every state, and the Markdown is unchanged
  but for the rename. Captured in `write` (the note's `# Launch plan` is the title line) and `renamed` (the same note
  read after Rename to `Beta launch plan`: the title once, and Navigation map's link following it). `renamed` is a
  screen of its own so `note`, which `note-menu` and `delete` build on, stays the note as the sample has it.

## Related

- Story: [Write a note](../stories/002-write-a-note.md)
- Story: [Read a note](../stories/003-read-a-note.md)
- Story: [Rename a note](../stories/010-rename-a-note.md)
- Design: [Notebooks](../designs/001-notebooks.md)
