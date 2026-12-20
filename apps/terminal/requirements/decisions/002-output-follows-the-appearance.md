---
type: decision
decided_on: 2026-12-20
---

# The output follows the appearance

The output's ground is the page's own: white in light, black in dark, with the label colour for text and a palette for the 16 standard colours tuned for each, as macOS Terminal's default profile does. It is no longer black in both appearances.

## Rationale

The earlier story kept a black canvas under a light bar in the light appearance: a dark slab in a light app, against the style guide's rule 8 (light and dark follow the system) and unlike any iOS 18 page. macOS Terminal's default profile follows the system appearance since macOS 10.14, so a terminal that does is familiar. The cost is a second palette: each of the 16 colours is chosen per appearance so that it keeps at least 3:1 against its ground (story 003), measured in the design page.

## Related

- Story: [Read the output](../stories/003-read-the-output.md)
- Design: [Terminal](../designs/001-terminal.md)
