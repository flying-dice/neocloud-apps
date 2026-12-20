---
type: story
importance: "Must have"
---

# Add a site as an agent

As an agent, I want to publish a folder as a site, so that I can make what I produced readable on the person's network.

## Acceptance criteria

- The agent gives a name, a folder, and optionally a port and hostnames, and is told the site was added, with the
  server's state.
- The site is on from the start.
- Every refusal of [Add a site](004-add-a-site.md) applies, in the same words, as one plain sentence, and nothing is
  added.
- A missing name, a missing folder, or neither port nor hostnames is refused with its own sentence.
- A Docker problem doesn't fail the call; it is in the server's problem.
- The call returns before the server is rebuilt; the site is served once the server's state is running.

## Related

- Story: [Add a site](004-add-a-site.md)
- Design: [Pages API](../designs/002-pages-api.md)
- Decision: [Agents list, add and remove sites, nothing more](../decisions/001-agents-list-add-and-remove.md)
