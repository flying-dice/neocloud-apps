---
type: story
importance: "Could have"
---

# See the graph of links

As a person keeping notes on VOS, I want to see my notes as a map of their links, so that I can spot clusters and notes nothing links to.

## Acceptance criteria

- The map shows each note as a point and each linked pair as one line, with how many notes and links there are.
- Links to notes that don't exist draw no line.
- Choosing a point opens its note; the note that is open stands out.
- The map is the same each time it is shown for the same notes.
- An empty notebook explains that each note will be a point and each link a line.
- A long title is cut short at its point, and the whole map is in view at once: it never scrolls or scales sideways.

## Related

- Design: [Notebooks](../designs/001-notebooks.md)
- Decision: [The graph is a place](../decisions/005-graph-is-a-place.md)
