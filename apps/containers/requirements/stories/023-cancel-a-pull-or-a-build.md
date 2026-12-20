---
type: story
importance: "Could have"
---

# Cancel a pull or a build

As a person who started a long pull or build by mistake, I want to cancel it, so that I do not wait it out.

## Acceptance criteria

- A pull or a build in progress can be cancelled.
- Cancelling stops the work, keeps what Docker already holds, and the person is told it was cancelled.
- A cancelled build records no failure on its recipe.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Browse and pull images](012-browse-and-pull-images.md)
- Story: [Build images from recipes](014-build-from-recipes.md)
