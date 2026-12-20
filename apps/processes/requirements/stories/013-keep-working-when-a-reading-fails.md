---
type: story
importance: "Must have"
---

# Keep working when a reading fails

As a person with a machine under strain, I want the last good reading to stay when a new one fails, so that I am not
left with nothing.

## Acceptance criteria

- When a reading fails, the person is told the machine couldn't be measured and that the last reading is still shown,
  and can try again.
- The programs, the open program and the machine's summary keep their last good values, and ending is unavailable until
  a reading succeeds.
- The next good reading replaces everything at once and the failure notice goes.
- If no reading has ever succeeded, the person is told why readings are unavailable and can try again.

## Related

- Design: [Processes](../designs/001-processes.md)
