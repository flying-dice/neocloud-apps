---
type: story
importance: "Must have"
---

# See how busy the machine is

As a person wondering why the machine is slow, I want a summary of its load, so that I can see at a glance whether it is
the processor, memory, swap, disks or network.

## Acceptance criteria

- In one place the person can read, for processor, memory, swap and disks, a figure and how full it is, and the load
  average and network rates.
- Processor use and rates need two readings: until then the person is told they appear after the next refresh, rather
  than shown zero.
- A reading the machine doesn't provide says the machine didn't report it; a rate not yet measured says so.
- The summary refreshes as often as the person chose.

## Related

- Design: [Processes](../designs/001-processes.md)
