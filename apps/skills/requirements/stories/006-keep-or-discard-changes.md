---
type: story
importance: "Should have"
---

# Keep or discard unsaved changes

As a person editing a file, I want a warning before I lose what I typed, so that I don't throw work away by accident.

## Acceptance criteria

- Leaving with nothing changed leaves at once, with no question; Escape on a hardware keyboard does the same as leaving.
- Leaving with changes asks whether to discard them or keep editing.
- Keeping editing returns to the text exactly as it was, every character.
- Discarding leaves the file as it was last saved.
- Changes can't be lost by a stray gesture while they are unsaved.

## Related

- Design: [Skills](../designs/001-skills.md)
