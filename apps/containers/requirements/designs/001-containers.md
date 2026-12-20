---
type: design
---

# Containers

## How it was designed

The design is the SwiftUI prototype in [`../prototype/`](../prototype/) (`project.yml`, `Sources/`), for iPhone and
iPad on iOS 18.6, in the house style ([style guide](../../../../packages/shell/STYLE-GUIDE.md)). It was built from the
stories in this vault, not from the app's current web UI or backend, and replaces the earlier Liquid Glass prototype,
which was redesigned rather than copied. Every image here is captured from the prototype on the simulator by `bun run
spec:extract`: the dark baselines (with their specs) into `../prototype/spec/<device>/`, and every same screen in light
(`--appearance light`, PNGs only) into `../prototype/screens/light/<device>/`.

What the evidence is worth: **Measured** claims come from the prototype's self-test (`-selftest`), the spec capture, or
an XCUITest run against iOS 18.6 Files on the simulator; **Judgement** claims are reasoned and untested. Two
independent reviews (a senior UX designer) have been run; their findings and what was done are under
[Independent review](#independent-review). Dynamic Type, VoiceOver and a
hardware keyboard were not tested.

## Discover

- **Who:** a NeoCloud user running services on their node's Docker, often from a phone, away from a terminal; and
  agents that answer questions and restart services ([Containers API](002-containers-api.md)).
- **What they need:** what is running, at a glance (001); why something misbehaves (003, 004, 019); to fix it in a step
  or two (005, 006, 008, 010); to keep the host tidy (012 to 016); to know when Docker itself is the problem (017, 018).
- **Context:** iPhone and iPad, portrait and landscape, touch first, light and dark; Docker changed by others at the
  same time (020); a node whose provider may allow less than all of Docker (025).
- **Nearest iOS 18 app: Files** ([decision 001](../decisions/001-files-is-the-model.md)). Measured on the iOS 18.6
  iPhone simulator (XCUITest snapshot of `com.apple.DocumentsApp`): Browse lists its places as white rows in rounded
  groups with a symbol, a name and a chevron (Locations, Tags); its ⋯ menu holds exactly Scan Documents, Connect to
  Server and Edit; Connect to Server is a sheet with Cancel, the title and Connect (unavailable until filled), one row
  with its label inline ("Server", placeholder "example.com"), focused with the keyboard up on opening.
- **Patterns** (`packages/docs/src/patterns/`): Lists (places and items), Detail (the cards), Menus (⋯ and touch and
  hold), RowActions (swipe), Search, Modals (sheets, confirmations, alerts), SplitView (iPad).

## Define

Principles:

1. **State first.** A container's state is the first thing read about it, by shape as well as colour.
2. **One step for the everyday.** Start, stop, restart, read logs: one step, nothing asked.
3. **Ask before destroying, with the choices in the question.**
4. **Docker's own words.** A refusal is shown as Docker said it, and can be copied.
5. **Belongs beside Chats and Assistants.** The same bar, search, places, cards and forms.

Success criteria, with what was measured:

| Criterion | Story / NFR | Result |
| --- | --- | --- |
| Five states told apart without colour | 001, NFR | Measured: five symbols (play, circling arrow, pause, stop square, empty circle); self-test "001 five states" PASS |
| Natural name order | 001 | Measured: self-test PASS (web-2 before web-10) |
| White symbol on each state tile ≥ 3:1, tile ≥ 3:1 on its ground | NFR | Measured (computed from the fixed colours): running 4.40, restarting 5.28, paused 5.65, stopped 5.99, created 3.26 under white; tiles on white 3.26 to 5.99, on black 3.51 to 6.44. The system green and orange measured 2.2:1 and were replaced |
| Problem text in red readable | 011, NFR | Measured: #FF3B30 on the grouped ground (#F2F2F7) 3.18:1, below 4.5:1 (see Known limits) |
| Targets ≥ 44 pt | NFR | Judgement: system rows, tiles 58 pt tall; the − and ⊕ buttons are 44 pt rows |
| Nothing cut off at 375 pt | NFR | Judgement on the 402 pt iPhone 16 Pro: long names shorten in the middle and read in full on the card |
| Every story's rules | all | Measured: `-selftest` 21 of 21 PASS |
| A prune's result is on screen when it is said | 013, 015, decision 009 | Measured: "Freed 410 MB" at y 807 to 823 pt on the 874 pt iPhone 16 Pro, clear of the 34 pt home-indicator area (it overlapped it before) |
| What the node's Docker doesn't share is said where it is looked for, never failing on a tap | 025, decision 010 | Measured: 9 `limited-*` screens per device; self-test "025" PASS; in their specs every tile, +, ⋯, Edit and Remove that isn’t shared is absent or recorded disabled (the places’ ⋯, Connect to Docker…, stays) |
| The card is Assistants' card | Principle 5, decision 008 | Measured from the specs: the four tiles' frames are equal to Assistants' `card` (x 16, 111, 205, 300 pt, 58 pt tall); the name's line 43 pt in both; field labels 36 pt in |
| Every state a story or a review names has a baseline | all | Measured: 71 screens per device, dark with specs and light as PNGs (see Verify). States that reuse a captured screen's pattern without their own capture are listed under Known limits |

## Develop

**Where the places live.**

| Option | For | Against | Verdict |
| --- | --- | --- | --- |
| Places one step back, as Files (built) | Files' Browse; Chats' Filters; rule 19 on iPad | One more step to a stack on iPhone | Chosen |
| A segmented switch (Containers, Images…) over the list | One tap | Not iOS 18's way for places; no room for stacks | Rejected (reasoned) |

**Starting and stopping from the list** ([decision 004](../decisions/004-start-stop-from-the-list.md)).

| Option | For | Against | Verdict |
| --- | --- | --- | --- |
| Leading swipe (full swipe acts) and touch and hold (built) | Mail and Files act on items this way; works at every width | Not visible at rest | Chosen; the card's first tile shows it too |
| A switch in each row (the earlier design) | Visible | A switch is a setting, not an action; dropped on narrow widths | Rejected |

**A container's page** ([decision 008](../decisions/008-container-card.md)).

| Option | For | Against | Verdict |
| --- | --- | --- | --- |
| A card: header, four action tiles, grouped "label over value" rows (built) | Same as Assistants' card; actions where the eye lands | Long page for a big container | Chosen |
| Logs and Details as tabs (the earlier design) | Logs one tap away | Tabs aren't in the house style; halves the phone | Rejected; logs are a page ([decision 006](../decisions/006-logs-page.md)) |

**Failures** ([decision 003](../decisions/003-failures-are-alerts.md)).

| Option | For | Against | Verdict |
| --- | --- | --- | --- |
| Alert: what was done, Docker's words, Copy and OK (built) | Rule 18; must be dismissed; can be copied | Covers the screen | Chosen |
| Banner at the top (the earlier design) | Stays visible | No banners in the house style | Rejected |

**Removing** ([decision 005](../decisions/005-remove-asks.md)): a confirmation whose buttons are the choices (built),
against a sheet of switches (the earlier design, rejected: three steps to say one thing).

**A stack's +** ([decision 002](../decisions/002-places.md)).

| Option | For | Against | Verdict |
| --- | --- | --- | --- |
| No + in a stack; its ⋯ keeps the stack's actions (built) | A place's primary action adds to it (rules 4, 20); nothing can join a Compose project here | On iPad the item bar holds only expand | Chosen |
| + that switches to All Containers, then New Container | One tap from a stack | A button that moves the person before acting; not what + means in iOS 18 | Rejected (reasoned) |
| + opening New Container in place (the first round) | — | The new container isn't in the list the person is looking at (story 007) | Rejected by review |

**Telling a result** ([decision 009](../decisions/009-results-where-they-happen.md)).

| Option | For | Against | Verdict |
| --- | --- | --- | --- |
| The foot of the list says what went, and the list scrolls it into view (built) | Rule 18; the house's list foot; always on screen | Moves the list to its end | Chosen |
| The foot of the list, where it falls (the second round) | — | Below the fold or under the home indicator (review) | Rejected by review |
| A grey note under the search field, until the person leaves | Always in view; iOS 18 Files' Recently Deleted has one (measured) | A new house pattern | Proposed to the product owner, not built |
| An alert with OK (the first round) | — | A success the person asked for, dismissed by a tap, is a toast under rule 18 | Rejected by review |

**What the node's Docker doesn't share** ([decision 010](../decisions/010-what-isnt-shared.md)).

| Option | For | Against | Verdict |
| --- | --- | --- | --- |
| Not offered where it acts (no +, swipe, hold menu or ⋯); dimmed tiles with one line why on a card; "Not Shared" on the place and its panel (built) | Files leaves New Folder out of Recently Deleted's ⋯ (measured); the reason sits where the person looks | Two treatments (hidden, dimmed) to learn | Chosen |
| Everything offered; an alert when Docker refuses | One code path | A failure the app could prevent; rule 18 | Rejected (reasoned) |
| Hide the unshared places | Shorter places list | The person can't tell why Images is missing | Rejected (reasoned) |

**Recipes as their own place** ([decision 002](../decisions/002-places.md)): built; against recipes inside Images
(the earlier design), rejected so the app's own data can't be mistaken for Docker's.

## The design

Light, iPhone 16 Pro: the list, the places, a container, its logs.

<img src="../prototype/screens/light/iphone-16-pro/list.png" width="200" alt="All Containers: each container's state tile, name, image and how long, the count at the foot"> <img src="../prototype/screens/light/iphone-16-pro/places.png" width="200" alt="The places: All Containers, the stacks, then Images, Volumes, Networks and Recipes with counts, and the Docker in use at the foot"> <img src="../prototype/screens/light/iphone-16-pro/container.png" width="200" alt="notes-db's card: its state, name and status, the stop, restart, logs and duplicate tiles, then its settings"> <img src="../prototype/screens/light/iphone-16-pro/logs.png" width="200" alt="notes-db's logs in a fixed-width face">

Dark, from the spec: a failure, the new container's problems, Images while pulling, a failed recipe.

<img src="../prototype/spec/iphone-16-pro/failure.png" width="200" alt="Couldn't Start object-store, Docker's words, Copy and OK"> <img src="../prototype/spec/iphone-16-pro/new-invalid.png" width="200" alt="New Container with a bad name and clashing ports, each problem in red under its group"> <img src="../prototype/spec/iphone-16-pro/pulling.png" width="200" alt="Images with Pulling postgres:17.2 at 42% and Cancel first"> <img src="../prototype/spec/iphone-16-pro/recipe.png" width="200" alt="atlas-indexer:1.7's card with why its last build failed">

Dark, from the spec: the leading swipe, touch and hold, a container changing, the prune's result scrolled into view.

<img src="../prototype/spec/iphone-16-pro/swipe.png" width="200" alt="A leading swipe on redis-dev shows Start"> <img src="../prototype/spec/iphone-16-pro/hold.png" width="200" alt="Touch and hold on redis-dev: Start, Restart (dimmed), Duplicate, Remove…"> <img src="../prototype/spec/iphone-16-pro/busy-list.png" width="200" alt="redis-dev's tile spinning, Starting…"> <img src="../prototype/spec/iphone-16-pro/pruned-images.png" width="200" alt="Images without the dangling ones, scrolled to the foot: 10 images, 2.7 GB over Freed 410 MB, above the home indicator">

Dark, from the spec: a node whose Docker lists and inspects containers only (story 025, decision 010): the places, a
place it doesn't share, a container's card, a stack stopped part-way.

<img src="../prototype/spec/iphone-16-pro/limited-places.png" width="200" alt="The places with Not Shared beside Images, Volumes and Networks, and a sentence at the foot saying what this node's Docker doesn't share"> <img src="../prototype/spec/iphone-16-pro/limited-images.png" width="200" alt="Images Aren't Shared under the disc glyph, no search, no + and no ⋯"> <img src="../prototype/spec/iphone-16-pro/limited-container.png" width="200" alt="notes-db's card with its four tiles dimmed and one grey line saying starting and stopping, logs and changes aren't shared; no Edit"> <img src="../prototype/spec/iphone-16-pro/stack-failure.png" width="200" alt="Couldn't Start app-gateway: starting web stopped there, cache started first, then Docker's words">

iPad (7th generation), light: the item beside the list, and a stack with no + in the item's bar.

<img src="../prototype/screens/light/ipad-7th-generation/container.png" width="400" alt="iPad: the list beside notes-db's card, expand at the leading edge and Edit and + top right"> <img src="../prototype/screens/light/ipad-7th-generation/stack.png" width="400" alt="iPad: the notes stack's list with its ⋯, No Container Open under the containers' grid, and no +">

What changes per screen, and what never changes:

- **Never changes:** the solid bar with a small centred title (rule 1), search on the page under the bar (rule 3), the
  place's + as the outermost trailing item (iPhone: the list's bar; iPad: the item's bar, rule 20) in every place but
  a stack, which has none (decision 002), places as white
  rows in grey groups (rule 10), items in a plain list with a grey second line (rule 11), no toasts (rule 18).
- **The places** (`places`): All Containers (grid); Stacks (each Compose project, layered squares); Resources
  (Images a disc, Volumes a box, Networks a globe, Recipes a hammer) with counts; the Docker in use at the foot ("Docker 27.4.1 on this node"); ⋯ holds Connect to Docker….
- **A container list** (`list`, `stack`): state tile, name, "image · status", chevron on iPhone; "11 containers,
  5 running" at the foot. A stack's ⋯: Start Stack, Stop Stack, Restart Stack, Remove Stack…, and no + (`stack`,
  `stack-menu`). Leading swipe starts or stops (`swipe`); trailing swipe removes; touch and hold: Start or Stop,
  Restart, Duplicate, Remove… (`hold`). While Docker works on one, its tile spins and its line says "Starting…" or
  "Stopping…" (`busy-list`, `busy`). An empty item panel says "No Container Open" under the containers' grid in every
  place that holds containers.
