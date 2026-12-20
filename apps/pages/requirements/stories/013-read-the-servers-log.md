---
type: story
importance: "Should have"
---

# Read the server's log

As a person using NeoCloud, I want to read the end of the server's log, so that I can see whether anyone is reaching a
site and why a request failed.

## Acceptance criteria

- The person can read the end of the server's log, line for line as the server wrote it, and select and copy it.
- While the server runs, new lines appear by themselves within about five seconds.
- With no server, the person is told it has no container and writes there once a site is on.
- When reading the log fails, the person is told and can try again, and the last text read stays.
- When Docker doesn't answer, the person is told so and can go to where they choose the Docker.

## Related

- Story: [Choose which Docker](012-choose-which-docker.md)
- Decision: [On iPad, Log and Settings open beside the list](../decisions/007-log-and-settings-open-beside-the-list.md)
- Design: [Pages](../designs/001-pages.md)
