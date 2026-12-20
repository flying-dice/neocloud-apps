---
type: decision
decided_on: 2026-12-20
---

# Leaving a new item with something typed asks first, as Contacts

Cancel on New Item closes at once when nothing is typed; otherwise an action sheet asks "Are you sure you want to discard
this new item?" with Discard Changes (red) and Keep Editing. While something is typed, the sheet can't be swiped away.

## Rationale

Measured on iOS 18.6: Passwords' New Password closes at once on Cancel and loses what was typed; Contacts' New Contact
asks with exactly this sheet. Story 008 wants the person never to lose typing by accident, so Keychain follows Contacts.

## Related

- Story: [Keep or discard an unsaved item](../stories/008-keep-or-discard-an-unsaved-item.md)
