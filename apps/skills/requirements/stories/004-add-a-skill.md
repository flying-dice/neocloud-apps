---
type: story
importance: "Must have"
---

# Add a skill or a file

As a person using VOS, I want to add a skill, or a file to a skill, so that agents can be given more.

## Acceptance criteria

- A new skill needs a name and may have a description; it can't be added until the name is given and valid.
- A name is valid at up to 64 characters, starting with a letter or digit, using only letters, digits, `.`, `_` and `-`. Otherwise the person is told the rule in one sentence, with an example, while they type, next to what they typed.
- A name another skill has is refused in the same way, naming the clash.
- A description over 1,000 characters is refused in the same way, saying how long it is.
- An added skill has a SKILL.md with its name and, when given, its description saved so that no character typed can add a field or a tag. It is then open, and in the list even if a search or tag would have hidden it (the search and tag are cleared).
- A new file needs a path inside the skill. A path that is absolute, uses `..`, is `SKILL.md`, is over 500 characters or is already in the skill is refused in one sentence beside it, with an example.
- An added file opens ready to write in.
- Text longer than the space for it stays within that space; nothing widens.

## Related

- Design: [Skills](../designs/001-skills.md)
