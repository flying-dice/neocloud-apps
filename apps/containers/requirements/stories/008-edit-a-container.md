---
type: story
importance: "Should have"
---

# Edit a container

As a person who got a setting wrong, I want to change a container's settings, so that I don't start again from nothing.

## Acceptance criteria

- The person changes a container's settings starting from the ones it has.
- Before anything changes, the person is told that saving removes the container and makes it again, and that anything
  it wrote outside a volume or a mounted folder is lost, and confirms it.
- The container keeps its name and its stack, and is started again when it was running.
- If the new container can't be made, the old one is put back as it was, and the person reads Docker's words.
- A setting the app can't show (a container on several networks, for example) is named before saving, so it isn't lost
  without the person knowing.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Create a container](007-create-a-container.md)
