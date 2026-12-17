---
type: story
importance: "Must have"
---

# Read a note

As a person using VOS, I want to read a note as formatted text, so that I can scan it and follow its links.

## Acceptance criteria

- Read shows the note's title once, when it last changed, its tags as chips, and the rendered text.
- The rendered text supports headings, paragraphs with line breaks, bullet and numbered lists nested by indent, task items, quotes, fenced code, tables written with `|`, rules, bold, italic, strikethrough, `==highlight==`, inline code and `http`/`https` links.
- Raw HTML is never interpreted; it is shown as text.
- A web link opens in the person's browser, not inside the window.
- A leading `# Title` that repeats the note's title is not shown twice.
- A closing line of bare links and tags that Related and the chips already show, such as `[[Navigation map]] #launch`, is not repeated in the text. Write keeps it.
- A note with no text says `Nothing Written` and points to Write.
- Choosing a tag chip or a `#tag` in the text shows the notes that carry it.
- Long unbroken text (a long word, path or URL), headings, task items, quotes and link labels wrap within the screen, and the note's title wraps in full.
- A code block or table wider than the screen scrolls sideways inside its own box and does not move the page, and a tag chip too long for the line is cut with an ellipsis.
