---
type: decision
decided_on: 2026-12-20
---

# A narrow item panel says what is open, in brief

On iPad, when the item panel is narrower than 240 points, it doesn't draw the item's page or the system's empty state.
With nothing open it shows the key symbol and "No Item Open" in the headline face, with no description. With an item open
it shows the item's tile, its service and its account, each on one line, shortened in the middle with an ellipsis. Words
wrap only between words, and anything shortened shows an ellipsis.

## Rationale

Rule 19 lets the person show the places beside the list and the item. On the iPad 7th generation in portrait (810
points) that leaves the item panel about 115 points with nothing open and 73 with an item open (the expand button and Add
Item share its bar). Measured on the 18.6 simulator before this change:

- The system's empty state (`ContentUnavailableView`) keeps wide insets, so its text had about 45 points and broke inside
  words: "No / Item / Ope / n", "Choos / e an / item…". Chats' "No Chat Open" fits only because its words are shorter.
- The item's page in 73 points broke every row's words ("Ac- / count", "alex@ / ex- / ample / .com", "Copy / Ac- / coun /
  t"), and the service beside its 56-point tile had no width left.

Both broke the requirement that nothing is cut off without a sign. Below 240 points a grouped row's label and value can't
be laid out without that, so the panel names what is open and leaves the reading to the two ways rule 19 already gives:
the expand button gives the item the whole window, and the sidebar button hides the places again. At rest (the places
hidden) the panel is about 435 points in portrait and the page is drawn as usual. In landscape (1080 points), by the same column widths (not captured), all three
columns leave it about 385.

iOS 18 never shows three columns side by side in portrait. Measured in Contacts on the iPad 7th generation in portrait,
Contacts' list lies over the card, which is dimmed, and its Lists sit behind the list's back button. That would answer
the question differently: the places and the list would lie over the item instead of squeezing it. But rule 19 is the
house's, and Chats has the same three columns, so this app keeps them and the question stays open in the index.

The web build needs the same: a narrow variant of the kit's empty state, and the brief item. Keychain builds them itself
until a second app needs them.

## Related

- Story: [Browse the items the node keeps](../stories/001-browse-items.md)
- Story: [Browse by account](../stories/002-browse-by-account.md)
- Design: [Keychain](../designs/001-keychain.md)
