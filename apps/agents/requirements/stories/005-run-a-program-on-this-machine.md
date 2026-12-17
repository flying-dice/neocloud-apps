---
type: story
importance: "Must have"
---

# Run a program on this machine

As a person using VOS, I want to use an agent program that is installed on this machine, so that I do not need a server or Docker.

## Acceptance criteria

- The command and the work folder are both required; the folder must be absolute.
- When Save finds that the folder does not exist, the form stays open, keeps what was typed, and a sentence under Work Folder names the folder.
- Saving a folder that exists closes the form.
- A program agent never asks about Docker.
