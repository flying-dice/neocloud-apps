---
type: decision
decided_on: 2026-12-20
---

# A container reads as a card

A container's page is a card on the grouped ground, as Assistants' (iOS 18 Contacts'), under the house's solid bar: a
header with the container's state, name and status and its four actions (start or stop, restart, logs, duplicate) as
white tiles, then its settings as rounded groups of "label over value" rows, and Remove Container at the foot.

Assistants' card is the house card, and Containers matches it: the name in Contacts' large regular type (36 pt
regular, not bold); the tiles 58 pt tall with 12 pt corners, 8 pt apart, in a row 16 pt in from the window's edges,
each a filled glyph over a lower-case word (`square.fill` or `play.fill`, `arrow.clockwise.circle.fill`,
`doc.text.fill`, `plus.square.fill.on.square.fill`; a recipe's `hammer.fill` or `xmark.circle.fill`,
`doc.text.fill`, `plus.circle.fill`); the groups 16 pt from the edges and 20 pt apart; a field's label in the primary
colour over its value, 10 pt above and below, 20 pt in. Measured on the iPhone 16 Pro spec captures: the four tiles'
frames are the same as in Assistants' `card` capture (x 16, 111, 205, 300 pt; 86 to 87 × 58 pt), the name's line is
43 pt tall in both, and a field's label starts 36 pt from the left in both. Edit is
top right of the bar; the bar draws no title, since the header names the container. Images, volumes, networks and
recipes read the same way, with the actions that apply to them.

## Rationale

Assistants already reads an item this way, and Containers sits beside it on the launcher: the same kind of page for the
same kind of thing. Two differences are deliberate. The header doesn't run a grey gradient up under the bar: the bar stays the
house's one colour (style guide rule 1). With no gradient under them, the tiles are the grouped ground's white
(`secondarySystemGroupedBackground`) with glyphs and words in the accent colour, where Assistants' are translucent with
white glyphs on its gradient; iOS 18 Contacts draws the same tile both ways, by what lies under it. The header also
carries a grey status line under the name ("Running · Up 3 hours"), which a contact doesn't have (principle 1: state
first). The header's actions put the one-step actions (story 005) where the eye lands. The earlier design
was an inspector with Logs and Details tabs.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Inspect a container](../stories/004-inspect-a-container.md)
- Story: [Start, stop and restart a container](../stories/005-start-stop-restart.md)