- **A container's card** (`container`, `container-stopped`, `busy`, `gone`): Assistants' card (decision 008): 64 pt
  state tile, the name in 36 pt regular, "Running · Up 3 hours"; filled tiles stop or start, restart (dimmed unless
  up), logs, duplicate; then image, command, restart, health, stack; Ports,
  Mounts, Networks, Environment (dots until Show Values); Remove Container. Edit top right.
- **Logs** (`logs`, `logs-stopped`, `logs-empty`): plain ground, 12 pt fixed-width, wrapping, newest at the foot;
  "redis-dev is stopped. These are its last lines." above a stopped container's; "No Output", "web-10 hasn’t written
  anything yet." in the middle of the page when it has written nothing.
- **A stack** (`stack-remove`, `stack-failure`): Remove Stack… asks "Remove “notes”?", "This removes its 2 containers
  and its network. Its volumes stay."; a start Docker refuses part-way is the failure alert titled for the container
  ("Couldn’t Start “app-gateway”"), saying where the stack stopped and which started first, then Docker's words (Copy
  copies those only); the rest stay as they were.
- **The container's settings** (`new`, `new-invalid`, `edit`, `duplicate`): Cancel, title, Create or Save; image (with
  a menu of the Docker's images), name; command, entrypoint; Environment, Ports, Mounts, Labels as − / ⊕ rows; Network,
  Restart (Retries for On Failure); Advanced; Start Now. A problem is red text under its group, the field and its label
  red. Edit's footer and its confirmation warn that saving recreates (`edit-recreate`: "Recreate “notes-db”?", Recreate);
  Duplicate's footer says the copy shares volumes. A copy made from a stack opens in All Containers. Docker refusing
  to create is "Couldn’t Create “web”" with Docker's words, Copy and OK over the form, which keeps every value
  (`create-failure`).
