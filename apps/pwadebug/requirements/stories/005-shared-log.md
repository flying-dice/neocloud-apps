---
type: story
importance: "Must have"
---

# Read what happened on the device

As someone testing on a phone, I want every page to write what it saw to the node, so that I (or an agent working with me) can read it from a computer without screenshots.

## Acceptance criteria

- Every page of PWA Debug and every variant writes events to the app's log on the node: loading, size and viewport changes, focus, visibility, colour changes and snapshots, each with the time, the page or variant, and a session id for that page load.
- The Log screen lists the newest entries first, grouped by session, refreshes on demand, and can clear the log after confirmation.
- `GET api/log` returns the newest 500 entries as JSON; `POST api/log` adds entries (same-origin requests with the app's header only); `DELETE api/log` clears it.
- The log keeps the newest 5,000 entries.
