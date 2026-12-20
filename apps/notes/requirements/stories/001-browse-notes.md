---
type: story
importance: "Must have"
---

# Browse notes

As a person using NeoCloud, I want to see my notes newest first, grouped by when I last changed them, so that what I wrote lately is the easiest to reach.

## Acceptance criteria

- Each note is known by its title (its first non-blank line, at most 120 characters, or "New Note" when there is none), when it was last edited, and the start of the rest of its text (or "No additional text").
- Pinned notes come first, apart from the rest. The rest are grouped Today, Yesterday, Previous 7 Days, Previous 30 Days, then by month this year and by year before that, newest edit first inside each group.
- The time reads as the clock time for today, "Yesterday", the weekday within the last week, and otherwise as a date, in the person's own locale and clock.
- The person can see every note at once (All Notes, which leaves out deleted notes) or one folder's notes, and can tell which folder each note is in when looking at all of them.
- The person can tell how many notes are in what they are looking at ("1 Note", "12 Notes").
- With no notes, the person is told how to start one.
- A title, preview or folder name too long for the space it has is cut with an ellipsis, never wrapping a note's summary onto more lines; nothing scrolls or scales sideways at any width down to 320 points.
- Opening the app, the person sees all their notes.

## Related

- Design: [Notes](../designs/001-notes.md)
- Decision: [Notes is iOS 18 Notes in the house look](../decisions/001-notes-is-ios-notes-in-the-house-look.md)
- Decision: [Three columns on iPad, opening with no note](../decisions/008-ipad-three-columns.md)
