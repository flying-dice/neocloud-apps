---
type: story
importance: "Must have"
---

# Read the page's geometry live

As someone chasing a layout problem in an installed app, I want the numbers the browser reports, as they change, so that I can see what iOS did instead of guessing.

## Acceptance criteria

- The Diagnostics screen lists: display mode and `navigator.standalone`; `innerWidth` × `innerHeight`; the document's client height; the visual viewport's size and offset; the screen's size; the four safe-area insets; the device pixel ratio; light or dark; the orientation; which theme-color applies; the page and body backgrounds; the kit window's height and whether it sees a keyboard; the user agent.
- Each value updates when it changes: on resize, visual viewport changes, orientation and appearance changes, focus, and when the app comes back to the front.
- "Log Snapshot" writes every value to the shared log in one entry.