- **Images** (`images`, `pulling`, `pull-cancelled`, `pull`, `image`, `image-remove`, `image-in-use`,
  `prune-images`, `pruned-images`, `pull-invalid`): Pull Image refuses an invalid reference in one red sentence under
  the field, with Pull unavailable; the pull in progress first with its percentage and Cancel, and once cancelled the
  row dimmed with "Pull cancelled"; ⋯ Remove Dangling Images… asks how many and about how much, then the foot says
  "Freed 410 MB"; the image's card with Used By, New Container and Remove Image, which asks Remove Anyway naming the
  stopped containers that use it, or, while a running one does, says "Can't Remove" with only OK.
- **Volumes, Networks** (`volume`, `new-volume`, `volume-remove`, `volume-in-use`, `prune-volumes`, `pruned-volumes`,
  `network`, `network-builtin`, `network-in-use`, `new-network-invalid`, `new-network-gateway`): cards; New Volume
  (Name, "Docker makes one up", Driver, Labels); Remove Volume asks, saying its data is deleted, or, in use, says "Can’t
  Remove “notes-data”", naming the containers, with only OK; Remove Network with a running container on it says "Can’t
  Remove “notes_default”", naming it; ⋯ Remove Unused Volumes… names them, then the foot says
  "Removed 2 volumes", scrolled into view; Docker's own networks say "Docker's own network. It can't be removed." instead of Remove. New
  Network marks only the setting at fault (story 011): a bad subnet alone, with "A subnet looks like 10.20.0.0/16."; the
  gateway is judged only against a valid subnet, with its own sentence ("The gateway must lie inside 10.20.0.0/16.").
