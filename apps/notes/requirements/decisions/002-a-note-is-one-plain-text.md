---
type: decision
decided_on: 2026-12-20
---

# A note is one plain text

A note is one plain text whose first line is its title. The first line isn't styled apart from the rest, and there is no formatting, checklist or attachment.

## Rationale

iOS 18 Notes sets the first line as a bold title; matching it needs a rich text editor on the web, or a title field and a body field that must be joined back into one text, which the Framework7 build tried and which split the caret across two fields. The shell's note page is one text area (`apps/notes-svelte`). Plain text keeps the agent operations simple (the text an agent reads is the text the person sees). Revisit when the kit has a text view with per-line styling.

## Related

- Story: [Write a note](../stories/002-write-a-note.md)
- Design: [Notes](../designs/001-notes.md)
