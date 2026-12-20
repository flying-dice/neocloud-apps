---
type: decision
decided_on: 2026-12-20
---

# Names and addresses have one spelling

A name is kept in lower case, without a trailing dot. An address is kept in one spelling: IPv4 with no leading zeros
(a part such as 001 is refused, not read as octal), IPv6 in its shortest lower-case form. Two spellings of one address
are one address, so a repeat is caught however it is typed.

## Rationale

DNS names are case-insensitive and a trailing dot only marks a fully qualified name, so storing one spelling makes a
repeat detectable and the sort stable. Leading zeros in IPv4 are read as octal by some tools and as decimal by others;
refusing them avoids a name that answers with an address the person didn't mean. Carried over from the app's earlier
vault.

## Related

- Story: [Add a name](../stories/004-add-a-name.md)
- Story: [Add a name as an agent](../stories/012-add-a-name-as-an-agent.md)
