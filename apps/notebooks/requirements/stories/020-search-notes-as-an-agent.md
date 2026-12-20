---
type: story
importance: "Must have"
---

# Search notes as an agent

As an agent, I want to search a notebook's text, so that I can find the note that mentions a thing.

## Acceptance criteria

- `search_notes` takes a query (at most 200 characters) and an optional notebook, and returns the notebook and up to 50 notes (title, excerpt showing the matching line, tags).
- Matching is plain text, ignores capitals, and puts title matches first, then newest.
- A blank query returns no notes; an unknown notebook is an error.
- Nothing is changed.

## Related

- Design: [Notebooks for agents](../designs/002-notebooks-for-agents.md)
