---
type: story
importance: "Must have"
---

# Browse and pull images

As a person running Docker, I want to see the images on the host and pull another, so that I have what I need to run.

## Acceptance criteria

- The person can see each image with its name (or that it is a dangling image), its size, its age and how many
  containers use it.
- The person can pull an image by its reference; an empty or invalid reference is refused, in one sentence, before
  anything starts.
- While an image is pulling, the person can tell which image and how far along it is, as a percentage, and the same
  image can't be pulled twice at once.
- A pull Docker refuses (no access, no such image) gives Docker's words.
- From an image, the person can create a container with that image already chosen, or remove the image.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Cancel a pull or a build](023-cancel-a-pull-or-a-build.md)
