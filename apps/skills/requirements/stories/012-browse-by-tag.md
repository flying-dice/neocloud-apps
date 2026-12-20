---
type: story
importance: "Should have"
---

# Browse by tag

As a person with many skills, I want to see the tags in use and choose one, so that I can look at a group of related skills.

## Acceptance criteria

- The person can see every skill at once, or each tag found in any skill's front matter, in name order, each with how many skills carry it.
- Choosing a tag lists only the skills with that tag, and the list is named for the tag.
- A tag is offered only while at least one skill carries it; with no tags in use, no tags are offered.
- Searching narrows within the chosen tag.
- Choosing a tag the open skill doesn't carry closes that skill, so nothing is open outside the list.
- When the last skill carrying the chosen tag is deleted or loses the tag, the list returns to every skill.
- Tags are read from a flow list (`[a, b]`), a block list, or a comma-separated line, ignoring quotes and capital letters.

## Related

- Design: [Skills](../designs/001-skills.md)
- Decision: [Files is the nearest iOS 18 app](../decisions/001-files-is-the-nearest-ios-app.md)
