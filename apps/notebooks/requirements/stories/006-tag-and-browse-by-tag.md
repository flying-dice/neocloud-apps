---
type: story
importance: "Must have"
---

# Tag notes and browse by tag

As a person keeping notes on VOS, I want to tag a note by writing `#tag` and browse by tag, so that I can gather notes without folders.

## Acceptance criteria

- `#tag` in a note's text tags it. Tags are lower-cased and use letters, digits, `_`, `-` and `/`; a tag can't be all digits, so `#1` is not a tag.
- Headings (`# Title`), URL fragments, link headings (`[[Note#Heading]]`) and code never make tags.
- The person can see every tag in the open notebook with how many notes carry it, in name order.
- Choosing a tag shows the notes that carry it; choosing it from a note does the same.
- The open note is always one of the notes being shown: choosing a tag the open note doesn't carry closes it.
- A tag nobody carries any more stops being offered, and a person browsing it goes back to all the notebook's notes.
- A long tag is cut short wherever it is shown, and the whole tag is still the one chosen.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
- Decision: [Notebooks is laid out as iOS 18 Notes](../decisions/001-laid-out-as-notes.md)
