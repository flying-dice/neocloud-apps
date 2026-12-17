---
type: design
---

# Telemetry on Framework7 Svelte, 14 December 2026

The product owner moved every NeoCloud app to Framework7 Svelte with its iOS theme ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md)). That decision replaces the Fleet UI Kit (`uikit-lit`) the window was built on ([#2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-telemetry/-/work_items/2)). The Apps launcher is the reference for the stack and its patterns.

The [approved iPhone and iPad card](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-03-migration-review/15-telemetry.png) still sets the layout, and desktop follows the iPad composition: the sidebar, list and detail at the card's 182 and 493 dividers of 1032, in proportion at every width. Only the UI layer changed. The stories, decisions, the operator log reads, the provider-gated trace and probe reads ([decision 012](../decisions/012-show-qualified-operator-logs.md)), the states, the test IDs and the browser fixture are as before.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly, with the lockfile, to the launcher's versions. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` uses Framework7's lite core with only the modules Telemetry needs: Dialog for Render Error's alert, Input for the Show and Written By pickers and the search fields, Searchbar for the log and trace searches, and Toast for the Copied notice. Preloader and Skeleton need only their styles. It then calls `Framework7.use(Framework7Svelte)` and mounts with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and the card's light tint, #5549f3, as its primary colour. The dark tint, #b3a7ff, is set in `src/style.css` under `:root.dark`. Change the two together.
- **Bundled locally.** Framework7's core CSS and the modules' CSS and the Framework7 Icons font (as its woff2 alone, inlined into the stylesheet) ship in the build. Nothing loads from a CDN. The build's `notices.txt` lists every package whose code is in the bundle, with its version and licence. Each module counts for the package directory after its last `node_modules/`, so dom7's own `ssr-window` 4.0.2 and the root `ssr-window` 5.0.1 are both listed. `tests/test_framework7_package.py` checks the bundle and the notices against the lockfile.
- **Same origin and CSP.** The page keeps its Content Security Policy: same-origin scripts plus the page's own two inline scripts by hash, same-origin and inline styles, same-origin and `data:` images and fonts, and no objects, base or foreign form targets. Framework7 inserts one `<style>` element for its theme colours, which the policy already allows. The slashless-mount loader is unchanged, and the window still requests only its own `api/health` and probe routes and the operator's same-origin `/api/apps` and `/api/traces` reads. The browser checks refuse any other request.
- `src/style.css` holds only Telemetry's own customisation. It sets Framework7 variables, such as the bar height, list, block, menu list, searchbar and dialog metrics, and it styles product (`tl-`) classes: the panes, the round bar buttons, the rows' lines, the trace's header, the timeline and its bars, the callouts, the empty states and the notice. It does not restyle Framework7's component classes on their own. With the launcher's checkout beside this repository, `node ../neocloud-apps/scripts/check-fleet-reuse.mjs .. neocloud-telemetry` checks the stack.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Each pane | `Page` with a `Navbar` and `PageContent` | The pane's heading is centred in its bar, as on the card. Bars are 52 pt on a phone and the card's 60 from 700. |
| Bar items | `Link`s with Framework7 Icons | Each is its own 44 pt glass circle, 8 pt apart: Show sidebar, Refresh, Show Only Failed Traces, Search Traces, Back and Copy Details. |
| Sidebar | a menu `List` of Traces and Logs under the Activity `BlockTitle`, Try It on its own inset island, the retention note on another | The selected row is washed in the accent. Below the card's 1032 its insets shrink with its column, so its 17 pt labels fit whole in the launcher's 900 × 640 window. From 700 to 899 it slides over the list and detail, 280 wide, behind a scrim. |
| Log and trace search | `Searchbar` with a custom search | Find a log is always shown; the trace search opens from its bar item. |
| Show and Written By | `ListInput`s of type select on an inset `List` | Native pickers, so the platform's own menu opens on a phone. |
| Rows | a media `List` of `ListItem` links | A trace's call or a log's message, its app (or level and writer) line with the duration or time at the trailing edge, and the trace's time, spans and failures. The chevron shows on a phone. |
| Read failures, copy refused, the fault card and a trace no longer kept | strong inset `Block`s in the card's red or grey | With Retry or Try Again as a small tonal `Button`. |
| Trace header, scale and timeline | product markup inside the detail's `PageContent`, then a `List` of `ListItem` links | Each step's bar is drawn on the trace's own scale (decision 005). A step's or a log's details open under it as an inset `List`. |
| Log, step and probe details | strong inset `List`s of key and value `ListItem`s | Long values wrap at the trailing edge. |
| Show Trace and Run | filled round `Button`s | Run is disabled while any probe runs. |
| Render Error asks first | `Dialog` | Cancel leading and focused, Run Probe trailing and not red (decision 009). |
| Copied | `Toast` at the bottom | A live region says the same words once. |
| Loading | `Preloader` and Framework7's skeleton text and blocks | "Reading what was recorded" over rows and steps in their real boxes. |
| Empty and unavailable states | a product empty state in a `Block`, with an `Icon` | No Logs, No Matching Logs, Traces Unavailable, Probes Unavailable, Select a Trace and the like. |

## Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols. Framework7 Icons has no `point.3.connected.trianglepath.dotted`, so Traces uses `flowchart`, and a trace no longer kept uses `clock` for `clock.arrow.circlepath`. The others match the SF names: `text_alignleft`, `play_circle`, `info_circle`, `macwindow`, `arrow_branch`, `tray`, `ant`, `exclamationmark_triangle`, `exclamationmark_circle`, `waveform_path`, `rectangle_badge_xmark`, `doc_on_doc`, `line_horizontal_3_decrease` and `search`. The Phosphor glyphs the Kit build registered are gone.
- **Type.** Framework7's iOS font stack replaces the Kit's Geist. Calls, messages, IDs and step names use the system monospaced face (`ui-monospace`, SF Mono on Apple devices), as the prototype does, instead of the Kit's bundled JetBrains Mono. The card's sizes are kept: the trace's call in a 34 pt monospaced large title, rows in 15 pt, steps in 13 pt footnote type.
- **Bars.** Each bar item is a round glass button of its own, as on the card. Framework7's iOS bar would group a side's items into one capsule.
- **Pickers.** Framework7 9 stacks a field under its label. The Show and Written By rows keep the card's single row with the label at the leading edge and the value and its chevron at the trailing edge.
- **Search field.** Framework7's iOS searchbar is a 44 pt capsule on the pane, the touch target the old search field had.
- **Alert.** Framework7's iOS dialog at the prototype's 270 pt. Its buttons are Framework7's capsules, and Run Probe is filled. The prototype drew plain text buttons with the same emphasis.
- **Filled buttons in the dark appearance.** Show Trace, Run and Run Probe take near-black text on the card's light violet tint. Framework7's white text fails contrast there.
- **Copied.** Framework7's toast: a bar across a phone's foot, and a centred capsule from 569 wide. It closes after three seconds or when the detail changes.
- **Skeletons.** Framework7's skeleton text and blocks, with its wave, replace the Kit's skeletons.
- **Overlay sidebar.** From 700 to 899 the sidebar slides over the window 280 pt wide, as the other Framework7 apps' do.

## Keyboard and focus

- Safari and macOS WebKit leave links, buttons and native fields out of the Tab order unless they set `tabindex`. `src/main.js` gives every link, button, select and input without one `tabindex="0"`. It does so again whenever Framework7 removes a re-enabled link's `tabindex` or a control is enabled. A link drawn as a button presses with Space as well as Enter.
- From 900 the Tab order is the sidebar (Traces, Logs, Try It), the list's bar items, then its search field, pickers and rows, then the detail's Copy Details and its controls. A hidden sidebar, a pane off the stack and the window behind the alert are out of the order (`inert` or not drawn). While a probe runs every Run is disabled, so Tab passes over it and a click does nothing.
- Framework7 removes the outline from links and buttons. Telemetry draws a 2 px tint ring inside every focused link, button, picker and field.
- Opening the sidebar focuses its Close button; closing it returns focus to Show sidebar. A chosen row focuses the detail's title on a phone, and Back returns focus to the row. Render Error's alert focuses Cancel, and Cancel returns focus to Run. Escape closes the front-most thing: the alert (as Cancel), then the sidebar.
- When a breakpoint hides the focused control (Back, the sidebar button, a pane that leaves the stack), focus moves to the detail's title, the sidebar's title or the list's title (`src/breakpoint-focus.js`). The Fleet UI Kit did this before.

## Transient controls

Render Error's alert is created when Run is pressed and destroyed when Framework7 reports it closed. An alert dismissed while it is still opening closes at once without its transition, so the close is always reported, and a replaced alert drops its test IDs as it fades. The window behind is inert until the alert closes, then focus returns to Run, or the probe runs. The sidebar overlay is CSS: it is inert as soon as it is asked to close, while it slides away. The Copied toast is closed at once whenever the detail changes or a new copy starts. Reduced motion turns the transitions off. `rapid_dismissal` in the browser checks dismisses the alert with Escape and with Cancel at each point of its opening (same task, one frame, two frames, mid-transition) and asks for it again at once; opens and closes the sidebar within a frame or two at 834 and 402; and presses Copy Details three times without waiting. Then it checks that nothing is left open or inert, focus is back on the control that opened it, nothing ran and there was no page error.

## Software keyboard

Find a log and the trace search are the only text fields. The pane scrolls under the bar, so a software keyboard leaves the field and the rows below it reachable. The browser checks run the phone layouts at 402 × 874 and 360 × 420.

## Unshipped historical files

The Fleet UI Kit dependency, its `prebuild` and `predev` hooks, `src/uikit.js`, the `ui-*` elements and Kit classes, the Kit's CSS hooks, `@phosphor-icons/core` and the Kit's fonts and notices are gone. `app/public` is the Vite build and is not tracked.

The `designs/images/telemetry-fleet-*.png` captures record the Fleet UI Kit build, and the other images in [Telemetry window](002-telemetry-window.md) record the Swift prototype. They are not shipped and are kept unchanged. The Framework7 evidence for this change is attached to [#2](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-telemetry/-/work_items/2) and its merge request. [Telemetry window](002-telemetry-window.md) still names the Kit's `ui-split-view` layout and `ui-*` controls in its handoff; this note supersedes both lines.

## Verification limits

The browser checks run in emulated viewports in headless Chromium and WebKit, not on a physical iPhone or iPad. Touch is emulated. Real iOS keyboard behaviour, the native picker menus, touch latency, VoiceOver, true safe-area insets and macOS Safari's own Tab handling are untested. The Linux WebKit build stands in for Safari. Traces and probes are proved against the capable fixture provider, because the qualified node reports neither (decision 012).
