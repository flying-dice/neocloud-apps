---
type: decision
decided_on: 2026-12-20
---

# Results show where they happened

What a prune removed, and that a pull or a build was cancelled, is said where it happened, not in an alert:

- Removing the dangling images or the unused volumes: the rows go, and the foot of the list says what went, under the
  count ("10 images, 2.7 GB" over "Freed 410 MB"; "3 volumes" over "Removed 2 volumes"), until the person leaves the
  place. **As it is said, the list scrolls the foot into view**, above the home indicator, however long the list is,
  and VoiceOver reads it. The person who just confirmed the prune always sees the result without looking for it.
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

The second review found the foot was below the fold, or under the home indicator, in the design's own baseline (10
images on the iPhone 16 Pro). Scrolling it into view fixes that with the house's existing pieces (a list foot, rule 11)
and no new pattern. Measured after the change (`pruned-images`, iPhone 16 Pro, 874 pt tall): "Freed 410 MB" spans y 807 to 823 pt, 17 pt
clear of the 34 pt home-indicator area that it overlapped before; "Removed 2 volumes" (`pruned-volumes`) is at y 390.

## Proposed, not adopted: a place's note under the search field

The review suggested saying the result in a grey line between the search field and the first row, always in view
until the person leaves. iOS 18 Files has this pattern: measured on the iOS 18.6 simulator (XCUITest snapshot of
`com.apple.DocumentsApp`), Recently Deleted shows "Recently deleted items may be permanently deleted by your storage
provider." as grey centred text directly under the page's search field. The house has no such pattern, so it is
proposed to the product owner rather than added: **a place's note**, one grey footnote line under the search field
and above the first row, for what a place has to say about itself (a prune's result; what the node doesn't share, as
decision 010). If adopted, Containers would move the prune's result there and drop the scroll.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [What the node's Docker doesn't share](010-what-isnt-shared.md)
- Story: [Remove and prune images](../stories/013-remove-and-prune-images.md)
- Story: [Manage volumes](../stories/015-manage-volumes.md)
- Story: [Cancel a pull or a build](../stories/023-cancel-a-pull-or-a-build.md)
