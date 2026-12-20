---
type: decision
decided_on: 2026-12-20
---

# Results show where they happened

What a prune removed, and that a pull or a build was cancelled, is said where it happened, not in an alert:

- Removing the dangling images or the unused volumes: the rows go, and the foot of the list says what went, under the
  count ("10 images, 2.7 GB" over "Freed 410 MB"; "3 volumes" over "Removed 2 volumes"), until the person leaves the
  place.
- A cancelled pull: its row at the top of Images stays, dimmed, reading "Pull cancelled" under the image's name,
  until the person leaves Images or starts another pull.
- A cancelled build: the recipe's line, in its row and under its name on the card, reads "Build cancelled", and its
  output ends "Cancelled.". No failure is recorded; a failure from an earlier build stays readable.

## Rationale

Style guide rule 18: no toasts, the result shown where it happened, and an alert only when the person must know or
decide something. A success the person asked for (Remove Dangling Images, then OK) is neither, and an OK alert after
it is a toast that has to be dismissed. The earlier design (in this redesign's first round) used an OK alert; the
review found it borderline under rule 18. iOS 18 Files' foot of a location ("12 items, 3 GB available") is where a
place already says how much it holds. Stories 013, 015 and 023 ask that the person is told; they are told in place.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Remove and prune images](../stories/013-remove-and-prune-images.md)
- Story: [Manage volumes](../stories/015-manage-volumes.md)
- Story: [Cancel a pull or a build](../stories/023-cancel-a-pull-or-a-build.md)
