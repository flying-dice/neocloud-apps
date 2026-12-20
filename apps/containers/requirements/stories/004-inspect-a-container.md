---
type: story
importance: "Must have"
---

# Inspect a container

As a person checking a container, I want to see how it was started, so that I can judge whether it is configured as I
meant.

## Acceptance criteria

- The person can read the container's image, command, restart policy, health and the stack it belongs to.
- The person can read its published ports, its mounts (a folder or a volume, where it is mounted, and whether it is
  read-only) and its networks, each kind on its own.
- A port published on IPv4 and IPv6 reads once, as `8080→80/tcp`; an unpublished port reads as `80/tcp`.
- Environment variable values stay hidden until the person asks to see them, and can be hidden again.
- A container with no ports, mounts or variables says so for that kind, rather than showing nothing.
- Any value can be selected and copied.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [A container reads as a card](../decisions/008-container-card.md)
