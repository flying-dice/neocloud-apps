---
type: story
importance: "Should have"
---

# Know when the keychain is waiting

As a person, I want to see that the keychain is waiting for me, so that I answer its prompt instead of thinking the app
froze.

## Acceptance criteria

- Showing a password, adding an item and deleting one each show, within a tenth of a second, that the keychain is
  working on it and may ask the person to allow it.
- What started the request can't be started again until the keychain answers; while an item is being added, nothing
  about it can be changed or abandoned.
- When the keychain refuses, everything the person typed is back as it was and the refusal is told beside what it is
  about.
- An answer that arrives after the person hid the password, left the item or left the app changes nothing.

## Related

- [Show a password](004-show-a-password.md)
- [Add an item](006-add-an-item.md)
- [Delete an item](009-delete-an-item.md)
