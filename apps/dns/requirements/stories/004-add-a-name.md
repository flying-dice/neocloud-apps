---
type: story
importance: "Must have"
---

# Add a name

As the person who runs my home network, I want to give a machine a name and an address, so that my other machines can reach it by name.

## Acceptance criteria

- The person gives a name and an address and may choose that the name also answers for every name under it; the name can't be added until both are given and neither has a known problem.
- A name is kept in lower case without a trailing dot; an address in one spelling (IPv6 in its shortest form, so fd00:0:0:0:0:0:0:12 and fd00::12 are one address). IPv4 and IPv6 are accepted; an IPv4 part with a leading zero (192.168.001.010) is refused. The same name may be added again with a different address.
- A problem is one sentence that says what to do, for example "Only letters, digits, hyphens and dots, like nas.home." or "Not an IP address. Use one like 192.168.1.10 or fd00::10." It appears once the person has finished with the name or the address, never while they are typing it.
- An address given as the name is answered with a sentence saying it belongs as the address.
- A name already held with the same address is refused with a sentence of its own, and so is a 501st name and address; what was typed is kept.
- Once added, the new name is open in front of the person, even when a search would have hidden it. Nothing else confirms it.
- A name can be added while the server is off or Docker can't be reached; it is kept, and answered once the server runs.

## Related

- Design: [DNS](../designs/001-dns.md)
- Decision: [Names and addresses have one spelling](../decisions/004-names-and-addresses-have-one-spelling.md)
- Decision: [No passing confirmations](../decisions/001-no-passing-confirmations.md)
