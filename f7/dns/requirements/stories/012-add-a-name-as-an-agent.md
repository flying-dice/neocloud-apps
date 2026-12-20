---
type: story
importance: "Must have"
---

# Add a name as an agent

As an agent, I want to add a name with an address, so that a machine I have just started can be reached by name.

## Acceptance criteria

- Add takes a name, an address and, optionally, whether to answer for everything under the name (default no). It returns the stored record and the server's state, including whether the server is current and whether Docker is reachable.
- The same rules as the window apply: normalised name, IPv4 or IPv6 address, no repeat of a name and address, at most 500 records; a refusal is a plain sentence naming the problem.
- The name is added even when the server is off; a running server answers for it afterwards.
- A window that is open shows the new name without a reload.
