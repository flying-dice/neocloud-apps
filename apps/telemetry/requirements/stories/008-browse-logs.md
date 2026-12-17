---
type: story
importance: "Must have"
---

# Browse logs

As an operator, I want to read what apps and the platform wrote, newest first, so that I can see what the system has been saying.

## Acceptance criteria

- Logs lists logs newest first, including those written outside any call.
- Each row shows severity, the message, the layer, the app and the time.
- The header reads "N Logs", or "X of N Logs" when the level, writer, search or the limit hides some; at most 300 are listed.
- Choosing a log shows its severity as the title (red for Error), message, time, layer, app, trace, step and attributes in name order.
- When nothing was recorded the list says "No Logs"; when search or filters hide everything it says "No Matching Logs" and names the level and text.
