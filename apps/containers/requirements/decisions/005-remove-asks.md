---
type: decision
decided_on: 2026-12-20
---

# Removing asks, with the choices in the question

Removing a container, an image, a volume, a network, a stack or a recipe asks first, in a confirmation that names it and
says what goes. The choices are its buttons: a stopped container offers Remove Container and Remove with Volumes; a
running one, Stop and Remove and Stop and Remove with Volumes. An image used only by stopped containers offers Remove
Anyway, naming them. Something that can't be removed (an image a running container uses, a volume in use, Docker's own
networks) says why in an alert with only OK.

## Rationale

iOS 18 asks before destroying with a confirmation whose buttons are the choices (Files' Delete, Contacts' Delete
Contact). The earlier design opened a sheet of switches (Remove While Running, Remove Anonymous Volumes, Force), which
takes three steps to say one thing.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Remove a container](../stories/010-remove-a-container.md)
- Story: [Remove and prune images](../stories/013-remove-and-prune-images.md)
- Story: [Manage volumes](../stories/015-manage-volumes.md)
