---
type: decision
decided_on: 2026-12-20
---

# Accounts are the places

The places column holds All Items and then each account in use, with its count and a chevron (STYLE-GUIDE rule 11). Choosing one narrows the list.

## Rationale

Passwords groups its places by kind (passkeys, codes, Wi-Fi), which Keychain doesn't have: every item is a service and an
account. People with several logins (an admin account on many hosts, a bot's token on several registries) ask "what is
this account used for?" (story 002), so the account is the useful grouping. It keeps the house's three columns on iPad
(STYLE-GUIDE rule 19) and Contacts' and Passwords' iPhone shape: the list first, the places one step back.

## Related

- Story: [Browse by account](../stories/002-browse-by-account.md)
- Design: [Keychain](../designs/001-keychain.md)
