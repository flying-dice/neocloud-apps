---
type: story
importance: "Must have"
---

# Browse containers

As a person running Docker, I want to see every container, and each Compose stack's containers on their own, with
their state at a glance, so that I know what is running without opening anything.

## Acceptance criteria

- The person can see every container on the Docker in use, or only one Compose stack's.
- Containers are in name order: natural order (`web-2` before `web-10`), ignoring case.
- For each container the person can tell, without opening it, its name, the image it runs, its state and how long it
  has been in that state ("Up 3 hours", "Exited 2 days ago").
- Running, restarting, paused, stopped and never started read as five different states, and can be told apart without
  seeing colour.
- The person can tell how many containers the Docker holds, how many each stack holds, and how many of them are running.
- With no containers, the person is told there are none and can create one from there.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [Files is the model](../decisions/001-files-is-the-model.md)
- Decision: [Containers, stacks and Docker's resources are places](../decisions/002-places.md)
- Story: [Find a container](002-find-a-container.md)
