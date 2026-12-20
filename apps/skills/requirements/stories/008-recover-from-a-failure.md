---
type: story
importance: "Should have"
---

# Recover from a failure

As a person using VOS, I want to see what went wrong and try again, so that a failure doesn't strand me.

## Acceptance criteria

- If the skills don't load, the person reads why, in plain words, and can try again in one step.
- A save the node refuses keeps every character typed, says why, and lets the person try again or keep editing.
- Saving into a skill that was deleted elsewhere says there is no such skill and does not bring it back.
- A file over 200,000 characters says so while the person types, and can't be saved until it is shorter.
- No message passes by on its own before the person has read it.

## Related

- Design: [Skills](../designs/001-skills.md)
- Decision: [Results show where they happen](../decisions/005-results-show-where-they-happen.md)
