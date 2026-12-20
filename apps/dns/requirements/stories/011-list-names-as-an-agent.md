---
type: story
importance: "Must have"
---

# List names as an agent

As an agent, I want to list the names the server answers for and the state of the server, so that I can check the network before I change it.

## Acceptance criteria

- The answer holds the server (whether it is wanted on, its state, its port, any problem in Docker's words), the upstream servers and every name and address (with whether it answers for every name under it), sorted by name then address.
- The state is one of running, stopped, restarting, absent.
- Listing changes nothing.

## Related

- Design: [DNS API](../designs/002-dns-api.md)
