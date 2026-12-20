---
type: story
importance: "Must have"
---

# Know when a change didn't go through

As a person using NeoCloud, I want to know when a change did not go through and to try it again, so that I never think
something saved when it did not.

## Acceptance criteria

- When a change is refused or can't reach the node, the person is told in one sentence, and can try it again or leave
  it.
- Trying again sends the same change; leaving it reloads the todos as the node has them.
- If the todos can't be loaded at all, the person is told so and can try again.
- What the person had typed is never thrown away by a failure.

## Related

- Design: [Todos](../designs/001-todos.md)
- Decision: [Failures are told, not toasted](../decisions/006-failures-are-told-not-toasted.md)
