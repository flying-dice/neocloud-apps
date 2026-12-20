---
type: design
---

# Containers

## How it was designed

The design is the SwiftUI prototype in [`../prototype/`](../prototype/) (`project.yml`, `Sources/`), for iPhone and
iPad on iOS 18.6, in the house style ([style guide](../../../../packages/shell/STYLE-GUIDE.md)). It was built from the
stories in this vault, not from the app's current web UI or backend, and replaces the earlier Liquid Glass prototype,
which was redesigned rather than copied. Every image here is captured from the prototype on the simulator: the dark
baselines by `bun run spec:extract` into `../prototype/spec/<device>/`, the light ones by `xcrun simctl io` into
`../prototype/screens/`.

What the evidence is worth: **Measured** claims come from the prototype's self-test (`-selftest`), the spec capture, or
an XCUITest run against iOS 18.6 Files on the simulator; **Judgement** claims are reasoned and untested. No
independent review has been run yet (see [Independent review](#independent-review)). Dynamic Type, VoiceOver and a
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
| Every story's rules | all | Measured: `-selftest` 18 of 18 PASS |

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

**Recipes as their own place** ([decision 002](../decisions/002-places.md)): built; against recipes inside Images
(the earlier design), rejected so the app's own data can't be mistaken for Docker's.

## The design

Light, iPhone 16 Pro: the list, the places, a container, its logs.

<img src="../prototype/screens/iphone-list.png" width="200" alt="All Containers: each container's state tile, name, image and how long, the count at the foot"> <img src="../prototype/screens/iphone-places.png" width="200" alt="The places: All Containers, the stacks, then Images, Volumes, Networks and Recipes with counts, and the Docker in use at the foot"> <img src="../prototype/screens/iphone-container.png" width="200" alt="notes-db's card: its state, name and status, the stop, restart, logs and duplicate tiles, then its settings"> <img src="../prototype/screens/iphone-logs.png" width="200" alt="notes-db's logs in a fixed-width face">

Dark, from the spec: a failure, the new container's problems, Images while pulling, a failed recipe.

<img src="../prototype/spec/iphone-16-pro/failure.png" width="200" alt="Couldn't Start object-store, Docker's words, Copy and OK"> <img src="../prototype/spec/iphone-16-pro/new-invalid.png" width="200" alt="New Container with a bad name and clashing ports, each problem in red under its group"> <img src="../prototype/spec/iphone-16-pro/pulling.png" width="200" alt="Images with Pulling postgres:17.2 at 42% and Cancel first"> <img src="../prototype/spec/iphone-16-pro/recipe.png" width="200" alt="atlas-indexer:1.7's card with why its last build failed">

iPad (7th generation), light: the item beside the list, and the places shown.

<img src="../prototype/screens/ipad-container.png" width="400" alt="iPad: the list beside notes-web's card, expand at the leading edge and Edit and + top right"> <img src="../prototype/screens/ipad-places.png" width="400" alt="iPad: the places column, the list and No Container Open">

What changes per screen, and what never changes:

- **Never changes:** the solid bar with a small centred title (rule 1), search on the page under the bar (rule 3), the
  place's + as the outermost trailing item (iPhone: the list's bar; iPad: the item's bar, rule 20), places as white
  rows in grey groups (rule 10), items in a plain list with a grey second line (rule 11), no toasts (rule 18).
- **The places** (`places`): All Containers; Stacks (each Compose project); Resources (Images, Volumes, Networks,
  Recipes) with counts; the Docker in use at the foot ("Docker 27.4.1 on this node"); ⋯ holds Connect to Docker….
- **A container list** (`list`, `stack`): state tile, name, "image · status", chevron on iPhone; "11 containers,
  5 running" at the foot. A stack's ⋯: Start Stack, Stop Stack, Restart Stack, Remove Stack…. Leading swipe starts or
  stops; trailing swipe removes; touch and hold: Start or Stop, Restart, Duplicate, Remove….
- **A container's card** (`container`, `container-stopped`): 64 pt state tile, name, "Running · Up 3 hours"; tiles
  stop or start, restart (dimmed unless up), logs, duplicate; then image, command, restart, health, stack; Ports,
  Mounts, Networks, Environment (dots until Show Values); Remove Container. Edit top right.
- **Logs** (`logs`, `logs-stopped`): plain ground, 12 pt fixed-width, wrapping, newest at the foot; "redis-dev is
  stopped. These are its last lines." above a stopped container's.
- **The container's settings** (`new`, `new-invalid`, `edit`, `duplicate`): Cancel, title, Create or Save; image (with
  a menu of the Docker's images), name; command, entrypoint; Environment, Ports, Mounts, Labels as − / ⊕ rows; Network,
  Restart (Retries for On Failure); Advanced; Start Now. A problem is red text under its group, the field and its label
  red. Edit's footer and its confirmation warn that saving recreates; Duplicate's footer says the copy shares volumes.
- **Images** (`images`, `pulling`, `pull`, `image`): the pull in progress first with its percentage and Cancel; ⋯
  Remove Dangling Images…; the image's card with Used By, New Container and Remove Image.
- **Volumes, Networks** (`volume`, `network`, `network-builtin`, `new-network-invalid`): cards; Docker's own networks
  say "Docker's own network. It can't be removed." instead of Remove.
- **Recipes** (`recipes`, `recipe`, `recipe-output`, `recipe-edit`): build (cancel while building), output, new
  container; why the last build failed; the Dockerfile; Remove Recipe.
- **Docker** (`connect`, `connect-invalid`, `unreachable`, `empty`, `failed`): Connect to Docker as Files' Connect to
  Server; "Can't Reach Docker" with Docker's reason, Try Again and Connect to Another Docker…; "No Containers" with
  New Container; "Containers Didn't Load" when the node doesn't answer.

iPad: three columns as rule 19 (places hidden at rest; the list's sidebar button shows them; the item's expand button
hides the list). The smallest size designed for is the iPhone 16 Pro (402 × 874 pt); a 375 pt phone is a Judgement.

| State | How it reads | Launch argument |
| --- | --- | --- |
| Changing | The state tile spins; the second line says "Starting…" or "Stopping…" | `-busy` |
| Refused | Alert, Docker's words, Copy, OK; the container stays as it was | tap Start on object-store |
| Gone while open | "This Container Is Gone" | (removed outside) |
| Nothing matches | "No Results for “zzz”" | `search-none` |
| Empty Docker | "No Containers", New Container | `-empty` |
| Docker unreachable | "Can't Reach Docker", reason, Try Again, Connect to Another Docker… | `-unreachable` |
| Node didn't answer | "Containers Didn't Load", Try Again | `-failed` |

## Verify

| Check | How | Result |
| --- | --- | --- |
| Story rules | `xcrun simctl launch --console <iPhone> dev.neocloud.containers.prototype -selftest` | Measured: 18 of 18 PASS |
| Every spec screen opens on iPhone 16 Pro and iPad (7th generation), iOS 18.6, dark | `bun run spec:extract` | Measured: 33 of 33 screens on each device, no problems reported, the software keyboard up where a field is focused |
| Light screens | `xcrun simctl io` screenshots, looked at one by one | Measured: list, places, container, logs, stack, images (pulling), recipe, edit, connect, unreachable, failure, remove on iPhone; list, places, container, image, new on iPad |
| Files is as described | XCUITest on `com.apple.DocumentsApp`, iOS 18.6 | Measured (see Discover) |
| Contrast | Computed from the fixed colours | Measured (see Define) |
| Landscape, Dynamic Type, VoiceOver, hardware keyboard | — | Not tested |

## Independent review

Not run: the design agent had no reviewer to spawn in this stage. The review (a read-only reviewer given the vault, the
prototype and the style guide, not this page's conclusions) is the next step before the build.

| Finding | Evidence | Disposition |
| --- | --- | --- |
| — | — | — |

## Handoff to the web UI

| Part | Element | Pattern | Style guide rules |
| --- | --- | --- | --- |
| App frame, iPad columns | `nc-app`, kit `nc-split-view-controller` (`split-style="tripleColumn"`), an `nc-stack` per column | SplitView | 13, 14, 19, 20 |
| Places | `nc-screen ground="grouped"`, `nc-list` of `nc-section`s, `nc-row` with `symbol`, `value` (count), `accessory="chevron"`; footer text | Lists, SettingsApp | 10, 11 |
| ⋯ menus | `nc-bar-item` with a menu (`nc-action`s) | Menus | 4 |
| Container and resource lists | `nc-screen ground="plain"`, `nc-search`, `nc-list` plain, `nc-row` with a leading state tile and `subtitle`; the count at the foot | Lists, Search | 3, 10, 11 |
| State tile | App-local: a rounded square of a fixed colour with a kit symbol (`play.fill`, `arrow.clockwise`, `pause.fill`, `square.fill`, `circle`) | — | 9 |
| Swipe and touch and hold | `nc-row` swipe actions and context menu | RowActions | — |
| Cards | `nc-screen ground="grouped"`, a header (tile, name, status), four action tiles (app-local, from kit atoms), `nc-list` sections of label-over-value rows | Detail, ContactsApp | 10 |
| Logs, build output | `nc-screen ground="plain"`, `nc-content` with fixed-width wrapping text | Detail | 10, 15 |
| Sheets (settings, Pull, New Volume, New Network, recipe, Connect) | kit `nc-sheet` with Cancel and the confirming action in its bar; text fields from the kit | Modals | 16 |
| Confirmations, failures | kit `nc-alert-controller` (action sheet for confirmations; alert with Copy and OK for failures) | Modals | 18 |
| Empty and failed states | kit empty state | Search | — |

Keyboard and assistive technology: every row, tile and menu is a button with the name the prototype gives it (the spec
records them); a state tile is read as its state ("Running"), a busy one as "Changing"; the − and ⊕ buttons name what
they remove or add. The design overrides the shell's search spacing as Chats and Assistants do (style guide open
question).

## Known limits and decisions needed

- Problem text in system red on the grouped ground measures 3.18:1, under the 4.5:1 the index asks for text. iOS 18 uses
  the same red; decide whether the house darkens it.
- Symbols outside the kit's bundled set: the expand arrows (as Chats) and `info.circle` is bundled; `server.rack`,
  `archivebox`, `globe`, `hammer` and the state symbols are bundled. The expand arrows are a shared need.
- The tablet's places column squeezes the item in portrait on the iPad (7th generation), as Chats' does.
- What story 008's unshowable settings are is open (index).
- Light baselines are a subset; dark covers every spec screen.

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
- Design: [Containers API](002-containers-api.md)
