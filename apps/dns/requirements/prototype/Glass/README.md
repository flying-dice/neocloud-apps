# DNS #4 Liquid Glass prototype

A native SwiftUI study for iOS and iPadOS 27. It is a single-window study, so `UIApplicationSupportsMultipleScenes` is false and one store holds the one route. See the [Liquid Glass whole-window study](../../designs/004-liquid-glass.md) and the [UX brief](../../designs/005-liquid-glass-brief.md). See [independent review and replay](../../designs/006-liquid-glass-evidence.md) for simulator evidence.

| File | Contents |
| --- | --- |
| `Sources/Model.swift` | Records, validation (based on `src/dns.js`), drafts, the fixture server, refresh and launch options. Foundation only. |
| `Sources/App.swift` | App entry, the shared route, explicit panes, the menu, load and failed boards, and the notice. |
| `Sources/Names.swift` | Names list, record detail, Delete and the Add sheet. |
| `Sources/Service.swift` | Overview, Log (unavailable), Settings and the per-setting editors. |
| `Checks/ModelChecks.swift` | Model checks (rules and store transitions only). |

## Build (simulator, no launch)

```sh
requirements/prototype/Glass/build.sh            # → $TMPDIR/dns-glass-build/DnsGlass.app (or the given directory), bundle id dev.neocloud.dns.glass4
requirements/prototype/Glass/Checks/run.sh       # model checks on the host Mac; exits non-zero on failure
```

The script runs `xcrun --sdk iphonesimulator swiftc -parse-as-library -swift-version 6 -target <arch>-apple-ios27.0-simulator` over `Sources/*.swift`, copies `Info.plist` and signs the app ad hoc.

## Layout

One route state in the store (pane, selection, setting, menu and detail) drives every layout and is seeded once from the flags. From 900 by 500 there are three panes at the card's 192 · 330 · rest proportions of 1032. From 700 wide, or 600 wide when under 500 high (phone landscape), the list and detail sit side by side and the menu opens from `pane.menu`, full width on a phone. Below that is one stack (menu, pane, then record or setting). Overview and Log take the list's and the detail's room.

## Replay

Set `UDID` to a booted simulator identifier from `xcrun simctl list devices booted`.

```sh
xcrun simctl install "$UDID" "${TMPDIR:-/tmp}/dns-glass-build/DnsGlass.app"
xcrun simctl launch "$UDID" dev.neocloud.dns.glass4 -screen detail -select 'plex.home|fd00::20'
```

### Launch flags (`-key value`, read from the argument domain)

| Flag | Values | Use |
| --- | --- | --- |
| `-fixture` | `populated` (default) · `empty` · `loading` (stays loading) · `failed` (Retry recovers) | Board states |
| `-screen` | `names` (default) · `detail` · `add` · `overview` · `log` · `settings` · `port` · `upstream` | Opening place |
| `-select` | `name\|address` | Selected record (`detail`, or iPad Names) |
| `-search` | text | Pre-filled search (`-search zzz` shows no results) |
| `-addName` `-addAddress` `-addWildcard YES` | text | Pre-filled Add sheet with `-screen add` |
| `-addSubmit YES` | | Submits the pre-filled draft once. Use `-addName plex.home -addAddress fd00::20` for the duplicate. |
| `-discard YES` | | Opens the Discard question over a non-empty Add draft |
| `-addPlacement` | `auto` (bottom below 700 wide or 500 high, top otherwise) · `top` · `bottom` | Compares the card’s top Add with Phase 2’s bottom Search + Add |
| `-deleteMode` | `undo` (default, decision 009) · `confirm` | The comparison confirmation, for a decision only |
| `-latency` | seconds (default 0.6) | Add, Delete and Save in flight. Use 3 to test rapid taps and stale actions. |
| `-refreshDelay` | seconds (default 1.2) | Delay before a refresh snapshot arrives |
| `-externalRemove` / `-externalAdd` | `name\|address` | Change applied by "an agent elsewhere" on the next refresh |
| `-staleFirst YES` | | Delivers an older snapshot after the newer one. It must be ignored. |
| `-autoRefresh` | seconds | Starts one refresh after launch without touch, for recording |
| `-portDraft` / `-upstreamDraft` | text | Unsaved drafts at launch |
| `-reduceMotion YES` | | Turns off the prototype's own animations. Also use the system setting. |
| `-width` `-height` | points | Shows the window at a fixed size inside a larger simulator, such as `-width 360 -height 420` or `-width 320 -height 568`. The frame is `preview.frame`. Under 700 wide it uses the compact size class, so phone controls appear on an iPad too. |

Scenario example: `-screen detail -select 'plex.home|fd00::20' -externalRemove 'plex.home|fd00::20' -autoRefresh 2 -refreshDelay 3`. The detail closes, and the notice says that the address was removed elsewhere.

### Accessibility identifiers

- **Menu** `sidebar.list`, `sidebar.overview|log|names|settings`, `sidebar.service.status` (docked three-pane sidebar), `service.status` (every other service line), `pane.menu` (two-pane layouts) and `pane.menu.close`.
- **Names** `names.list`, `names.count`, `names.add`, `names.refresh` (list bar, and the detail bar on the stack), `names.row.<name>|<address>`, `names.empty` and `names.noResults`.
- **Detail** `detail.name`, `detail.address`, `detail.answer.<answer>`, `detail.sibling.<id>`, `detail.delete`, `detail.copy` and `detail.empty`, plus `delete.confirm` and `delete.cancel` (confirm mode).
- **Framed preview (`-width` under 700)** `names.search` and `names.add` in one glass bar at the bottom.
- **Add** `add.name`, `add.address`, `add.wildcard`, `add.error`, `add.submit`, `add.pending`, `add.cancel`, `discard.confirm` and `discard.keep`.
- **Notice** `notice`, `notice.text`, `notice.undo` (⌘Z) and `notice.dismiss`.
- **Settings** `settings.list`, `settings.port`, `settings.upstream`, `settings.logging` and `settings.<port|upstream>.field|save|revert|error`.
- **Other** `overview`, `overview.names|port|upstream`, `log.unavailable`, `board.loading`, `board.failed.reason` and `board.retry`.

The record heading combines its children into one accessibility element. Check the spoken pair and the destructive button label when child identifiers are hidden. Record IDs use the stored form, such as `names.row.plex.home|fd00::20`.
