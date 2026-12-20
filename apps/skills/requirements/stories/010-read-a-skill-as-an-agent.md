---
type: story
importance: "Must have"
---

# Read a skill as an agent

As an agent, I want a skill's SKILL.md and files by name, so that I can follow it.

## Acceptance criteria

- Asking by name returns the SKILL.md text and every other file's path and text.
- An unknown name returns an error saying there is no skill of that name.
- The operation changes nothing.

## Related

- Design: [Skills API](../designs/002-skills-api.md)
