---
type: story
importance: "Must have"
---

# Read a note

As a person keeping notes on VOS, I want to read a note as formatted text, so that I can scan it and follow its links.

## Acceptance criteria

- The person sees the note's title once, when it last changed, its tags, and its text formatted.
- The formatting covers headings, paragraphs with line breaks, bullet and numbered lists nested by indent, task items, quotes, fenced code, tables written with `|`, rules, bold, italic, strikethrough, `==highlight==`, inline code and `http`/`https` links.
- Raw HTML is never interpreted; it reads as the text it is.
- A web link opens in the person's browser, never inside the app.
- A leading `# Title` that repeats the note's title is not shown twice, before or after the note is renamed.
- A closing line of bare links and tags that the note already shows elsewhere, such as `[[Navigation map]] #launch`, is not repeated in the formatted text. The Markdown keeps it.
- A note with no text says there is nothing written yet and how to start.
- Choosing one of the note's tags, or a `#tag` in its text, shows the notes that carry it.
- Long unbroken text (a long word, path or URL), headings, task items, quotes and link labels wrap, so nothing needs scrolling sideways, and the title shows in full.
- A code block or table too wide to fit can be scrolled sideways on its own, without moving the rest of the note.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
- Decision: [A note rests ready to read](../decisions/003-read-then-write.md)
- Decision: [The title is written at the top of the note](../decisions/004-title-at-the-top.md)
