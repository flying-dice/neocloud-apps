---
type: story
importance: "Should have"
---

# Follow changes an agent makes

As a person using NeoCloud, I want what I'm looking at to follow todos an agent adds or completes, so that I never act
on a stale list.

## Acceptance criteria

- When an agent adds or completes a todo, it appears or goes within about two seconds, with nothing to do.
- If the todo the person has open is completed by an agent, it closes.
- If the list the person has open is deleted elsewhere, All is shown instead.
- When the connection to the node comes back, the todos are reloaded.

## Related

- Design: [Todos](../designs/001-todos.md)
- Design: [Todos for agents](../designs/002-agent-operations.md)
