---
type: story
importance: "Must have"
---

# Validate the container's settings

As a person filling in a container's settings, I want to be told exactly what is wrong, beside where it is wrong, so
that I can fix it first time.

## Acceptance criteria

- The image is required; it is at most 512 characters and is a valid reference.
- A name starts with a letter or digit, uses letters, digits, “.”, “_” and “-”, and has at least 2 characters; the
  message says all of that. A name already in use is named.
- Command and entrypoint are split as a shell would; an unclosed quote and a NUL character are refused.
- Variable and label names are not empty and contain no “=” or space.
- A container port is 1 to 65535; a host port is 1 to 65535 or empty; a host address is an IPv4 or IPv6 address; the
  same host port twice (same protocol) is refused.
- A folder and a mount's target are whole paths; a volume name follows the name rule; two mounts at one target are
  refused.
- A network is required, the restart policy is one of four, retries (asked, and checked, only for on-failure) is a whole
  number or empty, and the working folder is absolute.
- Each problem is one sentence, beside the setting at fault, and a repeated setting is named by its place among those
  filled ("Port 2 of 3: …").
- Only the setting at fault is marked as wrong; the others beside it are not.
- An empty required setting is not reported as a problem; it only keeps the container from being created.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [Create a container](007-create-a-container.md)
