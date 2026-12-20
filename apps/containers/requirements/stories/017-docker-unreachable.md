---
type: story
importance: "Must have"
---

# Recover when Docker is unreachable

As a person whose Docker isn't running, I want to be told so plainly and recover, so that I'm not left with nothing.

## Acceptance criteria

- When Docker can't be reached, the person is told so, with Docker's reason in plain words, and nothing pretends to
  work.
- From there the person can try again, or choose another Docker.
- Every action that needs Docker is refused with the same reason while it is unreachable.
- When Docker comes back, the person returns to where they were without refreshing.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Choose another Docker](018-choose-another-docker.md)
