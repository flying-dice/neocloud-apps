---
type: story
importance: "Should have"
---

# Browse by account

As a person with several accounts, I want to see the items of one account, so that I can check what one login is used
for.

## Acceptance criteria

- The person can choose between all items and each account in use, and sees how many items each holds.
- Choosing an account shows only its items, and the person can tell which account they are looking at.
- Choosing an account that does not hold the open item closes that item.
- Adding or deleting an item updates the counts at once; an account with no items left is no longer offered, and if it
  was chosen the person is back on all items.

## Related

- [Browse the items the node keeps](001-browse-items.md)
- Decision: [Accounts are the places](../decisions/002-accounts-are-the-places.md)
