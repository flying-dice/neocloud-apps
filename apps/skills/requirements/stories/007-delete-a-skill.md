---
type: story
importance: "Must have"
---

# Delete a skill

As a person using VOS, I want to remove a skill I no longer want, so that agents aren't given it.

## Acceptance criteria

- Deleting a skill is a deliberate step, set apart from everyday ones and marked as destructive.
- It asks first, naming the skill and saying that agents given it earlier keep their copy and that it can't be undone.
- Choosing not to delete changes nothing.
- Afterwards the skill is gone from the list and from every tag's count, no skill is open, and agents asking for it are told there is no skill of that name.

## Related

- Design: [Skills](../designs/001-skills.md)
- Decision: [Deleting asks first](../decisions/004-deleting-asks-first.md)
