---
type: story
importance: "Must have"
---

# Write a note

As a person keeping notes on VOS, I want to write Markdown and trust that it is kept, so that I can think in a note without managing saves.

## Acceptance criteria

- Making a new note takes one step from anywhere in a notebook, and the new note is ready for its title and text at once, with nothing else to dismiss.
- A note the person leaves without a title is called `Untitled`, then `Untitled 2`, `Untitled 3`, and so on.
- The note's title shows once while it is written: a heading at the start of the text that repeats the title is the title, not a second copy of it, and stays in the Markdown.
- The person writes the note's Markdown as plain text, in a fixed-width face, and every line wraps, a long unbroken run or URL included, so nothing needs scrolling sideways.
- What is written is kept without the person saving it: about 0.8 seconds after typing stops, and whenever they stop writing, leave the note or change notebook.
- The person can always tell whether what they wrote is kept: being saved, saved, or not saved.
- A note holds at most 200,000 characters. From 190,000 the person can see the count against the limit; past it nothing is saved, and they are told why.
- A note with no text opens ready to write; a note with text opens ready to read.
- A new note is among the notebook's notes at once, and a search in progress is cleared so it isn't hidden.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
- Decision: [A note rests ready to read](../decisions/003-read-then-write.md)
- Decision: [The title is written at the top of the note](../decisions/004-title-at-the-top.md)