- **Recipes** (`recipes`, `recipe`, `recipe-building`, `build-cancelled`, `recipe-output`, `recipe-edit`,
  `recipe-discard`, `recipe-remove`, `recipe-invalid`, `recipe-duplicate`): Remove Recipe asks, saying the images it
  built stay; an invalid name or another recipe's is one red sentence under the name, Add unavailable; build (cancel while building, "Building…"), output, new container; "Build cancelled" and the
  output ending "Cancelled." after a cancel, with no failure recorded; why the last build failed; the Dockerfile;
  Remove Recipe. Cancel with unsaved changes asks Discard Changes or Keep Editing.
- **What the node's Docker doesn't share** (`limited-places`, `limited-list`, `limited-hold`, `limited-stack`,
  `limited-container`, `limited-images`, `limited-volumes`, `limited-networks`, `limited-recipe`; decision 010):
  "Not Shared" in place of the count, and the places' foot says what isn't shared; such a place's panel says "Images
  Aren’t Shared" with no search, + or ⋯; the list has no +, no swipe and no hold menu, so a touch and hold opens the
  container as a tap does (`limited-hold`); a stack has no ⋯; a card dims what isn't shared, with one grey line under
  the tiles, and has no Edit or Remove; a recipe stays the person's own, with build and new container dimmed.
