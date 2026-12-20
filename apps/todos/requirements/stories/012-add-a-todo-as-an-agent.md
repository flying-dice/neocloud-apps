---
type: story
importance: "Must have"
---

# Add a todo as an agent

As an agent, I want to add a todo for the person, so that something I notice is not lost.

## Acceptance criteria

- A title is required; a blank title returns "A todo needs a title."
- The list is optional and defaults to the first list; an unknown name returns "There is no list called X."
- Notes, a day written like 2026-06-09 and a flag are optional; a day that is badly written or does not exist returns "A day is written like 2026-06-09."
- A title over 500 characters returns "A title can have at most 500 characters."; notes over 2,000 return "Notes can have at most 2,000 characters."
- The result gives the new todo's id and its list name, and the person sees it without doing anything.
- A refused call changes nothing.

## Related

- Design: [Todos for agents](../designs/002-agent-operations.md)
