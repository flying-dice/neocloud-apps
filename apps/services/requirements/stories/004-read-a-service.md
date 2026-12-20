---
type: story
importance: "Must have"
---

# Read a service

As a person checking a service, I want to see its state, its settings and exactly what it runs, so that I can trust what the machine will do.

## Acceptance criteria

- The person can read the service's name, its state in words with the manager's detail, whether it starts automatically, what happens when it stops on its own, and its description.
- The person can read what it runs: the program, its arguments (each one whole, even with spaces in it), the working directory, the environment's variable names, the account it runs as and the file that defines it.
- The environment's values are never shown, because they can hold passwords and keys; the person is told why.
- A setting the manager can't keep at all reads "Not Supported"; one it keeps but didn't report reads "Not Available"; an empty description, no arguments or no environment reads "None".
- The person can copy any of the definition's values.
- With no service open, the person is told how to open one.

## Related

- Design: [Services](../designs/001-services.md)
- Decision: [Environment values are never shown](../decisions/002-environment-names-only.md)
