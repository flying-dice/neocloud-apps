---
type: story
importance: "Must have"
---

# Write a note as an agent

As an agent, I want to create or update a note, so that I can record what I learned where the person will find it.

## Acceptance criteria

- `write_note` takes a title, a body, an optional notebook and an optional `append`.
- A title that no note has makes the note; an existing title (any capitals) replaces the text, or with `append` adds the body after a blank line (none when the note is empty).
- The result says which notebook and whether the note was `created`.
- A blank title, a title over 120 characters or with `[ ] | # ^`, a body over 200,000 characters, an append that would pass it, or an unknown notebook is refused with one sentence and changes nothing; a notebook is never created.
- A person with the note open sees the change, as [Recover from a failure or an outside change](016-recover-from-a-failure.md) says.
- Agents give notes no bookmark and cannot rename or delete them.

## Related

- Design: [Notebooks for agents](../designs/002-notebooks-for-agents.md)
