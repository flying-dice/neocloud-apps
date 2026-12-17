---
type: design
---

# Agents on Framework7 Svelte, 14 December 2026

The product owner moved every NeoCloud app to Framework7 Svelte with its iOS theme ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md)). That decision replaces the Fleet UI Kit target ([#1](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-agents/-/issues/1)). The Apps launcher ([neocloud-apps!8](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/merge_requests/8)) is the reference for the stack and its patterns.

The [approved iPhone and iPad card](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/main/design/2026-12-03-migration-review/08-agents.png) and the [approved baseline](approved.md) still set the layout. Desktop follows the iPad composition. Only the UI layer changed. The stories, decisions, registry and chat API, the provider-limited states, the test IDs and both browser fixtures are as before.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2 are pinned exactly, with the lockfile, to the launcher's versions. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` uses Framework7's lite core with only the modules Agents needs: Dialog, Input and Popup. The Card, Messages, Preloader and Skeleton styles need no module code. It then calls `Framework7.use(Framework7Svelte)` and mounts with Svelte 5's `mount`. `src/App.svelte` is a Framework7 `App` with `theme="ios"`, `darkMode="auto"` and no colour of its own. The shared frame, `src/ios.css`, sets the controls' primary colour to the starter's shared blue, #0066cc and #409cff in the dark, which replaces the card's purple tint (requirements: Shared iOS controls). The kinds' tiles keep the card's tones because they tell the kinds apart. `src/style.css` sets them: the purple cube (#6155f5, #b8aefc in the dark), the blue globe and the teal program.
- Everything is bundled locally. Framework7's CSS and the modules' CSS are bundled, and the Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet. The build's `notices.txt` lists every package whose code is in the bundle, with its version and licence. Each module counts for the package directory after its last `node_modules/`, so dom7's own `ssr-window` 4.0.2 and the root `ssr-window` 5.0.1 are both listed.
- **Same origin and CSP.** The existing policy is unchanged: `vite.config.js` hashes the window's two inline scripts into a `Content-Security-Policy` meta element, with everything else same-origin and `data:` only for images and the inlined font. Framework7 inserts one `<style>` element for its theme colours, which the policy's `style-src 'unsafe-inline'` already allowed. Requests stay same-origin, and the slashless mount is unchanged. `tests/test_framework7_package.py` checks the policy, the bundle and the notices.
- `src/style.css` holds only Agents' own customisation. It sets Framework7 variables, such as the bar, list, card, button and message metrics, and it styles product (`ag-`) classes: the pane grid, the agent tiles, the info buttons, Add Agent, the transcript's rows, the request card, the option capsules and the composer. It does not restyle Framework7's component classes on their own. With a checkout of the launcher's branch beside this repository, `node ../neocloud-apps/scripts/check-fleet-reuse.mjs .. neocloud-agents` checks the stack.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Panes | `Page`, `PageContent` and `Navbar` in the sidebar and the reading pane | The sidebar's bar carries the large title Agents. The reading pane centres its title between Back (phone only) and Info. |
| Agents | media `List`; one `ListItem` link per agent | The kind's glyph on a tinted tile as the media, the name, and the address cut in the middle as the subtitle. The info button is a separate `Button` in the row's `root` slot, after the row's link in the Tab order. |
| Add Agent | `Link` with Framework7 Icons' `plus_circle` | |
| Chats | `BlockTitle` and a media `List` of `ListItem` links | The open chat is the selected item, washed in the tint. No Chats is centred under the heading. |
| Loading | Framework7 skeleton text and blocks in the places of the agents, Add Agent, the Chats heading and the chats, and of the transcript | The real rows land in the same boxes. |
| Empty and failed states | `Block` with an `Icon`, a heading and the message, centred in the reading pane | No Chat Open, Start a Chat and Nothing to Show. |
| Transcript | Framework7 `Messages` with a sent `Message` for each of the person's messages | The agent's name and tile, its words, the tool row, notes and Working… (`Preloader`) are product rows in the same column. Agents lays the column out itself, so the Messages module is not started. |
| Plan, request and Chat unavailable | `Card` | Each card is a region named by its heading. The request's options are small round `Button`s: Allow Once filled, Always Allow tonal gray, Decline plain. |
| Composer | a resizable textarea `Input` and a round filled `Button` in the reading pane's bottom `Toolbar` | Send becomes Stop while the agent works. With no provider the field and Send are disabled. |
| Info | a `Popup` with a `Navbar` (the agent's name, Done), an inset strong `List` of the registration's values and a filled Edit Agent `Button` | |
| Add Agent and Edit Agent | the same `Popup` with Cancel and Save in its bar, an inset `List` of the three kinds, then inset `ListInput`s for Name, Address and Work folder | Remove Agent is a red tonal `Button`. |
| Discard and Remove | `Dialog` with the safe choice first and the destructive one in red | Focus starts on the safe choice. |

## Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the SF Symbols. The nearest glyphs are `globe`, `cube` and `greaterthan_square` for the kinds (there is no terminal, as in the launcher); `info_circle`, `plus_circle`, `chevron_left`, `arrow_up` and `stop_fill` for the controls; `list_bullet_below_rectangle` for the plan; `checkmark_circle_fill`, `smallcircle_fill_circle` and `circle` for the steps; `hand_raised_fill` for the request; `wrench` for the tool row (there is no wrench and screwdriver); and `bubble_left_bubble_right`, `cube` and `exclamationmark_triangle` for the empty states.
- **Bars.** The phone uses the shared frame's 54 px iOS bar (`src/ios.css`) with Back in its glass capsule on detail screens. The root list places Add Agent at the trailing edge of the bottom collection toolbar. On the phone, the sidebar's large title collapses into the compact bar as the registry scrolls. Framework7 does that only inside its router, so `src/collection.js` turns it on for the static pane. From 700 px the bars are the iPad card's 60 px with plain tinted items, padded 8 px so the items stay 44 px tall, and the large title sits under the bar, as on the iPad card.
- **Sheets.** Info and the editor are Framework7's popup. It fills the phone's screen, and from 630 px it is a centred sheet 420 px wide. The Kit drew them as native modal dialogs. Info's Done sits in the bar, and its values are rows with the value at the trailing edge.
- **Alerts.** Discard and Remove are Framework7's iOS dialog. Their two choices are stacked, the safe one first, because "Discard Changes" does not fit beside "Keep Editing" in Framework7's alert width.
- **Dark appearance.** The card has no dark picture. The shared dark blue, #409cff, is light, so the filled controls on it carry black labels (7.4:1, where white would be 2.8:1).
- **Type and metrics.** Framework7's iOS font stack and its list, button and message metrics replace the Kit's where the two differ by a few pixels. The card's proportions are kept: the sidebar is 283 of 1032 and scales with the window, rows are 48 px on 34 px tiles, the transcript and composer sit 54 px in from the iPad's reading pane and 16 px on the phone, and the options are 29 px capsules with 44 px targets.
- **Status bar.** The web viewport has no OS status bar, so content starts at the top of the window.

## Keyboard and focus

- Safari leaves links and buttons out of the Tab order unless they set `tabindex`. `src/main.js` gives every link, button and field without one `tabindex="0"`, again whenever Framework7 removes a re-enabled link's `tabindex`.
- Framework7's `Button` draws `disabled` as a class alone. The disabled Send also sets the button's own `disabled`, so Tab passes over it and it is announced as disabled. A disabled bar link (Save) leaves the Tab order with `tabindex="-1"` and `aria-disabled`. The unavailable kinds, Container and Program, do the same, so an enabled link never sits inside a visually disabled row.
- Bar items and rows are links with the button role, so Space presses them as well as Enter. The alert's choices are Framework7's own buttons, in the Tab order.
- Framework7 removes the outline from links and buttons. Agents draws a 2 px tint ring inside every focused link and button.
- While the sheet or an alert is open, the window behind it is inert, and the sheet is inert behind an alert. Tab stays in the front-most control. Opening the sheet focuses its heading (the editor) or Edit Agent (Info) once it has opened. Closing it returns focus to the control that opened it once it has closed; saving moves focus to the saved agent's row.
- Escape closes the front-most control: the alert, then the editor (asking first if it has changes), then Info.
- The composer comes after the transcript in the DOM, so Tab and screen readers meet it last, as on screen. Framework7 offsets only page content that follows a bottom toolbar, so `src/style.css` sets the reading pane's offset itself.
- When a breakpoint change hides the focused control, focus moves to the detail title in the single-column layout, or to the open row beside the detail (story 020). The Fleet UI Kit did this before. Agents now does it in `agents.svelte.js`.

## Transient controls

The sheet's popup carries a key. It closes once neither Info nor the editor is shown, and it is unmounted only when Framework7 reports it closed. Info or the editor asked for while the popup closes opens a fresh popup. An alert is closed at once, without its transition, when the sheet or another alert replaces it, and its close handler acts only for the alert that is still current. Reduced motion turns the transitions off. `rapid_dismissal` in the browser checks dismisses and replaces Info, the editor and the Discard alert before their transitions end, with the transitions on, and then checks that nothing is left open and focus is back where it started.

Framework7 Svelte 9.4's `ListItem` passes an `onclick` to both its `<li>` and its link, and its `Messagebar` reads `event.detail[0]` from the field's native input event, which throws on every keystroke. Rows listen on their link (`linkClick` in `src/attachments.js`), and the composer is a bottom `Toolbar` with Framework7's textarea `Input` and a `Button`.

## Software keyboard

The window ends where the visual viewport does, so the composer stays above a software keyboard (`followKeyboard` in `agents.svelte.js`). The browser checks approximate the keyboard with a shorter viewport.

## Unshipped historical files

The Fleet UI Kit dependency, build hooks, imports, `ui-*` elements, Kit CSS, the Phosphor glyphs and the Kit's notices are gone. `app/public` is the Vite build and is not tracked.

The screenshots in `designs/images/agents-fleet-*.png` record the Fleet UI Kit build, and the [approved baseline](approved.md) describes it. They are not shipped and are kept unchanged. The Framework7 evidence for this change is attached to [#1](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-agents/-/issues/1) and its merge request.

## Verification limits

The browser checks run in emulated viewports in headless Chromium and WebKit, not on a physical iPhone or iPad. The software keyboard is approximated by a shorter viewport. Real iOS keyboard behaviour, touch latency, VoiceOver and the true safe-area insets are untested. The chat states are proved against the fixture provider (`CapableRegistry`), because the node has no operator-approved ACP provider.
