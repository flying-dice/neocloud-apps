---
type: decision
decided_on: 2026-12-20
---

# Files is the nearest iOS 18 app, in the house's three columns

Skills follows iOS 18 Files: a skill is a folder of text documents (its SKILL.md and the files it refers to), the
Library is Files' Browse page (every skill, then each tag in use, as Files lists Locations then Tags), and a skill shows
its details and its files together, as Files' Info and a folder's listing do. On iPad it is laid out as the house lays
out every app with places, a list and items: three columns as iPadOS Notes (STYLE-GUIDE rule 19).

## Rationale

Measured on the iOS 18.6 iPhone 16 Pro simulator: Files' Browse page is white rows in rounded groups on the grey ground,
with a Locations group and then a Tags group, one row per tag with a chevron; a folder's ⋯ menu holds the view choice
(Icons or List) as ticked options; a folder in List view shows each item's name over its date and size; a folder's Info
lists its kind, size and dates as label-and-value rows; and the folder's count sits at the foot of its listing
("1 item"). Each of those answers a question the stories raise. Notes (the house's model for three columns) is not on
the simulator, so its own behaviour is taken from the style guide and from Chats, which already follows it. Mail and
Contacts were weighed: Mail has no tags and no files inside an item; Contacts has no files. Decided by the designing
agent under the migration brief; the product owner hasn't reviewed it yet.

## Related

- Story: [Browse skills](../stories/001-browse-skills.md)
- Story: [Browse by tag](../stories/012-browse-by-tag.md)
- Design: [Skills](../designs/001-skills.md)
