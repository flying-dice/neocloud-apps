---
type: decision
decided_on: 2026-12-20
---

# Items are not edited

An item's page has no Edit. To change a password, the person deletes the item and adds it again.

## Rationale

A password the keychain holds is never replaced from here (story 006), because other apps on the node may depend on it;
renaming a service or account would orphan its password. With nothing to edit, Passwords' Edit mode would hold only
Delete, so Delete Item sits on the page. Whether to offer Change Password later is an open question in the index.

## Related

- Story: [Add an item](../stories/006-add-an-item.md)
- Story: [Delete an item](../stories/009-delete-an-item.md)
