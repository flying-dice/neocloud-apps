# Liquid Glass proposal — UX test brief

Goal (#4): **find an app, switch windows and return Home without losing work.** Record results in the MR. Keep the model checks (`./run.sh --checks <device>`) separate from interaction evidence.

## Launch states

`./run.sh "<simulator>" -reset …`. Add `-uitest` for automation: there's no registry delay and the dots hold. Animations still run.

| State | Arguments |
|---|---|
| Loading (held) | `-state loading` |
| Populated | *(none)* |
| Zero results | `-query xxxyyy` |
| Empty registry | `-state empty` |
| Failed → Try Again | `-state failed` |
| Offline → Try Again | `-state offline` |
| Phone, versioned app | `-open notes -draft "Draft 1"` |
| Legacy app | `-open tasks` (or `-legacy`) |
| iPad split | `-open notes,tasks -layout notes:left,tasks:right` |
| Quarter Calculator | `-open calculator -layout calculator:bottomRight` |
| Home over windows | `-open notes,calculator -home` |
| Baseline search | add `-search opaque` |
| Wallpaper stress | add `-wallpaper light` or `-wallpaper dark` |

## Identifiers

`home.search`, `home.search.clear`, `home.loading`, `home.failed`, `home.offline`, `home.noapps`, `home.empty`, `home.retry`, `tile.<id>`, `window.<id>.menu` (the phone dots or the tablet button), `window.<id>.resize`, `menu.home`, `menu.reload`, `menu.close`, `menu.layout.{float,full,left,right}`, `confirm.discard`, `confirm.cancel`, `snap.preview`, `frame.<id>`, `frame.<id>.draft`, `frame.<id>.loads`, `frame.<id>.info`, `info.done`, `frame.tasks.appmenu` (Show Done toggles `frame.tasks.done`), `frame.calculator.display`, `frame.calculator.key.<k>`.

Menu labels: “Home Screen”, “Reload”, “Close <App>”, and on tablets “Float”, “Full Screen”, “Left”, “Right” (the current one is marked selected).

App ids: agents, calculator, containers, dns, keychain, notebooks, notes, pages, processes, projects, services, skills, telemetry, terminal, todos, and tasks (the legacy fixture).

## Tasks and observable success

| # | Prompt | Success | Story |
|---|---|---|---|
| 1 | Tap Search and type `xxxyyy`, then clear it. | The keyboard and focus stay throughout. The empty state appears and the field doesn't move. Clear or Escape restores the 15 apps, and focus stays in Search. | Find and open apps |
| 2 | With the keyboard up, open Notes from the results. | A single tap or Enter opens Notes and the search resets. From a hardware keyboard, focus goes to `window.notes.menu`. | Find and open apps |
| 3 | Write in Notes, rotate, go Home, then reopen Notes. | The draft is kept and the frame shows “Loaded once”. Home takes the keyboard down and focuses `tile.notes`. | Manage app windows |
| 4 | On the phone, open the menu after the dots fade, in portrait and in landscape. | It opens in one tap. The dots don't overlap the title, Info or the content. | Installed phone layout |
| 5 | Close Notes while it has a draft. | A confirmation names Notes. Cancel keeps everything. | Proposed |
| 6 | On iPad, snap Notes left, then drag Tasks to the left edge before snapping it right. Float and resize one. | The outlined preview is visibly drawn above Notes and above the dragged window. Check this in the capture: the existence of `snap.preview` alone doesn't show it. There's a gap between windows, each title appears once, and tapping brings a window to the front. | Manage app windows |
| 7 | Calculate 7 × 6 in a quarter window, go Home, then come back. | 42 is still shown. Every key is reachable by scrolling. A very long entry never crashes. Then 3 − 5 = shows −2, + 1 = shows −1, and 7 × = keeps 7. | Demo parity |
| 8 | Open Tasks, type “Buy pears”, then choose window menu → Home Screen. Relaunch without `-legacy`. | The keyboard goes down and `tile.tasks` can be reached. The draft is kept, and Tasks is still open after the relaunch. Its own bar and menu work, separate from the shell's menu. | Shared iOS app frame |
| 9 | Recover from the failed and offline states. Check the empty registry. | Try Again reaches the grid. The empty registry reads differently from zero results. | Proposed |

## Stress

- Rapid taps on two tiles.
- A stale menu or confirmation after another window closes.
- Rotation during search and during a drag.
- Going Home mid-fade.
- An iPad with a hardware or software keyboard up: it must stay a tablet.
- A narrow split and a 360 pt width: record which layout appears.

## Accessibility

Check maximum Dynamic Type, Increase Contrast and Reduce Transparency (Search becomes opaque), Reduce Motion (the dots hold without a fade), and VoiceOver order and labels. Measure contrast over the brightest wallpaper region in light, dark and both stress wallpapers. Check the 44 pt targets.

## Not covered

Real iframes and WebKit, Framework7 computed styles, iPadOS scenes and registry latency. Run at least five usability sessions and record them separately from the automated checks.
