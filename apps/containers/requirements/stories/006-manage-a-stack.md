---
type: story
importance: "Must have"
---

# Manage a stack

As a person running a Compose stack, I want to start, stop, restart or remove the whole stack, so that I act on the
project as one thing.

## Acceptance criteria

- The person can start, stop, restart or remove a stack as one thing, from where they see its containers.
- Starting brings the containers up in dependency order; stopping takes them down in the reverse order. Dependency
  order comes from the stack's own declared dependencies; containers with none start in name order.
- Removing asks first, naming the stack, and says that it removes the containers and the network and keeps the volumes.
- After a confirmed removal the stack is gone, and the person is back among all the containers.
- A failure part-way names the container Docker refused, gives Docker's words, stops there, and leaves the rest as
  they were.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [Containers, stacks and Docker's resources are places](../decisions/002-places.md)
