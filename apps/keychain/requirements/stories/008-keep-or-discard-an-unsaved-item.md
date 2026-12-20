---
type: story
importance: "Should have"
---

# Keep or discard an unsaved item

As a person who changed their mind about adding an item, I want to be asked before I lose what I typed, and only then,
so that I neither lose text by accident nor get asked for nothing.

## Acceptance criteria

- Stopping with nothing typed stops at once.
- Stopping after typing in any field, the password alone included, asks whether to discard what was typed or keep
  adding; discarding is marked as destructive.
- Keeping returns to what was typed, unchanged; discarding adds nothing.

## Related

- [Add an item](006-add-an-item.md)
- Decision: [Leaving a new item with something typed asks first](../decisions/006-discard-asks-as-contacts.md)
