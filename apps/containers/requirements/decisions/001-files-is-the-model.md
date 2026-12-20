---
type: decision
decided_on: 2026-12-20
---

# Files is the model

Containers follows iOS 18 Files, in the house style: Docker's places (all containers, each stack, images, volumes,
networks, recipes) in grouped rows, the chosen place's items in a plain list with a grey second line, and an item's page
opened from its row. Choosing another Docker is Files' Connect to Server: an entry in the places' ⋯ menu that opens a
sheet with the address and Connect.

## Rationale

Containers is a browser of things stored somewhere (a Docker host) and grouped by where they are, as Files is a browser
of files grouped by location. Files is also the iOS 18 app that already answers "point me at another host": Connect to
Server, in Browse's ⋯ menu, proven on the iOS 18.6 simulator (see the design page). Mail and Notes were weighed as the
three-column model; the house's three columns (style guide rule 19) already come from Notes, so Files settles only what
the style guide doesn't: the places, the rows and connecting to a host. Decided by the design agent, by iOS 18, while
the product owner was away; open to their review.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Browse containers](../stories/001-browse-containers.md)
- Story: [Choose another Docker](../stories/018-choose-another-docker.md)
