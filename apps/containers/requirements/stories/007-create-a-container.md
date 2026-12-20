---
type: story
importance: "Must have"
---

# Create a container

As a person who wants to run an image, I want to create a container by filling in its settings, so that I can run
something without a command line.

## Acceptance criteria

- Only the image is required; every other setting is optional. The person can choose an image the Docker already
  holds without typing its name.
- The person can set the name, command, entrypoint, environment variables, ports (host address, host port, container
  port, TCP or UDP), whether every exposed port is published, mounts (a folder or a volume, read-only or not), the
  network, the restart policy (with retries for on-failure), labels, the working folder, the user and the host name.
- The new container starts at once unless the person chooses to only create it.
- Entries left blank are dropped, not reported.
- An image the Docker doesn't hold is pulled first. If the container can't be created and started, nothing is left
  behind.
- When Docker refuses, the person reads "Couldn't create “web”:" and Docker's words, and everything they entered
  stays as it was.
- Environment variable values stay hidden while entering them, until the person asks to see them.
- Once created, the new container is the one in front of the person.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Validate the container's settings](011-validate-the-container-form.md)
