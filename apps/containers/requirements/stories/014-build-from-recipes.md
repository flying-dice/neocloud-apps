---
type: story
importance: "Should have"
---

# Build images from recipes

As a person who builds their own images, I want to keep an image name with its Dockerfile and build it again, so that I
can rebuild without hunting for the file.

## Acceptance criteria

- A recipe is an image name and a Dockerfile, kept by the app. The person can add, change, build and remove recipes.
- The name must be a valid image name and not another recipe's; the Dockerfile must not be blank. A blank one only keeps
  the recipe from being saved; an invalid or duplicate name is told in one sentence.
- Closing a recipe with unsaved changes asks before throwing them away; a recipe that can't be saved keeps what was
  typed and says why.
- While a recipe builds, the person can read Docker's output as it comes and tell whether it is still going. One build
  per recipe runs at a time.
- A successful build moves the name to the new image; the previous image stays, unnamed.
- A failed build gives Docker's words and moves nothing; the person can still read why the last build failed.
- Removing a recipe asks first and keeps every image it built.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [Containers, stacks and Docker's resources are places](../decisions/002-places.md)
