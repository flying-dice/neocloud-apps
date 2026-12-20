---
type: decision
decided_on: 2026-12-20
---

# The endings come last on a program's page

Terminate and Force Terminate are the last groups on a program's page, each in its own group with what it does written
under it, Force Terminate in red. When neither can be used, both stay, dimmed, in one group with the reason under them.
The question before each is an action sheet on iPhone and a popover from the button on iPad.

## Rationale

| Option | For | Against | Built |
| --- | --- | --- | --- |
| Last, each in its own group (chosen) | iOS 18 Contacts (proven on the simulator) and the docs' Settings pattern: actions after the facts, the destructive one red and last; the person reads what the program is before ending it (story 005) | On iPhone the endings are below the fold for a program with a long command or many children | Yes |
| First, under the program's name, as iPhone Storage puts Offload App and Delete App | Reachable without scrolling | iPhone Storage is not on the simulator to prove it; puts the destructive action before the facts | Yes, then moved |
| One "End" item in the bar opening an action sheet with both | One tap from the top | The explanations and the reason for refusal have nowhere to stay on the page (stories 007, 008, 010); house rule 4 keeps the bar for the screen's primary action | No, reasoned |

## Related

- Decision: [Nearest iOS 18 app](001-nearest-ios-app.md)
- Story: [Ask a program to quit](../stories/007-ask-a-program-to-quit.md)
- Story: [Force a program to stop](../stories/008-force-a-program-to-stop.md)
- Story: [Understand why a program can't be ended](../stories/010-understand-why-a-program-cannot-be-ended.md)
- Design: [Processes](../designs/001-processes.md)
