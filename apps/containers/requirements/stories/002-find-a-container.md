---
type: story
importance: "Should have"
---

# Find a container

As a person with many containers, I want to narrow the list by typing part of a name or image, so that I reach one
container without scrolling.

## Acceptance criteria

- Typing part of a container's name or image narrows the containers shown to those that match, ignoring case, within
  about a third of a second of each key.
- Narrowing works among one stack's containers as among all of them.
- When nothing matches, the person is told that what they typed matched nothing, naming it.
- Clearing what they typed brings every container back. The container in front of them stays there while it still
  matches.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Browse containers](001-browse-containers.md)
