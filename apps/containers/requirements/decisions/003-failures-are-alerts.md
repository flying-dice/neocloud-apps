---
type: decision
decided_on: 2026-12-20
---

# Failures are alerts with Docker's words

A refusal from Docker is an alert: its title names what was being done ("Couldn't Start “redis-dev”"), its message is
Docker's words unchanged, and its buttons are Copy (Docker's words to the clipboard) and OK. A problem with what was
typed stays beside the setting in the form, not in an alert. Docker being unreachable is a page of its own, not an
alert.

## Rationale

The style guide has no banners or toasts (rule 18): an alert is how iOS 18 says what the person must know. An alert's
text can't be selected, so Copy is one of its buttons, as iOS offers copying from an alert's actions. The earlier
design used a banner at the top of the window, which the house doesn't have.

## Related

- Design: [Containers](../designs/001-containers.md)
- Story: [See why something failed](../stories/019-see-failures.md)
