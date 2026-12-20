---
type: decision
decided_on: 2026-12-20
---

# A note rests ready to read

A note with text opens formatted, ready to read, as a Contacts card opens; Edit writes its Markdown, and Done goes back
to reading. Edit and Done take the same place in the note's bar, to the left of ⋯ and New Note, so the bar doesn't move
when the person switches. An empty note, and a note just made, open ready to write.

## Rationale

- Links, tags and tasks in a formatted note are things to tap. If tapping the text started writing (as Notes does), each
  of them would compete with it.
- iOS 18 Contacts shows the pattern (**Measured**, iOS 18.6 simulator): a card at rest with Edit top right; editing puts
  Done where Edit was, with Cancel at the leading edge. Notebooks has no Cancel, because what is written is kept as it is
  typed (stories/002).
- New Note stays the outermost item at the trailing edge, on iPhone and iPad (rules 4 and 20), so Done is the middle
  item, not the outermost as in Contacts. This is a house departure from iOS 18, made so the primary action never moves.
- A segmented Read | Write control in the bar was weighed and not built: it takes the title's place for a choice the
  person makes once per visit.

## Related

- Story: [Write a note](../stories/002-write-a-note.md)
- Story: [Read a note](../stories/003-read-a-note.md)
- Decision: [The title is written at the top of the note](004-title-at-the-top.md)
- Design: [Notebooks](../designs/001-notebooks.md)
