---
type: design
---

# Keychain

The design of Keychain on iPhone and iPad, in light and dark. Every image here is captured from the SwiftUI prototype
(`../prototype/`) on the iOS 18.6 simulators (iPhone 16 Pro, iPad 7th generation); the dark images are the spec's
baselines (`../prototype/spec/<device>/`), written by `bun run spec:extract`.

Evidence is labelled **Measured** (a test, script or the simulator showed it) or **Judgement** (reasoned, untested).
No independent review has been held yet.

## Discover

- **Who:** a person running a NeoCloud node, keeping logins for hosts, registries and services, often with one account
  (`admin`, a bot) across many services; and their agents and apps, which never see this interface.
- **Context:** iPhone and iPad, portrait and landscape, touch and hardware keyboard, light and dark; the web build runs
  in the launcher's window at any width from 320 points.
- **Nearest iOS 18 app:** Passwords ([decision 001](../decisions/001-nearest-ios-app-is-passwords.md)), measured on the
  18.6 simulator; Contacts for the card's fields and the discard question.
- **Docs patterns:** Patterns/iPad split view (three columns), Patterns/Contacts app (a list of entries, a card),
  Patterns/Sheets and alerts, Patterns/Search and empty states.

## Define

Principles:

1. Nothing secret until asked: a password is read and drawn only after Show, and forgotten on any move away.
2. The keychain's waits are visible and safe: what started a request can't be started twice, and late answers change
   nothing.
3. Every refusal is one sentence beside what it is about, with a next step.
4. Passwords' shape in the house's clothes.

Success criteria, with results:

| Criterion | Story | Result |
| --- | --- | --- |
| The model's rules hold: order, filters, search, stale answers, limits, adopt, never replace, delete | 001–009, 013 | **Measured:** `-selftest`, 40 of 40 PASS |
| Nothing truncated without an ellipsis; a 54-character service and a 33-character account read in full on the item | 001 | **Measured:** `item-long` baseline, iPhone and iPad; the back button keeps "All Items" beside it |
| No word broken inside itself in the iPad item panel with the places shown | 001, 002 | **Measured:** `places` (115 pt panel) and `places-item` (73 pt) baselines: "No Item / Open"; "github.com", "alex@…le.com" |
| A 90-character password wraps inside the row at 402 pt | 004 | **Measured:** simulator, iPhone 16 Pro |
| Targets at least 44 pt | NFR | **Measured:** in the spec, every row is 44 pt or taller and Show/Hide is 44 × 44; the system's bar buttons report 28 pt frames (UIKit widens their hit area), the search field 36 pt |
| Secondary text contrast | NFR | **Measured (calculated):** iOS secondary label on white ≈ 3.5:1 and red footnotes on the grouped ground ≈ 3.3:1, below 4.5:1 (system colours; see Known limits) |

## Develop

| Decision | Options | Verdict |
| --- | --- | --- |
| Places | Passwords' grid of category tiles · white rows in grey groups (rule 10) | Rows (house), holding All Items and the accounts ([decision 002](../decisions/002-accounts-are-the-places.md)). Built. |
| A field's label | Side by side (Passwords) · label over value (Contacts) | Over, so 200-character accounts and 4,000-character passwords wrap at full width (Judgement: side by side leaves them a trailing column; built only in New Item, where values are typed). |
| Showing the password | Tap the row, callout (Passwords) · a Show/Hide button in the row | Button ([decision 003](../decisions/003-show-in-place-on-request.md)). Built. |
| "Copied" | A toast · the row says so | The row: "Copied" and a tick (rule 18). Built. |
| Delete | Behind Edit (Passwords) · a red row on the page | A red row: nothing else is editable ([decision 007](../decisions/007-items-are-not-edited.md)). Built. |
| Discard | Close at once (Passwords) · ask (Contacts) | Ask ([decision 006](../decisions/006-discard-asks-as-contacts.md)). Built. |
| Empty list | Passwords' empty page · with an Add Item button | Passwords' page; Add Item in the bar is the one step. Both built. |
| Load failure | A banner with Retry (the old design) · the list's page with Try Again | The page, as Chats and Assistants. Built. |
| The item's bar title | The service (as before) · empty (Patterns/Detail page, the Assistants card) | Empty: the service is named in full beside its tile, and the back button keeps "All Items" ([decision 008](../decisions/008-item-bar-title-empty.md)). Built. |
| A narrow item panel (iPad portrait, places shown) | The page and the system's empty state, squeezed · the places over the item (Contacts) · a brief panel | Brief: below 240 pt, "No Item Open" alone, or the item's tile, service and account on one line each with an ellipsis; expand gives it the window ([decision 009](../decisions/009-a-narrow-item-panel-says-what-is-open.md)). Overlaying stays an open question (rule 19). Built. |
| Chevrons | On every row that opens something · on the places only (rule 11, Patterns/Lists) | The places only: symbol, name, grey count, chevron, as Assistants' Lists and Contacts' Lists. The items have none on iPhone or iPad; the whole row opens the item, as Assistants' and Contacts' people (only Mail-shaped message rows carry one). Built. |

