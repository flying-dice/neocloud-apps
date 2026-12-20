---
type: story
importance: "Must have"
---

# Link notes

As a person keeping notes on VOS, I want to link one note to another by writing its title, so that my notes form a web I can walk through.

## Acceptance criteria

- `[[Title]]`, `[[Title|shown text]]` and `[[Title#Heading]]` link to the note called Title in the same notebook; titles match ignoring capitals.
- While reading, the person can tell a link from plain text, and a link to a note that doesn't exist yet from one that does.
- Following a link opens the note; following a link to a note that doesn't exist makes it, empty and ready to write.
- Text inside inline code or a fenced code block has no links.
- A link never leads to a note in another notebook.
- A link whose title could not be a note's title (over 120 characters) makes nothing, and the person is told why.
- A link label or title longer than the line wraps, and the link stays one thing the person can choose.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
- Story: [See what links here](005-see-what-links-here.md)
