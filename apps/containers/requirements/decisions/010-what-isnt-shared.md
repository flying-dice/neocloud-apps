---
type: decision
decided_on: 2026-12-20
---

# What the node's Docker doesn't share

The node's operator may let Containers reach less than all of Docker (story 025); today's provider lists and inspects
containers only. What isn't shared is **not offered where it would act, and said where the person looks for it**:

- **The places:** Images, Volumes and Networks stay in the list, with "Not Shared" in place of their count (as Settings
  says "Off"). The foot of the places, under the Docker in use, says in one sentence what this node's Docker doesn't
  share and that its operator decides.
- **A place that isn't shared:** no search, no ⋯ and no +; its panel says "Images Aren’t Shared" (or Volumes,
  Networks) under the place's glyph, with "This node’s Docker doesn’t share its images with Containers. The node’s
  operator decides what it shares." Told apart from "No Images" (an empty Docker), "Containers Didn’t Load" (no answer)
  and "Can’t Reach Docker" (a refusal).
- **A container list:** no + when creating isn't shared; no leading swipe without starting and stopping, no trailing
  swipe without removing; the hold menu keeps only what is shared, and with nothing shared there is none, so touch and
  hold opens the container, as a tap does. A stack's ⋯ keeps only what is shared, and goes with none.
- **A container's card:** the four tiles stay, dimmed where not shared, and one grey line under them says why ("This
  node’s Docker doesn’t share starting and stopping, logs or changes with Containers."). Edit and Remove Container,
  which can't be explained in place without a dead button, are not shown.
- **A recipe:** the person's own, so it is still listed, added, edited and removed; build and new container are dimmed,
  with the same kind of line ("… doesn’t share building or changes …").

The sentence is built from what is missing, so a provider that shares more reads correctly with no other change.

## Rationale

Story 025: "explained where the person would look for it, rather than shown as empty or failing". iOS 18 leaves out
what a place can't do rather than offering it and failing: measured on the iOS 18.6 simulator, Files' ⋯ menu in On My
iPhone holds Select, New Folder, Scan Documents, Connect to Server and the view options, and in Recently Deleted the
same menu without New Folder. iOS 18 dims an action that exists but doesn't apply now (the card's restart tile on a
stopped container, already in the design); the tiles follow that, because they are where the person looks for start,
stop and logs, and a dimmed tile with a reason reads as "not here" rather than "missing". A hidden + or swipe needs no
reason in place: the card and the places' foot carry it.

Options rejected: an alert on tapping an action that isn't shared (a failure the app could have prevented, rule 18);
hiding the unshared places (the person can't tell the app has them, nor why); one banner across the app (no banners in
the house style).

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Use Containers on a NeoCloud node](../stories/025-use-containers-on-neocloud.md)
- Decision: [Start and stop from the list by a swipe or a hold](004-start-stop-from-the-list.md)
- Decision: [Results show where they happened](009-results-where-they-happen.md)
