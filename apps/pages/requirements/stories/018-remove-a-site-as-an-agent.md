---
type: story
importance: "Should have"
---

# Remove a site as an agent

As an agent, I want to unpublish a site by name, so that I can take down what I published.

## Acceptance criteria

- The agent gives a name and is told how many sites were removed, with the server's state.
- Names match exactly; an unknown name is refused with "There is no such site."
- Every site with that exact name is removed.
- The folder is untouched.

## Related

- Story: [Remove a site](007-remove-a-site.md)
- Design: [Pages API](../designs/002-pages-api.md)
- Decision: [Agents list, add and remove sites, nothing more](../decisions/001-agents-list-add-and-remove.md)
