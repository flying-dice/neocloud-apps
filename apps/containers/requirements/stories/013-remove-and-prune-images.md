---
type: story
importance: "Should have"
---

# Remove and prune images

As a person reclaiming space, I want to remove an image, or all the dangling ones, so that disk space comes back.

## Acceptance criteria

- Removing an image asks first, naming it.
- An image a running container uses is never removed; the person is told which container uses it.
- An image used only by stopped containers is removed only when the person says so knowing which containers use it.
- Removing the dangling images asks first, saying how many and about how much space; afterwards the person is told how
  much was freed ("Freed 410 MB").
- Images with a name, or used by a container, are never removed this way.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [Removing asks, with the choices in the question](../decisions/005-remove-asks.md)
- Decision: [Results show where they happened](../decisions/009-results-where-they-happen.md)
