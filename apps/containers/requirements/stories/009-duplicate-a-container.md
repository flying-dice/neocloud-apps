---
type: story
importance: "Should have"
---

# Duplicate a container

As a person who needs a second copy, I want to duplicate a container's setup, so that I don't retype it.

## Acceptance criteria

- Duplicating starts from the container's settings with a free name: `web-copy`, then `web-copy-2`, `web-copy-3`.
- Host ports are cleared, so the copy doesn't clash with the original.
- The person can create the copy at once when the settings are valid; the original is left alone.
- The copy isn't started unless the person chooses, and the person is told that it shares the original's named volumes
  and folders, so nothing runs against the same data until they decide.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Create a container](007-create-a-container.md)
