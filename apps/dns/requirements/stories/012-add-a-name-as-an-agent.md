---
type: story
importance: "Must have"
---

# Add a name as an agent

As an agent, I want to add a name with an address, so that a machine I have just started can be reached by name.

## Acceptance criteria

- Adding takes a name, an address and, optionally, whether to answer for every name under it (no, unless asked). The answer holds the stored name and address and the server's state, including whether the server runs on the current settings and whether Docker can be reached.
- The same rules as for a person apply (story 004): one spelling of the name and address, IPv4 or IPv6, no repeat of a name and address, at most 500; a refusal is a plain sentence naming the problem.
- The name is added even when the server is off; a running server answers for it afterwards.
- A person with the app open sees the new name within 2 seconds, without reloading (story 015).

## Related

- Design: [DNS API](../designs/002-dns-api.md)
- Decision: [Names and addresses have one spelling](../decisions/004-names-and-addresses-have-one-spelling.md)
