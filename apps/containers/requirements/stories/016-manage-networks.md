---
type: story
importance: "Should have"
---

# Manage networks

As a person connecting containers, I want to see, create and remove networks, so that containers reach each other as
intended.

## Acceptance criteria

- The person can see each network with its driver, its subnet and how many containers are on it.
- A new network takes a name, a driver, a subnet, a gateway, whether it is internal and whether it is attachable, and
  labels.
- A subnet must look like `10.20.0.0/16`; a gateway needs a subnet and must lie inside it.
- Docker's own networks (bridge, host, none) can't be removed, and the person is told so rather than offered it.
- Removing a network with a running container is refused, naming the container.

## Related

- Design: [Containers](../designs/001-containers.md)
