---
type: story
importance: "Must have"
---

# Change a service's settings

As a person tuning a service, I want to change whether it starts automatically, what happens when it stops on its own and its description, so that it behaves as I want after a restart.

## Acceptance criteria

- Turning automatic start on or off changes only that setting.
- When the service stops on its own, the person can choose Never, On Failure or Always restart, seeing which is chosen now.
- The description is changed where it is read; it is kept once the person finishes it or moves on, and a hardware keyboard's Escape puts back the saved text.
- A description over 1,000 characters is refused with one sentence saying why, and the typed text stays.
- A setting the manager can't change can't be changed, and the person is told why.

## Related

- Design: [Services](../designs/001-services.md)
