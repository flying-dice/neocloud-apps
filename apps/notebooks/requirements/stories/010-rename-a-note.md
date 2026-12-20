---
type: story
importance: "Must have"
---

# Rename a note

As a person keeping notes on VOS, I want to rename a note without breaking the notes that link to it, so that I can improve titles freely.

## Acceptance criteria

- Keeping the title, or changing only its capitals, is allowed.
- A title can't be blank, is at most 120 characters, can't contain `[`, `]`, `|`, `#` or `^`, and can't be another note's title (ignoring capitals and outer spaces).
- While the title can't be used, one sentence says why, and nothing changes until it can.
- Before the new title takes effect, the person can tell how many other notes' links will follow it.
- Every `[[Old]]`, `[[Old|text]]` and `[[Old#Heading]]` in the notebook, the note's own included, becomes the new title, keeping its text and heading, except inside code; a leading `# Old` of the note itself becomes `# New`, so the title still shows once.
- While the new title is being typed, the title still shows once.
- The note stays open under its new title. Unsaved text is saved first; if that fails, the rename doesn't happen and the person is told why.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
- Decision: [The title is written at the top of the note](../decisions/004-title-at-the-top.md)
