---
type: story
importance: "Should have"
---

# See each part of the machine

As a person tracking down a bottleneck, I want to look closer at each part of the summary, so that I can see its detail.

## Acceptance criteria

- Processor gives the load of each core.
- Load average gives 1, 5 and 15 minutes, or says the machine didn't report any (Windows has none).
- Memory and swap give used, free and total.
- Disks give used, free and total across all disks.
- Network gives received and sent per second across all interfaces.
- The machine's own details give its name, system, kernel, architecture, processors, uptime, the number of programs
  and which ways of ending a program it offers.

## Related

- Design: [Processes](../designs/001-processes.md)
