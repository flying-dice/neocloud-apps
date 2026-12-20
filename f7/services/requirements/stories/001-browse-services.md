---
type: story
importance: "Must have"
---

# Browse services

As a person running this machine, I want to see every background service the machine has, including ones other programs registered, so that I can tell what is running without opening each.

## Acceptance criteria

- Each service is a row with a state-coloured tile, its name, its state in words, up to two lines of description and a line with the manager's state detail and whether it starts automatically.
- Rows are in natural name order (`svc2` before `svc10`), case-insensitive.
- The line above the list reads “N running of M” (starting counts as running) for All Services and Start Automatically, and “N services” for a state filter; with nothing to show it reads “No services”.
- Services registered by other programs appear as well as ones registered here.
- The open service stays highlighted in the list and its filter stays highlighted in the sidebar.
