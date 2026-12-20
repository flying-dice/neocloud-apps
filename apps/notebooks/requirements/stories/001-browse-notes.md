---
type: story
importance: "Must have"
---

# Browse a notebook's notes

As a person keeping notes on VOS, I want to see a notebook's notes with enough of each to tell them apart, so that I can pick the one I want without opening each.

## Acceptance criteria

- Each note shows its title, when it last changed, and the start of its text: the first line that isn't a heading, with Markdown marks removed. A note with only headings shows its first heading; a note with no text says so.
- Bookmarked notes come first; the rest follow most recently changed first, and the person can tell at a glance which changed today, yesterday, in the past week, in the past month, and in which earlier month.
- A time reads as the clock time for today (`14:05`), `Yesterday`, or a date such as `9 Jun 2026`.
- The person can tell how many notes the notebook, each tag and the bookmarks hold before opening them.
- When the open note is in view beside the notes, the person can tell which of them it is.
- An empty notebook says what a note is and how to make the first one.
- The notes follow changes by themselves, within about a second and with nothing for the person to do: when the app reconnects to VOS, and when an agent adds or changes a note.
- A long title, start of text or tag is cut short, never pushing anything out of view sideways.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
- Decision: [Notebooks is laid out as iOS 18 Notes](../decisions/001-laid-out-as-notes.md)
