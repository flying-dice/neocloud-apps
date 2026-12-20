---
type: story
importance: "Must have"
---

# Browse the items the node keeps

As a person using NeoCloud, I want to see every password this node keeps for me by what it is for and whose it is, so
that I can find the one I need.

## Acceptance criteria

- Each item is listed once, by its service, with its account beside it.
- Items are in order of service, then account, ignoring case and reading runs of digits as numbers (`host2` before
  `host10`).
- The person can tell how many items there are ("1 item", "8 items").
- No password is shown, or read from the keychain, while the person browses
  ([Show a password](004-show-a-password.md)).
- With no items, the person is told the keychain is empty and can add the first item in one step.
- A service or account too long to fit is shortened visibly, never cut off without a sign, and can be read in full on
  the item itself.

## Related

- [Browse by account](002-browse-by-account.md)
- [Find an item](003-find-an-item.md)
- [Add an item](006-add-an-item.md)
- Decision: [Keychain is designed after iOS 18 Passwords](../decisions/001-nearest-ios-app-is-passwords.md)
- Decision: [Accounts are the places](../decisions/002-accounts-are-the-places.md)
