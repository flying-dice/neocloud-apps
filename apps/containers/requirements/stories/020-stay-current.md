---
type: story
importance: "Must have"
---

# Stay current with Docker

As a person with Docker also used elsewhere, I want to see changes made outside the app, so that what I see is never
stale.

## Acceptance criteria

- A change made by anything else (a terminal, an agent, Compose) appears in what the person sees, without a refresh.
- Changes that arrive in a burst are applied together, within about a third of a second.
- The container, image, volume, network or recipe in front of the person stays there while it still exists; when it is
  gone, the person is told and taken back to its list.
- Where the person has scrolled to, and what they are typing, are not disturbed.

## Related

- Design: [Containers](../designs/001-containers.md)
