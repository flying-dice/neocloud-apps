---
type: story
importance: "Must have"
---

# Remove a container

As a person tidying up, I want to remove a container, so that it stops using space and names.

## Acceptance criteria

- Removing a container asks first, naming it.
- A running container is removed only when the person says to stop it as well.
- The person chooses whether its anonymous volumes go with it; unless they do, the volumes stay.
- For a stack's container, the person is told that Compose makes it again the next time the stack starts.
- Once removed, the container is gone from every list and is no longer in front of the person.
- A container that is already gone says so, instead of failing silently.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [Removing asks, with the choices in the question](../decisions/005-remove-asks.md)
