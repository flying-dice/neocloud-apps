---
type: decision
decided_on: 2026-12-20
---

# The person's version of a page wins over an agent's, once they are told

When an agent writes a page the person is editing, the person's text is left as it is. They are told, while they edit,
that an agent changed the page; keeping their changes replaces the agent's version.

## Rationale

Overwriting what someone is typing loses work; merging Markdown silently could produce a page neither wrote. Telling the
person and letting them decide keeps both safe: they can copy what the agent wrote from the project afterwards, or
discard their own changes to read it.

## Related

- Story: [See agents' changes arrive](../stories/021-keep-in-step-with-agents.md)
- Story: [Write a page as an agent](../stories/020-write-a-page-as-an-agent.md)
