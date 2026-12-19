---
type: story
importance: "Must have"
---

# Find what colours the system bars

As someone matching the bars around an app to its screen, I want to change each thing iOS might take the colour from and watch which one the bars follow.

## Acceptance criteria

- The Edge Colours screen offers a colour (red, orange, green, blue, grey, white, black) and, with it: set theme-color, set the page background, show bands at the top and bottom edges (fixed, full width, 12 px: the least Safari samples as a solid colour), replace the bands with new elements, remove them, and reset everything.
- A switch hands the bars over: while it is off, the kit stops keeping theme-color, the page background and its own edge strips in step with the screen, so only the tool's changes apply. Leaving the screen turns it back on.
- Every change is written to the shared log with the time, so a screenshot can be matched to what was changed.
