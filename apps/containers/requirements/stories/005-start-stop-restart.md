---
type: story
importance: "Must have"
---

# Start, stop and restart a container

As a person running containers, I want to start, stop or restart a container in one step, so that I can fix or pause a
service quickly.

## Acceptance criteria

- Starting a stopped container, or stopping a running one, takes one step and asks nothing first, whether the person
  is looking at the list of containers or at the container itself.
- Restarting a running container takes one step; restarting is not offered for a container that isn't running.
- While Docker works on a container, the person can still tell which container it is and see that it is changing, and
  the other containers stay usable.
- A start Docker refuses (a host port already in use, for example) leaves the container stopped, and the person can
  read Docker's words ([See why something failed](019-see-failures.md)).
- Starting a paused container resumes it. A restarting container counts as running, and can be stopped.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [Start and stop from the list by a swipe or a hold](../decisions/004-start-stop-from-the-list.md)
