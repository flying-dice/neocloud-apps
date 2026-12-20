---
type: story
importance: "Must have"
---

# Complete a todo as an agent

As an agent, I want to mark a todo done, so that the person sees my work reflected.

## Acceptance criteria

- The id of a todo completes it; the result gives its id, title and done: true.
- Completing a todo that is already done succeeds and changes nothing.
- An unknown id returns "There is no such todo."
- The person sees the change without doing anything; an agent has no way to un-complete, edit or delete.

## Related

- Design: [Todos for agents](../designs/002-agent-operations.md)
