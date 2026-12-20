---
type: story
importance: "Must have"
---

# Read the output

As a person reading what a command printed, I want output that is readable in colour and that I can scroll back through, so that I can find what a command said.

## Acceptance criteria

- The canvas is black in both the light and the dark appearance. The bars above and below it follow the appearance.
- The last 5,000 lines are kept and can be scrolled back to. Older lines are dropped.
- At the default Text Size, text is the system monospaced font at 13 points on 18-point lines; bold is semibold, and the cursor is a steady block.
- While the person has scrolled back, new output does not move the view and a Latest button returns to the newest line. Typing also returns to it.
- Nothing dims or recolours the output in any state.