- **Docker** (`connect`, `connect-invalid`, `unreachable`, `empty`, `failed`): Connect to Docker as Files' Connect to
  Server; "Can't Reach Docker" with Docker's reason, Try Again and Connect to Another Docker…; "No Containers" with
  New Container; "Containers Didn't Load" when the node doesn't answer.

iPad: three columns as rule 19 (places hidden at rest; the list's sidebar button shows them; the item's expand button
hides the list). The smallest size designed for is the iPhone 16 Pro (402 × 874 pt); a 375 pt phone is a Judgement.

| State | How it reads | Launch argument |
| --- | --- | --- |
| Changing | The state tile spins; the second line says "Starting…" or "Stopping…" | `busy-list` (`-busy 8`), `busy` |
| Refused | Alert, Docker's words, Copy, OK; the container stays as it was | `failure` (tap Start on object-store) |
| Gone while open | "This Container Is Gone", "It was removed outside Containers."; the list is one step back (iPhone) or beside it (iPad) | `gone` (`-gone`) |
| Pruned | The rows go; the foot says "Freed 410 MB" or "Removed 2 volumes", scrolled into view and read by VoiceOver | `pruned-images`, `pruned-volumes` |
| Stopped part-way | Alert naming the container refused, where the stack stopped, what started, Docker's words | `stack-failure` (`-stack-failure`, then Start Stack) |
| Not shared | Dimmed where looked for, with one line why; "Not Shared" places; absent where it would act | `-limited` (`limited-*`) |
| Written nothing | "No Output", "… hasn’t written anything yet." | `logs-empty` |
| Cancelled | "Pull cancelled" on the pull's row; "Build cancelled" on the recipe | `pull-cancelled`, `build-cancelled` |
| Nothing matches | "No Results for “zzz”" | `search-none` |
| Empty Docker | "No Containers", New Container | `-empty` |
| Docker unreachable | "Can't Reach Docker", reason, Try Again, Connect to Another Docker… | `-unreachable` |
| Node didn't answer | "Containers Didn't Load", Try Again | `-failed` |

