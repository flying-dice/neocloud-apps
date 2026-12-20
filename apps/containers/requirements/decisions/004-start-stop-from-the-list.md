---
type: decision
decided_on: 2026-12-20
---

# Start and stop from the list by a swipe or a hold

From the list, a container starts or stops with a swipe from the leading edge (a full swipe does it), or from the menu
a touch and hold opens (Start or Stop, Restart, Duplicate, Remove). On the container's own page Start or Stop is the
first of its actions. No row has a switch.

## Rationale

A switch belongs to a setting (Settings), not to an item in a list; iOS 18 Mail and Files act on an item in a list by
swipe and by a touch and hold. One step either way, with nothing asked first, as the story needs. The earlier design
put a switch in every row and dropped it on narrow screens; the swipe works at every width.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Start, stop and restart a container](../stories/005-start-stop-restart.md)
