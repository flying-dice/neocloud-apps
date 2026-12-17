---
type: decision
decided_on: 2026-12-13
---

# A closing line of links and tags is not shown twice in Read

A note often ends with a line of bare links and tags, such as `[[Navigation map]] #launch`. Read already shows those links as Related note cards and those tags as chips under the date. When that closing line adds nothing else, Read does not show it again in the text. Write and the stored Markdown keep it exactly as written.

The line is left out only if it meets all of these conditions:

- It is the note's last block and a plain paragraph, not a list item, quote, heading or code.
- It contains only `[[Title]]` links and valid `#tags`, separated by spaces or line breaks.
- Every link names another note that exists and is shown under Related. A link to the note itself or to a missing note keeps the line, because the text is the only place to follow it.
- No link has a shown label (`[[Title|label]]`) or a heading (`[[Title#Heading]]`), because the Related card shows only the title.
- The note has other text. A note made only of such a line still shows it.

In every other case, links and tags render inline exactly where they were written, as [Read a note](../stories/003-read-a-note.md) describes.

## Rationale

The [approved Notebooks card](../approval/index.md) reads the Launch brief with its checklist, followed directly by Related note: Navigation map and the `#launch` chip under the date. The browser preview of the same fixture showed `Navigation map #launch` a third time, just above the Related card. The duplication was visible on every reading width, and the card does not draw it.

Removing only an exact duplicate keeps every authored word, label, heading link and missing-note link on screen. Links and tags still live in the text ([decision 001](001-notes-are-markdown.md)), and saving from Write changes nothing.

## Related

- Stories: [Read a note](../stories/003-read-a-note.md), [Link notes](../stories/004-link-notes.md), [See what links here](../stories/005-see-what-links-here.md), [Tag notes and browse by tag](../stories/006-tag-and-browse-by-tag.md)
- Decision: [Notes are Markdown; links and tags live in the text](001-notes-are-markdown.md)
- Design: [Notebooks window](../designs/002-notebooks-window.md)
