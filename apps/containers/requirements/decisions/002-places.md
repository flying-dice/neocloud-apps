---
type: decision
decided_on: 2026-12-20
---

# Containers, stacks and Docker's resources are places

The places are, in three groups: All Containers; each Compose stack; and Images, Volumes, Networks and Recipes. Each
row carries its symbol, its name and a count, and no two kinds of place share a glyph: All Containers a grid
(`square.grid.2x2`), a stack layered squares (`square.stack.3d.up`), Images a disc (`opticaldisc`, the disk-image
metaphor), Volumes a box (`archivebox`), Networks a globe, Recipes a hammer. An item's tile and a place's empty panel
use the same glyph as its place; every place that holds containers says "No Container Open" under the grid.

A stack's actions (start, stop, restart, remove) are in the ⋯ menu of its list, and a stack has no +: nothing can be
added to what Compose made, so the place has no primary action (on iPad its item bar then holds only the expand
button). New Container is All Containers' +. Duplicating a container that is in a stack makes a copy outside the
Compose project, so once created the person is taken to All Containers with the copy open (story 007: the new
container is the one in front, in a list that holds it). Recipes are a place of their own, not part of Images.

## Rationale

Stacks are how people think of their containers, so each is a place, as a folder is in Files, and acting on the stack
belongs to its list (style guide rule 4: ⋯ menus hold the rest). A place's primary action adds to that place
(rules 4 and 20); a stack's + would make a container that isn't in the stack (writing Compose is out of scope), so
after Create the person wouldn't see it where they were looking. The other way, a + that switches to All Containers
before opening New Container, was weighed and rejected: a button that moves the person elsewhere before it acts is
not what + means anywhere in iOS 18. Images first shared the stack's layered squares, filled; a fill variant means
the same thing selected or emphasised (SF Symbols), not a different object, so Images has its own glyph. Recipes are the app's own data, not Docker's: kept
apart, a recipe can't be confused with the image it builds, and Images stays Docker's view. The earlier design kept
recipes inside Images.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Browse containers](../stories/001-browse-containers.md)
- Story: [Manage a stack](../stories/006-manage-a-stack.md)
- Story: [Build images from recipes](../stories/014-build-from-recipes.md)
