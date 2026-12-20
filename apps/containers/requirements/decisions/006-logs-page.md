---
type: decision
decided_on: 2026-12-20
---

# Logs are a page of their own

A container's logs open from its page as a page of their own: plain ground, edge to edge, fixed-width text that wraps,
newest at the bottom. A recipe's build output is the same kind of page.

## Rationale

Logs are a page of text (style guide rule 10: white, plain), and reading them needs the whole width. The earlier design
had Logs and Details as tabs of one inspector; on a phone that halves what fits, and tabs aren't in the house style.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Read logs](../stories/003-read-logs.md)
