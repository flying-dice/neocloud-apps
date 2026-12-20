---
type: story
importance: "Should have"
---

# Find an item

As a person with many items, I want to find one by typing part of its name, so that I reach it without scrolling.

## Acceptance criteria

- Typing narrows the items to those whose service or account contains the text, ignoring case and accents, as each
  character is typed.
- Finding works within the chosen account.
- When nothing matches, the person is told so, with the text they typed.
- Clearing the text, or typing only spaces, brings back every item.
- Finding never reads a password.

## Related

- [Browse the items the node keeps](001-browse-items.md)
- [Browse by account](002-browse-by-account.md)
