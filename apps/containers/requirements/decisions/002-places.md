---
type: decision
decided_on: 2026-12-20
---

# Containers, stacks and Docker's resources are places

The places are, in three groups: All Containers; each Compose stack; and Images, Volumes, Networks and Recipes. Each
row carries its symbol, its name and a count. A stack's actions (start, stop, restart, remove) are in the ⋯ menu of
its list. Recipes are a place of their own, not part of Images.

## Rationale

Stacks are how people think of their containers, so each is a place, as a folder is in Files, and acting on the stack
belongs to its list (style guide rule 4: ⋯ menus hold the rest). Recipes are the app's own data, not Docker's: kept
apart, a recipe can't be confused with the image it builds, and Images stays Docker's view. The earlier design kept
recipes inside Images.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Browse containers](../stories/001-browse-containers.md)
- Story: [Manage a stack](../stories/006-manage-a-stack.md)
- Story: [Build images from recipes](../stories/014-build-from-recipes.md)
