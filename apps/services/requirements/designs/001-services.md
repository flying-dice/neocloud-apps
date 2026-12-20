---
type: design
---

# Services

## How it was designed

The design is the SwiftUI prototype in [`../prototype/`](../prototype/) (iOS and iPadOS 18.6, XcodeGen), built from the
stories, the decisions and the house style guide (`packages/shell/STYLE-GUIDE.md`). It replaces the earlier
single-file macOS prototype, which was drawn in a different style: nothing was copied from it but its sample services.
Every image here is captured from the prototype on the simulator: the light images in
[`../prototype/screens/`](../prototype/screens/) with `xcrun simctl io … screenshot`, the dark ones by `bun run
spec:extract` into [`../prototype/spec/`](../prototype/spec/), which also records each screen's controls and texts for
the web UI's check.

Evidence is labelled **Measured** (the simulator, a script or the model's self-test showed it), **Reviewed** (an
independent reviewer confirmed it) or **Judgement** (reasoned, untested). No independent review has been run yet (see
[Independent review](#independent-review)).

## Discover

- **Who:** the person who runs the machine (often also at a terminal), and the NeoCloud operator on a deployment whose
  service manager only reports (story 015). Agents read through `list_services` and have no screen.
- **Context:** iPhone upright; iPad (7th generation) upright and sideways; light and dark; touch and hardware keyboard.
- **Nearest iOS 18 app: Settings** ([decision 001](../decisions/001-nearest-app-settings.md)), with Contacts' card for
  action rows and label-over-value fields, and Calendar's New Event for the form. Proven on the iOS 18.6 simulator
  (iPhone 16 Pro) with a scratch UI test that drove Contacts and Calendar:

  | Question | iOS 18 answer (Measured) | Used for |
  | --- | --- | --- |
  | How does a detail page offer actions? | Contacts' card: blue text rows in inset groups (Send Message, Share Contact…) | Start, Stop, Restart Service |
  | How are read-only values laid out? | Contacts' card: a small label over the value | Definition |
  | How is a choice of three made in a form? | Calendar's New Event: pop-up menus (Repeat "Never ⌃⌄", Alert "None ⌃⌄") | Restart policy |
  | Is Add usable before the form is complete? | Calendar's New Event: Add greyed until it can be added; Contacts' New Contact likewise | New Service's Add |
  | What does Cancel on a touched form do? | Contacts: an action sheet, "Are you sure you want to discard this new contact?", red Discard Changes, Keep Editing | stories/008 |
  | How is deleting confirmed? | Contacts: an action sheet with a red Delete Contact and Cancel | Unregister |

- **Docs patterns:** Patterns/iPad split view (three columns), Patterns/Lists, Patterns/Detail, Patterns/Search and
  empty states, Patterns/Sheets and alerts, Patterns/Settings app.

## Define

Principles:

1. **State in words first.** The word and the manager's own detail carry the state; colour and symbol only repeat it.
2. **Read before act.** The page reads top to bottom as state, actions, settings, definition, then the one destructive
   action at the end.
3. **Never show a secret.** Environment values stay off the screen ([decision 002](../decisions/002-environment-names-only.md)).
4. **Offer only what the machine will do.** A manager that only reports gets no action rows and one sentence why
   ([decision 005](../decisions/005-read-only-manager.md)).
5. **One house.** Beside Chats and Assistants: the same solid bar, search, three columns and add button.

Success criteria and results:

| Criterion | Story / NFR | Result |
| --- | --- | --- |
| Every story's rule holds in the model | all | **Measured:** `-selftest` prints 36 PASS, 0 FAIL |
| Touch targets at least 44 pt | NFR | **Measured** from the spec: every row 44 pt or taller (list rows 66 to 106 pt, settings rows 44 pt); bar buttons 42 by 44 pt (New Service), the system's own. The dictation mic is 17 by 22 pt inside the 36 pt search field, as in Settings |
| Nothing cut off at iPhone width | 014 | **Measured:** list, service, form, alerts on iPhone 16 Pro (402 pt): names and paths wrap or truncate with an ellipsis, no overflow |
| Every state reachable at 360 by 420 | 014 | **Not tested** (no device that size was run) |
| Text contrast 4.5:1 | NFR | **Measured**, see the table in [Verify](#verify): passes in dark; in light, the system's secondary grey (3.44:1), blue (4.02:1) and red (3.55:1) fall short |

## Develop

| Decision | Options | Verdict |
| --- | --- | --- |
| The list's ground | Inset grouped (as Settings) · **plain** (as Mail's messages and Chats' list) | Plain (built): services are items, not places (rule 10), and the list sits beside Chats' in the house |
| The list row | Name and state only · **state tile, name, then state with detail, then description** (rule 11) | Built as bold: the detail ("Exited with code 1 at 02:14") is what the person scans for |
| Where "N running of M" goes | Above the list · in a bottom toolbar · **at the end of the list** | End of the list (built), as Files and Notes count a list; no bottom toolbar (rule 4) |
| Start, Stop, Restart | Bar ⋯ menu · Contacts-style quick-action buttons · **blue rows under the state** | Blue rows (built), as Contacts' card (Measured); always in view at the top, and say what they do in words |
| A refusal | A banner on the page (earlier design) · **an alert** | Alert (built), rule 18 ([decision 003](../decisions/003-refusals-are-told.md)) |
| Restart policy | Push to a checkmark list · **pop-up menu** | Pop-up (built), as Calendar's Repeat (Measured). Its value and ⌃⌄ are grey, a Form's default picker, as Assistants' Kind; the tinted value (`.pickerStyle(.menu)`) was dropped at the web review so the two apps agree |
| Description editing | Push to an edit page · **in place** | In place (built): one field, saved on Return or leaving it |
| Read-only manager | Disable every control · hide them · **leave out the actions, keep settings visible but unchangeable, one footer** | Built ([decision 005](../decisions/005-read-only-manager.md)) |
| Unknown state symbol | question mark (not in the kit) · **ellipsis** | Ellipsis (built); symbols are limited to those the kit bundles |

## The design

### iPhone

| List | Service | Service, end | New Service, a problem |
| --- | --- | --- | --- |
| <img src="../prototype/screens/iphone-list.png" width="180" alt="All Services: search under the bar, services with state tiles"> | <img src="../prototype/screens/iphone-service.png" width="180" alt="nginx: Running, Stop and Restart Service, settings, definition"> | <img src="../prototype/screens/iphone-service-end.png" width="180" alt="nginx scrolled to the definition and Unregister Service"> | <img src="../prototype/screens/iphone-register-invalid.png" width="180" alt="New Service with the name marked red and its problem"> |
| <img src="../prototype/spec/iphone-16-pro/list.png" width="180" alt="All Services, dark"> | <img src="../prototype/spec/iphone-16-pro/service.png" width="180" alt="nginx, dark"> | <img src="../prototype/spec/iphone-16-pro/unregister.png" width="180" alt="Unregister nginx? action sheet, dark"> | <img src="../prototype/spec/iphone-16-pro/register-discard.png" width="180" alt="Discard this new service? action sheet, dark"> |

| Filters | Working | Not reported | Read-only | Refused | No manager | Stale |
| --- | --- | --- | --- | --- | --- | --- |
| <img src="../prototype/spec/iphone-16-pro/filters.png" width="120" alt="Filters with counts, dark"> | <img src="../prototype/screens/iphone-busy.png" width="120" alt="nginx stopping, waiting for the operating system"> | <img src="../prototype/screens/iphone-service-unreported.png" width="120" alt="legacy-vpn: Not Available, Not Supported, None"> | <img src="../prototype/screens/iphone-readonly.png" width="120" alt="nginx on a manager that only reports"> | <img src="../prototype/spec/iphone-16-pro/refused.png" width="120" alt="Not Allowed alert, dark"> | <img src="../prototype/screens/iphone-no-manager.png" width="120" alt="No Service Manager"> | <img src="../prototype/screens/iphone-stale.png" width="120" alt="List with a not-updated notice"> |

### iPad

| At rest | With Filters | A service | New Service |
| --- | --- | --- | --- |
| <img src="../prototype/screens/ipad-list.png" width="200" alt="iPad: list beside No Service Selected"> | <img src="../prototype/spec/ipad-7th-generation/filters.png" width="200" alt="iPad: Filters, list and detail, dark"> | <img src="../prototype/screens/ipad-service.png" width="200" alt="iPad: list beside nginx"> | <img src="../prototype/screens/ipad-register-invalid.png" width="200" alt="iPad: New Service form sheet"> |

### What changes per screen, and what never does

- **Never changes:** the solid bar (`#F9F9F9` / `#1C1C1E`) with a small centred title; the search field on the page under
  the list's bar; New Service (+) as the outermost trailing item, in the list's bar on iPhone and the rightmost
  panel's bar on iPad (rules 4 and 20); states in words.
- **Filters** (`Filters`): three inset groups on the grey ground, All Services; Running, Stopped, Failed; Start
  Automatically; each with its symbol and count (rule 11).
- **List** (title: the filter's name): plain, each row a 30 pt state tile, the name in bold, then in grey the state ·
  the manager's detail, then up to two lines of description; chevrons on iPhone only. The count line ends the list. A
  failed refresh adds a grey notice with an orange warning above the rows.
- **Service** (title: its name): inset grouped. State row (tile, word, detail); Start/Stop Service and Restart Service
  in blue; Settings (Start Automatically switch, Restart pop-up, Description field with its label above); Definition
  (label over value, one per line for arguments and environment names) with the footer about environment values;
  Unregister Service in red, alone. On iPad, the expand arrows lead the bar (rule 19).
- **New Service:** a sheet with Cancel, the title and Add (bold, greyed until name and program are given and nothing is
  wrong). Fields in four groups; a problem marks its field red and is one red sentence under its group.

### States

| State | Launch argument | What shows |
| --- | --- | --- |
| Loading | `-loading` | Spinner, "Asking the service manager…"; New Service unavailable |
| Didn't load | `-failed` | "Services Didn't Load", the reason, Try Again |
| No manager | `-nomanager` | "No Service Manager" and the manager's sentence; New Service unavailable |
| No services | `-empty` | "No Services", Add Service… |
| Nothing in a filter | `-filter failed -nofailures` | "No Failed Services", "No service has failed." |
| No search match | `-search zzz` | "No Results for "zzz"" |
| Stale | `-stale` | Rows kept; "Not updated since 9:38. The machine didn't answer; Services keeps trying." |
| Working | `-service nginx -busy` | Spinner in the tile, "Stopping… Waiting for the operating system", actions and settings disabled |
| Refused | `-service nginx -refused` | Alert "Not Allowed", one sentence, OK |
| Removed elsewhere | `-service nginx -removed` | "Service Removed", ""nginx" is not there any more…" |
| Read-only manager | `-service nginx -readonly` | No action rows or Unregister; settings shown, unchangeable; one footer |
| Not reported | `-service legacy-vpn` | Not Available, Not Supported, None |

### Layouts

- **iPhone:** one stack, Filters › list › service. Opens on All Services with Filters behind the "Filters" back button.
- **iPad:** `NavigationSplitView`, three columns as iPadOS Notes (rule 19). At rest the list sits beside the service and
  Filters is hidden; the sidebar button shows it; the expand arrows hide the list.
- **Smallest supported size:** 360 by 420 points (story 014): not run.

## Verify

| Check | Result |
| --- | --- |
| Model self-test (`-selftest`) | **Measured:** 36 of 36 pass |
| Every spec screen opens by launch argument or tap, iPhone 16 Pro and iPad (7th generation), dark | **Measured:** 24 of 24 captured on each, no problems reported |
| Light appearance, 12 states on each device | **Measured:** captured and looked at; no clipping or overlap |
| iPad landscape, rotation keeping the open service | **Not tested** |
| Dynamic Type, VoiceOver, hardware keyboard (Escape on the description, Tab order) | **Not tested** |
| Live behaviour (a 1.2 s stop, a failed start of backup-sync, unregister removing the row) | **Judgement:** exercised by the model's self-test, not driven by hand on the simulator |

Contrast (**Measured**, WCAG formula on the system colours as drawn):

| Pair | Ratio |
| --- | --- |
| Label on a row, light / dark | 21:1 / 17.0:1 |
| Secondary grey on a row, light / dark | 3.44:1 / 5.94:1 |
| Footer grey on the grouped ground, light / dark | 3.29:1 / 6.36:1 |
| Blue action row, light / dark | 4.02:1 / 4.66:1 |
| Red problem sentence on the grouped ground, light / dark | 3.18:1 / 6.16:1 |
| Red Unregister on a row, light | 3.55:1 |
| White glyph on the green, orange, grey tile (light) | 2.22, 2.2, 3.26:1 (decorative: the word beside it carries the state, and the tile is hidden from VoiceOver) |

The light-mode shortfalls are iOS's own system colours, as every house app uses them; the platform's Increase Contrast
setting darkens them. Recorded as a known limit, not changed.

## Independent review

Not run. The brief and the apps skill ask for a read-only reviewer with the vault, the prototype and the style guide;
this stage had no way to start one. It is the first thing to do before the build.

| Finding | Evidence | Disposition |
| --- | --- | --- |
| (none yet) | | |

## Handoff to the web UI

| Part | Element | Pattern | Style guide rules |
| --- | --- | --- | --- |
| Three columns on iPad, one stack on iPhone | `nc-split-view-controller split-style="tripleColumn"`, an `nc-stack` per column | Patterns/iPad split view | 13, 14, 19 |
| Filters | `nc-screen ground="grouped"`, `nc-list` with three `nc-section`s, `nc-row symbol value` (counts) | Patterns/Lists | 10, 11, 19 |
| List | `nc-screen ground="plain"`, `nc-search`, `nc-list appearance="plain"`, rows with the state tile (app-local, from kit atoms), title and two grey lines; the count as the list's last line | Patterns/Lists, Patterns/Search and empty states | 3, 10, 11, 15 |
| New Service (+) | `nc-bar-item` trailing in the list's bar (iPhone) and the detail's bar (iPad) | Patterns/iPad split view | 4, 20 |
| Service page | `nc-screen ground="grouped"`, `nc-list` sections; action rows as `nc-row` buttons in the tint; a switch row; a pop-up row (kit menu); the description as a kit text field; label-over-value rows (app-local); Unregister in red | Patterns/Detail, Patterns/Settings app | 10, 18 |
| Expand arrows (iPad) | `nc-bar-item` leading in the detail's bar | Patterns/iPad split view | 19 |
| New Service form | `nc-sheet` with Cancel and Add (disabled until ready) bar items, form rows from kit text fields, switch and pop-up | Patterns/Sheets and alerts | 16, 17 |
| Unregister and Discard questions | `nc-alert-controller` as an action sheet (popover from its control on iPad) | Patterns/Sheets and alerts | 18 |
| Refusals | `nc-alert-controller` alert, one OK | Patterns/Sheets and alerts | 18 |
| Empty, loading, failed, no manager | `nc-content-unavailable-view` | Patterns/Search and empty states | — |

The spec ([`../prototype/spec/screens.json`](../prototype/spec/screens.json)) names the test ids the web needs
(`service-<name>`, `filter-<id>`, `new-service`, `restart-policy`) and the fixtures each screen needs (`web.fixture`).
Keyboard: every row and bar item is reachable with Tab; Return saves the description; Escape on the description puts
back the saved text, and on New Service is Cancel.

**Where the design overrides the style guide:** nowhere known. The search field's place under the bar follows the
prototype, as Chats' and Assistants' do (the guide's open question).

## Known limits and decisions needed

- **The deployment only reports today.** The web UI must show story 015's read-only state with the current backend
  (no change routes); the change screens are designed and in the spec against fixtures. Which changes the operator
  approves is open (index).
- **Three columns on a portrait iPad (7th generation)** squeeze the service column to about 150 pt while Filters is
  shown, as Chats does: the house layout, measured on the spec capture.
- **Light-mode contrast** of the system's secondary grey, blue and red (above).
- **Not tested:** 360 by 420, landscape, Dynamic Type, VoiceOver, hardware keyboard.

## Related

- Story: [Browse services](../stories/001-browse-services.md)
- Story: [Narrow the list by state](../stories/002-filter-by-state.md)
- Story: [Find a service](../stories/003-find-a-service.md)
- Story: [Read a service](../stories/004-read-a-service.md)
- Story: [Start, stop and restart a service](../stories/005-start-stop-restart.md)
- Story: [Change a service's settings](../stories/006-change-settings.md)
- Story: [Register a service](../stories/007-register-a-service.md)
- Story: [Keep or discard an unfinished registration](../stories/008-keep-or-discard-a-registration.md)
- Story: [Unregister a service](../stories/009-unregister-a-service.md)
- Story: [Understand a refused or failed change](../stories/010-understand-a-refusal.md)
- Story: [See changes made elsewhere](../stories/011-see-changes-made-elsewhere.md)
- Story: [Recover when nothing loads](../stories/012-recover-when-nothing-loads.md)
- Story: [List services as an agent](../stories/013-list-services-as-an-agent.md)
- Story: [Use Services at any size](../stories/014-use-in-a-narrow-window.md)
- Story: [Inspect services where changes aren't allowed](../stories/015-inspect-approved-services-in-neocloud.md)
- Decision: [Services follows iOS 18 Settings, laid out as iPadOS Notes](../decisions/001-nearest-app-settings.md)
- Decision: [Environment values are never shown](../decisions/002-environment-names-only.md)
- Decision: [A refused or failed change is told in an alert](../decisions/003-refusals-are-told.md)
- Decision: [The open service stays listed after a change](../decisions/004-open-service-stays-listed.md)
- Decision: [A manager that only reports changes nothing, and says so once](../decisions/005-read-only-manager.md)
- Decision: [Questions before losing work follow iOS 18 Contacts](../decisions/006-questions-follow-contacts.md)
