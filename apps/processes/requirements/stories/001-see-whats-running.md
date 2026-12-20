---
type: story
importance: "Must have"
---

# See what is running

As a person using this machine, I want to see the programs running on it with how much processor and memory each uses,
so that I can tell what is keeping the machine busy.

## Acceptance criteria

- For each running program the person can read its name, its PID, the user it runs as, its processor use and its memory.
- The busiest programs come first unless the person asks for another order, and the person can tell how many programs
  are running.
- Processor use is a share of one core, so a program using several cores can read above 100%.
- A program whose processor use has not been measured twice yet says so, rather than showing zero, and comes after the
  programs that have a reading.
- Before the first reading arrives, the person can tell the machine is being read; a machine that reports no programs
  says so, in words distinct from a search that matches nothing.
- Memory is given in plain units (B, KB, MB, GB) with at most one decimal.

## Related

- Design: [Processes](../designs/001-processes.md)
- Decision: [Nearest iOS 18 app](../decisions/001-nearest-ios-app.md)
