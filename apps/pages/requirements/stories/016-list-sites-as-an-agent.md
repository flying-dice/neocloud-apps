---
type: story
importance: "Must have"
---

# List sites as an agent

As an agent, I want to list the sites and the server's state, so that I know what is served before I change it.

## Acceptance criteria

- The result has the server (state, shared port, problem) and the sites sorted by name.
- Each site returns name, folder, port (0 means none), hostnames, whether it is on, and a problem when it is on but its folder is missing.
- The operation changes nothing and does not fail because Docker is unreachable; the problem is in the server's problem.
- Server state is one of absent, running, restarting or stopped.
