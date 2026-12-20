---
type: decision
decided_on: 2026-12-20
---

# A site is turned on or off from the list by swiping, and in the site by its switch

In the list, a swipe right on a site offers Turn Off (grey) or Turn On (blue), and a full swipe does it in one step; a
swipe left offers Remove (red), which asks first and so has no full swipe. The open site leads with its switch, named
by the site.

## Rationale

A row that both opens a page and holds a switch doesn't exist in iOS 18 Settings: a switch row is not a link. The
options weighed:

| Option | Verdict |
| --- | --- |
| A switch in every row, the row opening nothing (Settings' switch rows) | Rejected: the site's page (addresses, folder, edit, remove) would need a second control. |
| A switch and a ⓘ in each row (Wi-Fi's networks have ⓘ, not a switch) | Rejected: no iOS 18 row has both; two targets in a 44 pt row. |
| Rows open the site; swipe actions for on/off and remove; the switch in the site | Chosen: one tap to the site, one swipe to switch, and the switch is always one tap away on iPad, where the site sits beside the list. Built and captured. |

Swipe actions are how iOS 18 acts on a row without opening it (Mail, Reminders); the shell has them (`nc-action
swipe`). Judgement: discoverability of a swipe is lower than a visible switch; the open site's switch covers anyone who
doesn't know it.

How the actions look:

- **Words, not symbols.** An action with a symbol shows only the symbol (**Measured** on iOS 18.6: the first build's
  "Turn Off" with a circle symbol showed a lone white circle on grey; the kit documents the same), and no symbol says
  "turn off" or "remove" without words. Reminders' Details and Delete are words too.
- **Colours.** Turn On blue, as Mail's Unread (an action that adds), Turn Off the actions' default grey (one that takes
  away, undone as easily), Remove red. Each is named in words, so the colour never stands alone.
- **No full swipe for Remove.** Remove asks first (story 007), so a full swipe would only open the question while the
  row looked gone. Turn On and Turn Off ask nothing (story 006), so their full swipe does it.
- **Remove is red without the destructive role.** SwiftUI's destructive role animates the row away the moment it's
  tapped, before the question is answered; the prototype tints it red instead.
- While a change is made, the actions are unavailable on every row, as Add Site is (story 006).

What was captured (`prototype/spec/<device>/`, both devices, light baselines in `prototype/screens/`):

| Spec id | What it shows |
| --- | --- |
| `swipe-off` | Blog swiped right: Turn Off |
| `swipe-on` | Photos (off) swiped right: Turn On |
| `swipe-remove` | Blog swiped left: Remove |
| `changing` | Turn Off tapped on Blog's open swipe (the same end as a full swipe): Blog's row turning off |
| `changing-site` | Blog's switch turned off in the open site |

**Measured** on iOS 18.6: XCUITest's swipe on a row is read as a tap as often as not (a swipe right on Photos opened
Turn On; the same on Blog opened Blog, and a swipe left on Blog opened Blog), so the swipe screens open a row's actions
with the launch argument `-swipe <id> <leading|trailing>`, which drives the list's own swipe machinery (UIKit's
private swipe-actions module, prototype only; `Sources/SwipeCapture.swift`). The actions it opens are the ones
SwiftUI's `.swipeActions` gave the row, at the size and place iOS draws them.

The full swipe itself (the row sliding all the way and the action running) is a gesture, not a state: XCUITest can't
drive it and the simulator's touch control needs the person's approval, which wasn't available in this round. Its end
is the same as tapping the action, which `changing` shows.

## Related

- Story: [Turn a site on or off](../stories/006-turn-a-site-on-or-off.md)
- Story: [Remove a site](../stories/007-remove-a-site.md)
- Decision: [A site that is changing says so in its own row](006-a-changing-site-says-so-in-its-row.md)
- Design: [Pages](../designs/001-pages.md)