## Verify

| Check | How | Result |
| --- | --- | --- |
| Story rules | `xcrun simctl launch --console <iPhone> dev.neocloud.containers.prototype -selftest` | Measured: 21 of 21 PASS |
| Every spec screen opens on iPhone 16 Pro and iPad (7th generation), iOS 18.6, dark | `bun run spec:extract` | Measured: 71 of 71 screens on each device, no problems reported, the software keyboard up where a field is focused |
| Light screens | `bun run spec:extract -- --appearance light`, PNGs kept in `screens/light/<device>/` | Measured: 71 of 71 on each device (the 22 new screens and the 2 changed prunes captured in the second round; the other 47 unchanged since the first); the new screens looked at one by one |
| Files hides what a place can't do | XCUITest snapshot of `com.apple.DocumentsApp`, iOS 18.6: ⋯ in On My iPhone and in Recently Deleted | Measured: New Folder present in the first, absent (not dimmed) in the second; Recently Deleted's note under the search field |
| Files is as described | XCUITest on `com.apple.DocumentsApp`, iOS 18.6 | Measured (see Discover) |
| Contrast | Computed from the fixed colours | Measured (see Define) |
| Landscape, Dynamic Type, VoiceOver, hardware keyboard | — | Not tested |

## Independent review

A senior UX designer reviewed the first round (the vault, the prototype and its captures, the style guide).

| Finding | Evidence | Disposition |
| --- | --- | --- |
| A stack's + made a container outside the stack (story 007, rules 4 and 20) | `.stack` routed to New Container | Fixed: no + in a stack; a copy made from a stack opens in All Containers (decision 002) |
| Images and stacks shared a glyph, outline and filled; "No Container Open" showed a stack glyph in a stack | places, image tiles, iPad empty panels | Fixed: Images `opticaldisc`; every container place's empty panel under the grid (decision 002) |
| The card differed from Assistants' (name type, mixed glyphs, grey labels, tile size) | `card` against `container` | Fixed: same type, filled glyphs, primary labels, same frames (decision 008, measured) |
| States stories need had no baseline; the light baselines were a subset | screens.json | Fixed: 16 screens added (swipe, hold, busy, gone, prunes, cancels, building, discard, image refusals, gateway); all 49 in light |
| The prune result as an OK alert was borderline under rule 18 | `Freed 410 MB` alert | Changed: said at the foot of the list (decision 009) |
| New Network marked the gateway with no sentence of its own | `new-network-invalid` | Fixed: the gateway is judged only against a valid subnet; `new-network-gateway` shows its own sentence |

The second round reviewed the fixes above.

