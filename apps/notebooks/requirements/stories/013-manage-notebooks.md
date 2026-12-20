---
type: story
importance: "Must have"
---

# Manage notebooks

As a person keeping notes on VOS, I want separate notebooks, so that unrelated notes and their links stay apart.

## Acceptance criteria

- The person can always find which notebook is open and how many notes each holds, and change notebook in one step.
- Changing notebook shows its notes and tags, with no note open, no search and nothing chosen.
- A new notebook needs a name of at most 60 characters that no other notebook has (ignoring capitals). While the name can't be used, one sentence says why, and nothing is made.
- A new notebook opens empty.
- Deleting a notebook asks first, saying its notes are deleted with it. There is always at least one notebook, so the last one can't be deleted.
- A long notebook name (up to 60 characters) is cut short where it is listed, and shown whole where a question names it.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
- Decision: [Notebooks are chosen in place](../decisions/002-notebooks-chosen-in-place.md)
