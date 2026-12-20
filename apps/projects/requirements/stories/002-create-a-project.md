---
type: story
importance: "Must have"
---

# Create a project

As a person with a new piece of work, I want to start a project with a name and a short key, so that its issues and
pages live together.

## Acceptance criteria

- Starting a project asks only for a name and a key. The colour it will get is shown before it is made, and is never
  chosen.
- The key is suggested from the name (WEB for Website, HL for Home Lab) until the person types their own. What they type
  becomes capitals and stops at five characters.
- The project can't be made until the name has 1 to 60 characters and the key is two to five letters or digits, a letter
  first, used by no other project. The person can read which rule is unmet, in one sentence: "A key is two to five
  letters or digits, a letter first, like WEB." or "Another project has the key WEB."
- Once made, the new project is open and ready for its first issue.
- Colours come from a fixed rotation (blue, purple, orange, green, pink, teal, indigo, red), and deleting a project never
  makes the next one repeat a colour early.
- Leaving with a name or key typed asks first ([Keep or discard unsaved changes](014-keep-or-discard-changes.md)).

## Related

- Design: [Projects](../designs/001-projects.md)
- Decision: [Typing stops at a limit](../decisions/003-typing-stops-at-the-limit.md)
