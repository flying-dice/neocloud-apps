---
type: decision
decided_on: 2026-12-20
---

# A failure changes the list, not the screen

When the skills don't load, or there are none, only the list's rows change: Skills Didn't Load (or No Skills) stands in
their place on the list's own grey ground, and the bar keeps its title and Add Skill (+), and the search field stays
under the bar. On iPad the rightmost panel keeps its +, with No Skill Open beneath it.

## Rationale

The first design hid the search field and + when loading failed, and the empty list fell to white. The senior UX
review (fix round 1) found that Skills was the only app whose bars and ground changed in this state: Chats and
Assistants keep their search field and compose or + and show the unavailable view on the list's own ground. STYLE-GUIDE
rule 3 puts search under the bar, rule 10 the list on the grey ground, and rule 20 the primary action top right of the
rightmost panel whether an item is open or not. A screen that jumps from grey to white when the last skill is deleted, or
loses its controls while the node is away, reads as a different screen. Typing into search with nothing loaded simply
shows nothing new; Try Again is still the one step back (story 008).

## Related

- Story: [Browse skills](../stories/001-browse-skills.md)
- Story: [Recover from a failure](../stories/008-recover-from-a-failure.md)
- Decision: [Results show where they happen](005-results-show-where-they-happen.md)
- Design: [Skills](../designs/001-skills.md)
