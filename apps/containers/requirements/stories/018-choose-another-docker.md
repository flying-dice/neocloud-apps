---
type: story
importance: "Should have"
---

# Choose another Docker

As a person with a remote Docker, I want to point the app at another Docker, so that I manage containers where they run.

## Acceptance criteria

- The person can tell which Docker they are using: this node's, or the address they chose.
- An address is `unix:///…`, `tcp://…` or `ssh://…`; anything else is refused with "The address is not one Docker
  can be reached at." before connecting.
- An empty address means this node's Docker.
- The chosen Docker is remembered between sessions.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [Files is the model](../decisions/001-files-is-the-model.md)
