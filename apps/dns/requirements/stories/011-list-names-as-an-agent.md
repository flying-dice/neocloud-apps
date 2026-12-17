---
type: story
importance: "Must have"
---

# List names as an agent

As an agent, I want to list the names the server answers for and the state of the server, so that I can check the network before I change it.

## Acceptance criteria

- The list returns the server (enabled, state, port, any problem), the upstream servers and every record (name, address, subdomains), sorted by name then address.
- State is one of running, stopped, restarting, absent.
- The operation changes nothing.
