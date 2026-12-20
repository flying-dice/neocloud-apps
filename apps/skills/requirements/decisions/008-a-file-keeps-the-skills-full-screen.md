---
type: decision
decided_on: 2026-12-20
---

# A file keeps the skill's Full Screen, and the phone's Library steps in

On iPad, a file open in the skill's column keeps the expand arrows (Full Screen, then the collapse arrows) in its bar,
beside the back button, as the skill's page does. In Full Screen, going back to the skill or into another file keeps
the window. On iPhone, the Library's rows (All Skills and each tag) carry their symbol, name, grey count and a chevron,
and none is left highlighted; only the iPad's Library column highlights the open place, with no chevron.

## Rationale

The senior UX review (fix round 2) found two places where the design broke the house rules:

- **The file page lost Full Screen.** Reading a long SKILL.md is the case story 014 is for, and STYLE-GUIDE rule 19 puts
  the expand button at the leading edge of the item's bar; a file is the skill read further, so it is still the item.
  Having to go back to the skill page to widen it, then step in again, is two steps where the story asks for one.
- **The phone's Library looked like the iPad's places column.** Rule 11 gives a place's row a chevron; on the phone the
  Library is a page in one stack and each row opens a list, as Assistants' Lists and Files' Browse do. A row left
  highlighted there reads as chosen-but-not-opened. Rule 19's highlight belongs to the iPad column, where the list sits
  beside it.

The arrows sit after the back button, not before it. **Measured** on the iOS 18.6 iPad (7th generation) simulator:
iPadOS 18 Files, opened in a folder (`shareddocuments://` to a seeded folder), puts Back and Forward at the leading
edge and its sidebar button after them. UIKit and SwiftUI place an item's own leading buttons after the system back
button; putting the arrows first would mean drawing a back button by hand, which loses the edge swipe back (rule 13).
With both in the bar, UIKit shortens the back title to "Back" where the skill's name doesn't fit (measured, portrait;
in Full Screen the name shows).

## Related

- Story: [Give a skill the whole window](../stories/014-give-a-skill-the-whole-window.md)
- Story: [Browse by tag](../stories/012-browse-by-tag.md)
- Decision: [Files is the nearest iOS 18 app, in the house's three columns](001-files-is-the-nearest-ios-app.md)
- Design: [Skills](../designs/001-skills.md)
