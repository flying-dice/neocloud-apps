---
type: story
importance: "Must have"
---

# List notes as an agent

As an agent, I want to list the notes of a notebook, so that I can see what exists before reading.

## Acceptance criteria

- `list_notes` returns the notebook's name, its notes newest first (title, excerpt, tags) and the names of all notebooks.
- `notebook` is optional, ignores capitals, and defaults to the first notebook; `tag` is optional and may start with `#`.
- An unknown notebook is an error: `There is no notebook called X.`; an unknown tag is an empty list.
- Nothing is changed.

## Related

- Design: [Notebooks for agents](../designs/002-notebooks-for-agents.md)
