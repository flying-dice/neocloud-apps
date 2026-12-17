---
type: story
importance: "Must have"
---

# Change a service's settings

As a person tuning a service, I want to change whether it starts automatically, its restart policy and its description, so that it behaves as I want after a restart.

## Acceptance criteria

- Start Automatically is a switch; changing it changes only that setting.
- Restart is chosen from Never, On Failure and Always from a pop-up menu that marks the current choice.
- Description is edited in place: Return saves, leaving the field or choosing another service saves, Escape puts back the saved text, and a Save button appears once the text differs.
- A description over 1,000 characters is refused with a one-sentence reason and the text is kept.
- When the manager cannot change settings the controls are disabled and a footer says “This service manager does not change these settings.”
