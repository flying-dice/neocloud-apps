---
type: story
importance: "Should have"
---

# Find a log

As an operator, I want to search logs by message or app, so that I can find a known line.

## Acceptance criteria

- Typing keeps only logs whose message or app contains the text, ignoring case, within the chosen level and writer.
- When nothing matches, the list says "No Matching Logs".
- Search is cleared when the person switches to Traces.
