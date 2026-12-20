---
type: story
importance: "Must have"
---

# Find a service

As a person with many services, I want to find one by its name or description, so that I can reach it without scrolling.

## Acceptance criteria

- Typing narrows the current list to services whose name or description contains the text, ignoring case, as each letter is typed.
- Clearing the text, or typing only spaces, brings back the whole list.
- With no match the person is told so, with the text they searched for, so a typo is visible.
- Searching never changes how many services each state holds.

## Related

- Design: [Services](../designs/001-services.md)
