---
type: decision
decided_on: 2026-12-20
---

# A password is shown only on request, where it lives

An item's page shows its password as eight dots, whatever its length, with Show beside it. Show asks the keychain then;
while it answers, the row says so; the password then replaces the dots, in a fixed-width face, wrapping on any character,
with Hide. Copy Password appears beneath only while the password is shown.

## Rationale

Reading a password may make the node's keychain ask the person to allow it, so it happens only when the person asks
(story 004), and never while browsing or finding. A fixed count of dots says nothing about the password's length. A
visible Show button is found without knowing Passwords' tap-the-row gesture, and works the same with a keyboard and on
the web. Showing it in the row keeps it beside the account it belongs to.

## Related

- Story: [Show a password](../stories/004-show-a-password.md)
- Story: [Copy a password](../stories/005-copy-a-password.md)
- Story: [Know when the keychain is waiting](../stories/013-know-when-the-keychain-is-waiting.md)
