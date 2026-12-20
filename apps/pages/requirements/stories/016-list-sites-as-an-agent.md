---
type: story
importance: "Must have"
---

# List sites as an agent

As an agent, I want to list the sites and the server's state, so that I know what is served before I change it.

## Acceptance criteria

- The result has the server (its state, the port for hostnames and any problem) and the sites in order of name.
- Each site has its name, folder, port (0 for none), hostnames, whether it is on, and a problem when it is on but its
  folder is missing.
- Listing changes nothing, and doesn't fail because Docker doesn't answer: that is the server's problem.
- The server's state is one of absent, running, restarting or stopped.

## Related

- Design: [Pages API](../designs/002-pages-api.md)
- Decision: [Agents list, add and remove sites, nothing more](../decisions/001-agents-list-add-and-remove.md)
