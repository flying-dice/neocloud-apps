---
type: story
importance: "Must have"
---

# Use Containers on a NeoCloud node

As a NeoCloud user, I want to manage the Docker my node's operator allows from the Containers app, on my phone or my
tablet, so that I look after my containers wherever I am.

## Acceptance criteria

- The app opens from the NeoCloud launcher and when installed, with or without a trailing slash on its address, and
  shows the Docker the node's operator allows without asking for a code or unlocking anything.
- What the node's Docker doesn't allow (logs, starting and stopping, images, volumes, networks) is explained where the
  person would look for it, rather than shown as empty or failing.
- The app never reaches a container outside the operator's scope, and never changes the host beyond what the node's
  Docker allows.
- When the node's Docker is missing or refuses the app, the person is told it is unavailable and can try again
  ([Recover when Docker is unreachable](017-docker-unreachable.md)); a failure, a refusal and an empty Docker read
  differently.
- Recipes are the person's own: changes to them are accepted only from the app itself, and removing one never touches
  Docker's images.
- The app works the same on a phone and a tablet, in portrait and landscape, by touch and with a keyboard, in light and
  dark.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [What the node's Docker doesn't share](../decisions/010-what-isnt-shared.md)
- Story: [Build images from recipes](014-build-from-recipes.md)
- Story: [Recover when Docker is unreachable](017-docker-unreachable.md)
