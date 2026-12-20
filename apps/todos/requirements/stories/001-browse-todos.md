---
type: story
importance: "Must have"
---

# See what needs doing

As a person using NeoCloud, I want my todos gathered both by when and why they matter and by the lists I keep, with
how many each holds, so that I can see what needs doing without opening every list.

## Acceptance criteria

- Five gatherings are always there, each with how many todos it holds: Today, Scheduled, All, Flagged and Completed.
- Today holds open todos due today or earlier. Scheduled holds open todos with a day, soonest first. All holds every
  open todo. Flagged holds open flagged todos. Completed holds done todos, most recently completed first.
- Each list the person made is there with its colour and how many open todos it holds.
- In one of the person's lists, in All and in Flagged, todos keep the order they were added; Today and Scheduled go by
  day, and todos on the same day keep the order they were added.
- In a gathering, each todo says which list it belongs to; in one of the person's own lists it doesn't need to.
- Each todo shows its day, if it has one, and the start of its notes, if it has any, without being opened.
- The app opens on Today, and the person can always tell which list or gathering they are looking at.
- A list with no todos says so, and says how to add one where adding is possible; Completed with nothing in it says
  nothing has been completed yet.
- With no lists at all, the person is told to add a list to keep todos in, and is offered the way to add one.

## Related

- Design: [Todos](../designs/001-todos.md)
- Decision: [Opens on Today](../decisions/003-opens-on-today.md)
- Decision: [Smart lists are places like any other](../decisions/007-smart-lists-are-places.md)
