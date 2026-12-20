---
type: story
importance: "Must have"
---

# Recover from a failure or an outside change

As a person keeping notes on VOS, I want a failure or someone else's change never to cost me my writing, so that I can trust the app.

## Acceptance criteria

- When a save fails, the text stays as written, and the person can tell it isn't saved and that VOS didn't answer.
- While a save is failing, a conflict waits for a choice, or text is being rescued from a deleted note, the person can't leave the note, change notebook or rename it, so nothing typed is lost. Typing again tries again.
- While they are held, they can tell what is held and why: what would leave the note looks unavailable, not merely unresponsive, and the reason is beside the note.
- If the open note is deleted elsewhere, the person is told, by its title; unsaved text is kept, and they choose to save it as a new note (under a free title) or discard it.
- If an agent writes the open note while it is being read, the new text shows at once. While it is being written with nothing unsaved, it reloads. With unsaved text, the person's text is kept, they are told the note changed elsewhere, saving pauses, and they choose to keep theirs (replacing the agent's) or use the agent's (dropping their unsaved edits).
- If the notes can't be loaded, the person is told so and can try again.
- A failed tick or rename changes nothing and says why.
- A message about a note goes when the person opens another note; one about a limit or a save goes when the text is fixed.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
- Decision: [Results show where they happen](../decisions/006-no-banners.md)