| Finding | Evidence | Disposition |
| --- | --- | --- |
| The prune's result sat at the foot of the list, under the home indicator in the baseline, below the fold in a longer list (013, 015, rule 18) | `pruned-images`, `pruned-volumes`, decision 009 | Fixed: the list scrolls the foot into view as the result is said, and VoiceOver reads it (measured 17 pt clear). The suggested note under the search field is iOS 18 Files' (measured) but new to the house: proposed in decision 009, not built |
| Nothing designed what a node whose Docker allows less reads like (025, Must have) | no baseline | Fixed: decision 010 and 9 `limited-*` screens per device (`-limited`, `?scenario=limited`) |
| States the stories name had no capture; the "every state" claim was wrong | screens.json (49) | Fixed: 13 screens added (`logs-empty`, `stack-remove`, `stack-failure`, `create-failure`, `edit-recreate`, `pull-invalid`, `new-volume`, `volume-remove`, `volume-in-use`, `network-in-use`, `recipe-remove`, `recipe-invalid`, `recipe-duplicate`); the claim now says which states reuse a captured pattern (Known limits) |

## Handoff to the web UI

| Part | Element | Pattern | Style guide rules |
| --- | --- | --- | --- |
| App frame, iPad columns | `nc-app`, kit `nc-split-view-controller` (`split-style="tripleColumn"`), an `nc-stack` per column | SplitView | 13, 14, 19, 20 |
| Places | `nc-screen ground="grouped"`, `nc-list` of `nc-section`s, `nc-row` with `symbol`, `value` (count), `accessory="chevron"`; footer text | Lists, SettingsApp | 10, 11 |
| ⋯ menus | `nc-bar-item` with a menu (`nc-action`s) | Menus | 4 |
| Container and resource lists (test ids `container-<id>` as the prototype's rows) | `nc-screen ground="plain"`, `nc-search`, `nc-list` plain, `nc-row` with a leading state tile and `subtitle`; the count at the foot | Lists, Search | 3, 10, 11 |
| State tile | App-local: a rounded square of a fixed colour with a kit symbol (`play.fill`, `arrow.clockwise`, `pause.fill`, `square.fill`, `circle`) | — | 9 |
| Swipe and touch and hold | `nc-row` swipe actions and context menu | RowActions | — |
| Cards | `nc-screen ground="grouped"`, a header (tile, name, status), four action tiles (app-local, from kit atoms), `nc-list` sections of label-over-value rows | Detail, ContactsApp | 10 |
| Logs, build output | `nc-screen ground="plain"`, `nc-content` with fixed-width wrapping text | Detail | 10, 15 |
| Sheets (settings, Pull, New Volume, New Network, recipe, Connect) | kit `nc-sheet` with Cancel and the confirming action in its bar; text fields from the kit | Modals | 16 |
| Confirmations, failures | kit `nc-alert-controller` (action sheet for confirmations; alert with Copy and OK for failures; a stack's part-way failure puts its context before Docker's words, and Copy copies the words only) | Modals | 18 |
| What isn't shared (`?scenario=limited`) | `nc-row` `value` "Not Shared"; the places' footer text; kit empty state for the place's panel; the card's dimmed tiles (disabled natively) and a grey footnote under them, app-local | Lists, Detail | 18 |
| Empty and failed states | kit empty state | Search | — |

Keyboard and assistive technology: every row, tile and menu is a button with the name the prototype gives it (the spec
records them); a state tile is read as its state ("Running"), a busy one as "Changing"; the − and ⊕ buttons name what
they remove or add. The design overrides the shell's search spacing as Chats and Assistants do (style guide open
question).

## Known limits and decisions needed

- Problem text in system red on the grouped ground measures 3.18:1, under the 4.5:1 the index asks for text. iOS 18 uses
  the same red; decide whether the house darkens it.
