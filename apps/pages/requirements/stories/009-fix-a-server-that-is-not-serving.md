---
type: story
importance: "Must have"
---

# Fix a server that is not serving

As a person using NeoCloud, I want to be told when my sites should be served but are not, so that I can get them back
without understanding Docker.

## Acceptance criteria

- When sites should be served and the server is not serving them as configured, the person is told, where they look at
  their sites, that the server is running with older settings, keeps restarting or is not running.
- They can read Docker's own reason when there is one, or a plain one when there isn't ("Its container is gone.", "Its
  container stopped: exited (137).").
- One step rebuilds and starts the server; once it serves as configured, the warning goes.
- While the server is being rebuilt, no other change can be started.
- When Docker doesn't answer, the person is told so and can try again; the sites are kept, and changes made meanwhile are
  applied when Docker answers.
- Nothing warns when no site is meant to be served, or while the server is being rebuilt.

## Related

- Story: [See what the server is doing](001-see-what-the-server-is-doing.md)
- Design: [Pages](../designs/001-pages.md)
- Decision: [The server is one container, rebuilt on every change](../decisions/002-one-server-rebuilt-on-every-change.md)
