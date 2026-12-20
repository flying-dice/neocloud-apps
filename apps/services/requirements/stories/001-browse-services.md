---
type: story
importance: "Must have"
---

# Browse services

As a person running this machine, I want to see every background service it has, including ones other programs registered, so that I can tell what is running without opening each.

## Acceptance criteria

- Every service the service manager has is there, whoever registered it, including one the manager couldn't read, which shows its state as Unknown with the manager's reason.
- Each service shows its name, its state in words with the manager's own detail ("Up 3 days", "Exited with code 1 at 02:14"), and the start of its description.
- State is never told by colour alone: the word is always there.
- Services are in natural name order (`worker2` before `worker10`), ignoring case.
- The person can tell how many services are running of how many shown (starting counts as running), or, for a single state, how many there are.
- The open service stays marked among the others, and so does the state the person narrowed to.

## Related

- Design: [Services](../designs/001-services.md)
- Decision: [Nearest iOS 18 app: Settings](../decisions/001-nearest-app-settings.md)