## The design

iPhone opens on All Items; Keychain (the accounts) is one step back; an item pushes over the list. iPad shows the list
beside the item; the list's sidebar button shows the accounts; the item's expand button gives it the window (rule 19).
Add Item is top right of the list on iPhone and of the item's panel on iPad, with or without an item open (rule 20).

| iPhone, light | iPhone, dark | iPad, light | iPad, dark |
| --- | --- | --- | --- |
| <img src="../prototype/screens/iphone-list.png" width="160" alt="All Items, iPhone light"> | <img src="../prototype/spec/iphone-16-pro/list.png" width="160" alt="All Items, iPhone dark"> | <img src="../prototype/screens/ipad-list.png" width="220" alt="All Items beside No Item Open, iPad light"> | <img src="../prototype/spec/ipad-7th-generation/list.png" width="220" alt="All Items, iPad dark"> |
| <img src="../prototype/screens/iphone-item-shown.png" width="160" alt="An item, password shown and copied"> | <img src="../prototype/spec/iphone-16-pro/shown.png" width="160" alt="An item, password shown, dark"> | <img src="../prototype/screens/ipad-item-shown.png" width="220" alt="An item beside the list, iPad"> | <img src="../prototype/screens/ipad-item-shown-dark.png" width="220" alt="An item beside the list, iPad dark"> |
| <img src="../prototype/screens/iphone-places.png" width="160" alt="Keychain: All Items and the accounts"> | <img src="../prototype/spec/iphone-16-pro/places.png" width="160" alt="The accounts, dark"> | <img src="../prototype/screens/ipad-places.png" width="220" alt="Three columns, iPad"> | <img src="../prototype/spec/ipad-7th-generation/places.png" width="220" alt="Three columns, iPad dark"> |
| (iPad only: on iPhone `places-item` is the item page) | <img src="../prototype/spec/iphone-16-pro/places-item.png" width="160" alt="The item, iPhone dark"> | <img src="../prototype/screens/ipad-places-item.png" width="220" alt="Three columns with an item open: the brief item panel, iPad"> | <img src="../prototype/spec/ipad-7th-generation/places-item.png" width="220" alt="Three columns with an item open, iPad dark"> |
| <img src="../prototype/screens/iphone-add.png" width="160" alt="New Item"> | <img src="../prototype/spec/iphone-16-pro/add.png" width="160" alt="New Item, dark"> | <img src="../prototype/screens/ipad-add.png" width="220" alt="New Item, iPad"> | <img src="../prototype/spec/ipad-7th-generation/add.png" width="220" alt="New Item, iPad dark"> |
| <img src="../prototype/screens/iphone-delete.png" width="160" alt="Delete confirmation"> | <img src="../prototype/spec/iphone-16-pro/delete.png" width="160" alt="Delete confirmation, dark"> | <img src="../prototype/screens/ipad-delete.png" width="220" alt="Delete confirmation, iPad"> | <img src="../prototype/spec/ipad-7th-generation/delete.png" width="220" alt="Delete, iPad dark"> |

States (each a spec screen; launch arguments in `../prototype/Sources/KeychainApp.swift`):

| Screen | State |
| --- | --- |
| `list`, `account`, `places`, `places-item`, `search-none` | All Items; one account's; the places (iPad: "No Item Open" in brief); the places with an item open (iPad: the brief item panel; iPhone: the item); nothing found |
| `item`, `item-long` | An item, password hidden; a long service and account |
| `asking`, `shown`, `copied`, `refused` | The keychain answering; the password shown; copied; refused (locked) |
| `delete`, `deleting`, `delete-refused` | The confirmation; under way; refused |
| `add`, `add-duplicate`, `add-missing`, `adding`, `discard` | New Item; already here; none to adopt; under way; discard question |
| `empty`, `opening`, `unavailable`, `failed` | No items; opening; no keychain on this node; the node didn't answer |

