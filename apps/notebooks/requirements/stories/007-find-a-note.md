---
type: story
importance: "Must have"
---

# Find a note

As a person keeping notes on VOS, I want to search the notebook, so that I can find a note by what is in it.

## Acceptance criteria

- Results follow the text as the person types, and cover the whole open notebook, whatever tag or bookmarks they were browsing.
- It matches titles and text, ignoring capitals, as plain text: `%`, `_` and `[` mean themselves.
- Title matches come first, then the most recently changed; at most 50 notes are shown.
- Each result shows the line that matched, or the start of the text when only the title matched.
- A query is cut at 200 characters; clearing it shows the notes again.
- With no match, the person is told nothing matched, with the text they searched for.
- A long search is kept whole, and the person can see its end while typing.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
