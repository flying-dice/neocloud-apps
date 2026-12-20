---
type: story
importance: "Must have"
---

# Remove a name as an agent

As an agent, I want to remove a name, or one of its addresses, so that a machine that has gone stops being answered for.

## Acceptance criteria

- Removing takes a name and, optionally, an address: with only a name every address of that name goes; with both, only that pair.
- The name is matched whatever its case.
- The answer says how many names and addresses were removed.
- A name, or a name and address, that is not held is refused with "There is no such record."
- A person who had the removed name open is no longer shown it (story 015).

## Related

- Design: [DNS API](../designs/002-dns-api.md)
