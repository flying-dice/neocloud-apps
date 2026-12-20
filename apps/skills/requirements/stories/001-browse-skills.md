---
type: story
importance: "Must have"
---

# Browse skills

As a person using VOS, I want to see every skill agents can be given, with enough of each to tell them apart, so that I can pick the right one without opening each.

## Acceptance criteria

- Every skill is listed once, in name order, ignoring case.
- For each skill the person can read its name and the start of its description, or tell that it has none.
- The person can tell how many skills are listed.
- A name too long for the space it is given is shortened visibly, never overlapping anything; the whole name can be read once the skill is open.
- The skill that is open can be told apart from the others in the list wherever both are in view.
- Nothing scrolls or scales sideways at any width down to 320 points.
- With no skills, the person learns what a skill is and how to add one.
- After the app reconnects to its node, the list is current without the person doing anything.

## Related

- Design: [Skills](../designs/001-skills.md)
- Decision: [Files is the nearest iOS 18 app](../decisions/001-files-is-the-nearest-ios-app.md)
