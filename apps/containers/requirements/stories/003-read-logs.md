---
type: story
importance: "Must have"
---

# Read logs

As a person debugging a container, I want to read its recent output, so that I can see why it is misbehaving.

## Acceptance criteria

- The person can read the container's last 200 lines of output, in a fixed-width face, with the newest in view.
- The person can select the output and copy it.
- While the container is running, new lines appear without the person asking, at least every 2 seconds, and the
  newest stays in view unless the person has scrolled back to read.
- A stopped container still shows its last lines, and the person can tell it is stopped.
- A container that has written nothing says so.
- A long line wraps; no line is cut off.

## Related

- Design: [Containers](../designs/001-containers.md)
- Decision: [Logs are a page of their own](../decisions/006-logs-page.md)
