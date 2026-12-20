---
type: story
importance: "Must have"
---

# Register a service

As a person adding a background program, I want to register it with the service manager, so that it can run on its own.

## Acceptance criteria

- The person gives a name and a program, and can give arguments (one per line), a description, a working directory, environment variables (NAME=value, one per line), whether it starts automatically, its restart policy and a restart delay in seconds.
- It can't be added until the name and the program both have text.
- The program and the working directory must be full paths (a leading `/` or a drive letter); the name starts with a letter or digit and then uses letters, digits, `.`, `_` or `-` (it becomes part of a file path), is not in use (ignoring case) and is at most 200 characters; the program is at most 4,000 characters, the description at most 1,000, and the delay a whole number of seconds from 0 to 86,400.
- Each problem is told in one sentence beside what it is about, as the person types, and the field it is about is marked.
- A setting the manager doesn't keep (the restart delay, for example) reads "Not Supported" and is not stored.
- Once added, the new service is stopped and open, and any narrowing or search that would hide it is cleared.

## Related

- Design: [Services](../designs/001-services.md)