## Verify

| Check | Result |
| --- | --- |
| `-selftest` on the iPhone 16 Pro, iOS 18.6 | **Measured:** 40 PASS, 0 FAIL |
| Every spec screen opened by `spec:extract` on both simulators | **Measured:** 23 of 23 on each, no problems reported |
| iPad expand and collapse; the sidebar button | **Measured:** an XCUITest tapped Full Screen (the list hides), Exit Full Screen (it returns) and Show Sidebar (three columns) |
| Light and dark | **Measured:** captured on both devices (images above) |
| Not tested | Dynamic Type, VoiceOver, hardware keyboard, landscape, the iPhone at 320 pt |

## Handoff to the web UI

| Part | Builds with | Rules |
| --- | --- | --- |
| The window | `nc-app`, the kit's `nc-split-view-controller` (`tripleColumn`), an `nc-stack` per column, the phone's in `compact` | 1, 2, 13–15, 19 |
| Keychain (places) | `nc-screen ground="grouped"`, `nc-list` of `nc-row symbol="key.fill"` / `"person.crop.circle"` with `value` = count and `accessory="chevron"`; testids `places`, `account-<name>` | 10, 11, 19 |
| All Items | `nc-screen ground="plain"`, `nc-search` under the bar, `nc-list` of rows with a lettered tile, the service over the account (`subtitle`), middle truncation, no chevron; a closing count line; testid `item-<id>` | 3, 10, 11 |
| Add Item | `nc-bar-item` with `plus`, outermost trailing; on iPad in the item's panel; testid `add-item` | 4, 20 |
| The item | `nc-screen ground="grouped"`, the bar's title empty; the tile and service; Account and Password rows (label over value); Show/Hide as a borderless button; Copy rows; a red Delete Item row; a section footer for refusals | 10, 18 |
| Delete | The kit's action sheet (`nc-alert-controller`, action-sheet style), popover at the row on iPad; confirming button testid `confirm-delete` | 18 |
| New Item | `nc-sheet` with Cancel and Save in its bar, three labelled text fields (the password masked), a footer line; Save replaced by a spinner while adding; the first field `autofocus` | 16, 17 |
| Opening, unavailable, failed, empty, nothing found | Empty states in the list column | 18 |
| A narrow item panel (< 240 pt) | App-local: the key symbol and "No Item Open" (headline, no description); or the tile, service and account on one line each, middle-truncated; testid `all-items` on the All Items place | 19 |

Keyboard: Tab reaches every row, button and field; Return in a field moves to the next, and in Password saves; Escape on
New Item is Cancel (asking first when something is typed).

## Known limits

- iPad portrait with the places shown and an item open leaves the item panel about 73 points wide (Chats does the same):
  it shows the item in brief ([decision 009](../decisions/009-a-narrow-item-panel-says-what-is-open.md)). Whether the
  places and list should lie over the item instead, as Contacts does, is open in the [index](../index.md#open-questions).
- Secondary grey and red footnote text use the system colours, below 4.5:1 in light (as every iOS app).
- iOS 18 Notes isn't on the simulator, so rule 19's Notes behaviour is the house's, not re-measured here.

## Related

- Stories: [001](../stories/001-browse-items.md), [002](../stories/002-browse-by-account.md),
  [003](../stories/003-find-an-item.md), [004](../stories/004-show-a-password.md),
  [005](../stories/005-copy-a-password.md), [006](../stories/006-add-an-item.md),
  [007](../stories/007-adopt-an-existing-item.md), [008](../stories/008-keep-or-discard-an-unsaved-item.md),
  [009](../stories/009-delete-an-item.md), [010](../stories/010-recover-from-a-failure.md),
  [013](../stories/013-know-when-the-keychain-is-waiting.md), [014](../stories/014-check-keychain-availability.md)
- Decisions: [001](../decisions/001-nearest-ios-app-is-passwords.md), [002](../decisions/002-accounts-are-the-places.md),
  [003](../decisions/003-show-in-place-on-request.md), [004](../decisions/004-results-where-they-happen.md),
  [005](../decisions/005-delete-asks-first.md), [006](../decisions/006-discard-asks-as-contacts.md),
  [007](../decisions/007-items-are-not-edited.md), [008](../decisions/008-item-bar-title-empty.md),
  [009](../decisions/009-a-narrow-item-panel-says-what-is-open.md)