- Symbols outside the kit's bundled set (shared needs): the expand arrows (as Chats), `opticaldisc` (Images) and
  `arrow.clockwise.circle.fill` (the restart tile). `server.rack`, `archivebox`, `globe`, `hammer.fill`,
  `doc.text.fill`, `plus.square.fill.on.square.fill`, `xmark.circle.fill`, `plus.circle.fill` and the state symbols
  are bundled.
- States with no capture of their own, because they are a captured screen's pattern with other words: a pull Docker
  refuses (012) and an edit Docker refuses, the old container put back (008), are the failure alert (`failure`,
  `create-failure`); removing a network nobody runs on is `volume-remove`'s confirmation; a new volume's or network's
  bad name is `new-network-invalid`'s sentence; the container form's unsaved changes are `recipe-discard`'s question;
  a stack's stop and restart have no failure state of their own designed beyond the alert.
- A touch and hold with nothing to offer opens the container as a tap does (iOS selects the row on release); the web
  must do the same (`limited-hold`).
- On iPad, a place that isn't shared still shows "No Image Open" (or Volume, Network) in the item panel beside its
  "Aren’t Shared" panel (`limited-images`): redundant but not wrong; left as the other places read.
- The places' foot in `limited-places` is a long sentence (seven things not shared); a place's note (decision 009's
  proposal) would let each place say its own part.
- The spec tools have no web step for a swipe: `swipe` names `swipeRight` for the web, which `check.js` doesn't run
  yet (a shared need).
- The tablet's places column squeezes the item in portrait on the iPad (7th generation), as Chats' does.
- What story 008's unshowable settings are is open (index).

## Related

- Story: [Browse containers](../stories/001-browse-containers.md)
- Story: [Find a container](../stories/002-find-a-container.md)
- Story: [Read logs](../stories/003-read-logs.md)
- Story: [Inspect a container](../stories/004-inspect-a-container.md)
- Story: [Start, stop and restart a container](../stories/005-start-stop-restart.md)
- Story: [Manage a stack](../stories/006-manage-a-stack.md)
- Story: [Create a container](../stories/007-create-a-container.md)
- Story: [Edit a container](../stories/008-edit-a-container.md)
- Story: [Duplicate a container](../stories/009-duplicate-a-container.md)
- Story: [Remove a container](../stories/010-remove-a-container.md)
- Story: [Validate the container's settings](../stories/011-validate-the-container-form.md)
- Story: [Browse and pull images](../stories/012-browse-and-pull-images.md)
- Story: [Remove and prune images](../stories/013-remove-and-prune-images.md)
- Story: [Build images from recipes](../stories/014-build-from-recipes.md)
- Story: [Manage volumes](../stories/015-manage-volumes.md)
- Story: [Manage networks](../stories/016-manage-networks.md)
- Story: [Recover when Docker is unreachable](../stories/017-docker-unreachable.md)
- Story: [Choose another Docker](../stories/018-choose-another-docker.md)
- Story: [See why something failed](../stories/019-see-failures.md)
- Story: [Stay current with Docker](../stories/020-stay-current.md)
- Story: [Cancel a pull or a build](../stories/023-cancel-a-pull-or-a-build.md)
- Story: [Use Containers on a NeoCloud node](../stories/025-use-containers-on-neocloud.md)
- Decision: [Files is the model](../decisions/001-files-is-the-model.md)
- Decision: [Containers, stacks and Docker's resources are places](../decisions/002-places.md)
- Decision: [Failures are alerts with Docker's words](../decisions/003-failures-are-alerts.md)
- Decision: [Start and stop from the list by a swipe or a hold](../decisions/004-start-stop-from-the-list.md)
- Decision: [Removing asks, with the choices in the question](../decisions/005-remove-asks.md)
- Decision: [Logs are a page of their own](../decisions/006-logs-page.md)
- Decision: [A container reads as a card](../decisions/008-container-card.md)
- Decision: [Results show where they happened](../decisions/009-results-where-they-happen.md)
- Decision: [What the node's Docker doesn't share](../decisions/010-what-isnt-shared.md)
- Design: [Containers API](002-containers-api.md)
