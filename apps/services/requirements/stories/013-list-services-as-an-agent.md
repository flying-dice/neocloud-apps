---
type: story
importance: "Must have"
---

# List services as an agent

As an agent helping a person, I want to list the machine's services and their state, so that I can answer questions about what is running.

## Acceptance criteria

- The agent gets the service manager's kind and, for each service, its name, description, state, whether it starts automatically and its program.
- The agent can ask for the services in one state only.
- On a machine with no usable service manager the agent is told so, with the manager's own sentence and no services, as the person is.
- The agent can't start, stop, restart, change, register or unregister anything, and never sees environment values.

## Related

- Design: [Services](../designs/001-services.md)
- Decision: [Environment values are never shown](../decisions/002-environment-names-only.md)
