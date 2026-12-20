---
type: story
importance: "Must have"
---

# Rename a skill or a file, and remove a file

As a person using VOS, I want to rename things and remove files I no longer need, so that a skill stays tidy.

## Acceptance criteria

- Renaming starts from the current name or path, follows the same rules as adding, and can't be confirmed until the name or path changes.
- A name another skill has, or a path another file in the skill has, is refused in one sentence.
- Removing a file asks first, naming the file and saying it can't be undone; afterwards the file is gone from the skill and the person is back at the skill.
- SKILL.md can be changed but never renamed or removed.
- Agents given the skill earlier keep their copy; only later requests see the change.

## Related

- Design: [Skills](../designs/001-skills.md)
- Decision: [Deleting asks first](../decisions/004-deleting-asks-first.md)
