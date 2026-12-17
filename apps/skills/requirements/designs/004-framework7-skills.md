# Skills on Framework7 Svelte

The browser implements the [approved Skills card](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/main/design/2026-12-03-migration-review/07-skills.png) on Framework7 Svelte with its iOS theme. It keeps the purple accent, the grey Library beside a white list and a white reader, 38 pt tiles in the list and the 48 pt tile in the reader. From 900 px the Library, list and reader share the window. From 700 to 899 px the list and reader stay, and the Library opens over the list from its bar. Below 700 px Library, list and reader form a stack with Back to the previous screen (decision 005). Desktop windows use the iPad composition. Stories 001–013 continue to govern behaviour.

The app follows the [portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md) and uses the launcher's stack: `framework7` and `framework7-svelte` 9.4.0, Svelte 5.59.2, Vite 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2. They are pinned exactly, with the same lock entries. `framework7-icons` 5.0.5 supplies the glyphs. The owner's choice of Framework7 supersedes the Fleet UI Kit requirement in [Fleet Skills migration](003-fleet-skills.md).

`src/main.js` installs Framework7's lite core with only the modules Skills uses: Searchbar, Popover, Popup, Dialog, Toast and Input. It then calls `Framework7.use(Framework7Svelte)` and mounts `App.svelte` with Svelte 5's `mount`. The App has the iOS theme, follows the system appearance, and uses the card's `#6437a8` as its primary colour. The Chip and Skeleton stylesheets are bundled without their modules.

## Framework7 controls

| Part of the window | Framework7 |
| --- | --- |
| Library, list and reader | A View and Page per pane, each with a Navbar and PageContent |
| Library rows | Menu List with ListItem links (selected state for the current tag), Icon, BlockTitle (TAGS) |
| Skill rows | Media List (inset) with ListItem links; the tile is Skills' own, with an Icon |
| Search | Searchbar (inline, custom search, no backdrop), opened by Find a skill |
| Properties and Files | BlockTitle, strong inset Lists, Chips for the version and tags, ListItem links for files |
| Preview and Source, Write and Preview | Segmented (strong) with Buttons as tabs |
| Skill actions | Popover with a menu List |
| Add Skill, Add File, Rename Skill, Rename File | Popup with ListInputs: a centred sheet on iPad, the full window on a phone |
| Delete Skill, Delete File, Discard Changes | Dialog |
| Editor | Popup (full screen on tablets too) with a Navbar |
| Saved, Copied and deleted | Toast, with a visually hidden status region for screen readers |
| Loading | Skeleton text in the real rows' boxes |
| Empty and failed states | Block, Icon and a filled round Button |

`src/style.css` holds only what the card customises. It sets Framework7's theme variables and styles Skills' own classes (`skills-*`), and never restyles a Framework7 component class. `check-fleet-reuse.mjs` in neocloud-apps at e8377576 passes for this repository. The release ships no Fleet UI Kit code, elements, styles, fonts or icons. `notices.txt` names every package whose code the bundle carries, with its licence text. Each package is read from its own directory, so dom7's nested `ssr-window` 4.0.2 and the root `ssr-window` 5.0.1 appear separately, as do Markdown-it's `entities`, `linkify-it`, `mdurl`, `punycode.js` and `uc.micro`. `tests/unit/notices.test.js` checks that list against the bundle.

## Conformance with the approved card, 14 December 2026

Measured at 1032 × 1376 against the card's iPad and at 393 × 852 against its iPhone. The [browser suite](../../tests/browser/check_skills.py) asserts each row.

| Area | Card | Now |
| --- | --- | --- |
| Columns | Dividers at 198 and 458 of 1032, scaling with the window | Same: the panes are `100vw × 198/1032` and `100vw × 260/1032`. From 700 to 899 the list is 260 and the Library opens 238 wide over it |
| Library | Grey, All Skills then TAGS in name order, counts at the trailing edge | Menu List on `#f2f2f7` (`#1c1c1e` in dark). The current row uses the purple wash. Tags are in name order (story 012) |
| List bar | Title at the leading edge, the count under it centred 57.5 down, hairline at 81 | Same, inside Framework7's Navbar |
| Skill rows | 38 pt tiles, name, a Footnote 13/18 description over two lines, tags in the accent, version and files; 119 pt pitch from 91 | Same metrics. Framework7's media list clamps the description to two lines |
| Reader bar | Title at the leading edge, ••• at the trailing edge, hairline at 57 | Same; the 48 pt hero sits 21 under the bar |
| Properties | Description, then the version and tags as 24 pt pills | Chips 24 tall, each a 44 pt target |
| Files | Monospaced paths with chevrons | ListItem links. A path is cut in the middle so its file name stays (decision 009) |
| Preview and Source | A 32 pt capsule | Framework7's strong Segmented, 32 tall, with a 44 pt press area |
| Reading text | A subheading 10 under a paragraph | Same |
| iPhone reader | Title centred between round glass buttons | Framework7's iOS bar: glass Back, Edit and ••• with the title centred |
| Accent | `#6437a8`, `#c8a7ff` in dark | The App's primary. Framework7 keeps one primary in both appearances, so `src/style.css` sets the dark one with Framework7's own shade and tint steps |

### Design notes for the product owner

Recorded under the product owner's rulings of 13 December 2026 ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md#product-owner-rulings-13-december-2026)).

- **Search on the iPad and desktop list (story 003).** The iPad card's list bar draws only Add Skill. Story 003 needs search, so the list bar keeps Find a skill beside Add Skill from 700 px, and the field opens under the bar.
- **Edit and More on the phone reader (stories 007, 011 and 013).** The iPhone card's reader bar draws only Edit. Delete Skill, Copy Text, Add File and the renames are in the Skill actions menu, so the phone reader bar shows Edit and ••• (Skill actions).
- **Tags in name order (story 012).** The card's sample Library lists release, quality, writing. Story 012 lists tags in name order, so the build lists quality, release, writing.

### Material differences

These come from Framework7's own iOS metrics and controls. They are not restyled.

- **Bars.** Framework7's iOS bars are translucent and fade into the page. The card's bars are opaque. The iPad bars keep plain buttons in the accent; the phone's are Framework7's round glass buttons.
- **Type.** Framework7's iOS font stack: San Francisco on Apple devices, and the platform's sans-serif elsewhere. The Fleet UI Kit bundled fonts; nothing is bundled now. In the Linux CI browsers the fallback font is wider, so one sample description runs to its two-line clamp.
- **Glyphs.** Framework7 Icons in place of SF Symbols: `square_stack_3d_up`, `tag`, `checkmark_seal`, `doc_text_search`, `doc_text`, `ellipsis_circle`, `square_pencil` and `sidebar_left`. Framework7 Icons has no `doc.badge.plus`, so Add File uses `doc_append`. The phone list's way back to the Library is a chevron.
- **Library rows.** A menu list keeps 4 px above and below each 44 pt row, with 10 pt corners on the selected row.
- **Skill actions.** A Popover beside the ••• button with no open or close animation. This follows the launcher's finding: a late transition callback must not reach a menu that has already closed. Escape, the arrow keys, Home, End, Enter and Space work in the menu.
- **Discard Changes.** The prototype's action sheet anchored to Cancel is a Framework7 Dialog with Keep Editing and Discard Changes. Its buttons are given the button role and keyboard focus, and Escape keeps editing.
- **Forms.** A Popup with Cancel and the verb in its bar, as on the prototype's form sheet. A centred sheet on iPad and the full window on a phone.
- **The Library from 700 to 899.** A pane of Skills' own, sliding over the list with a scrim. A Framework7 Panel would need to be docked from 900 and become the phone stack's first screen below 700. Panel cannot do both, and framework7-svelte 9.4.0's Panel misreports its docked state when the breakpoint changes (found in Notes).
- **Status bar.** The card includes the device status bar. In the browser the window starts at the safe area.

### Framework7 gaps handled in Skills

- **Left-aligned titles.** framework7-svelte aligns every bar's title with one app parameter. The phone card centres its titles and the iPad card puts them at the leading edge. Wide panes therefore draw their heading row inside the Navbar (`Bar.svelte`), and Framework7 centres only its own `.title`.
- **Centring after a change.** An iOS bar centres its title by measuring its sides, but only as a page mounts and as the window resizes. A pane shown later (the phone stack's next screen), a new title or a new button would leave the title off centre, so each phone bar measures again when it or one of its parts changes size.
- **Links in the Tab order.** Framework7's Link draws `<a href="#">`. Safari and macOS WebKit leave links and buttons without `tabindex` out of the Tab order, and screen readers call it a link. Every bar and form button sets the button role and `tabindex="0"`, and responds to Enter and Space (`src/elements.js`). A disabled Save or form verb has `aria-disabled` and `tabindex="-1"`. Framework7's plain Buttons (Try Again, Add Skill) set `tabindex="0"`. Skills has no toggles. The suite asserts that every visible link and button carries a `tabindex`, and that nothing inside a disabled control is reachable.
- **Spans and divs as buttons.** A Dialog's buttons are spans and a Chip is a div, so they get the same role, Tab stop and keys.
- **Pressed controls are not focused.** Safari does not focus a button or link that is clicked. A form, question or the editor therefore returns focus to the control pressed to open it, or else to the focused one.
- **Popups have no focus trap.** Behind a form, a question or the editor the window is `inert`, as behind a native modal.
- **Segmented clips its buttons.** The press area around Preview and Source (`ModeSwitch.svelte`) makes each segment a 44 pt target.
- **Escape before a menu opens.** A key pressed before the Popover could open would otherwise be lost. Escape closes an open menu wherever focus is, and stops one still on its way.
- **The Toast's instance.** With `destroyOnClose`, Framework7 deletes a closed Toast's parameters. The app forgets the instance when it closes, so a later confirmation never closes a destroyed one.
- **Chevrons and the View.** A list's chevron is a glyph drawn as generated content that browsers read into the row's name. The chevron variables give it empty alternative text. framework7-svelte's View passes no other props, so each pane wraps its View in a `section` or `aside` that carries its name, test ID and `inert`.
- **The Searchbar's name.** The Searchbar names its field by its placeholder. Skills names it Find a skill and gives it the id that the search button controls.

## Running app


Captures of the build at 7ba325e from the browser suite's fixtures, uploaded to GitLab. The tracked `images/skills-fleet-*.png` and `../approval/actual/*.png` captures are historical, from the earlier builds.

- 402 × 874: [Chromium light](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/a23b55d1527edba36d79ca6dc5b88c7f/skills-chromium-review-402x874-light.png), [Chromium dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/b50e7e872efee7cd7656df29b92e75d3/skills-chromium-review-402x874-dark.png), [WebKit light](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/45035bf06ad1e0a4bcf97b8097f4ba3f/skills-webkit-review-402x874-light.png), [WebKit dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/67b9a2661d2f72206e34b8d072fe646a/skills-webkit-review-402x874-dark.png)
- 874 × 402: [Chromium light](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/64793b09d57701bec718ac4a8de2bcd8/skills-chromium-review-874x402-light.png), [Chromium dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/b086328190f3670eee9d603033adacab/skills-chromium-review-874x402-dark.png), [WebKit light](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/53b5fd240e88c9f7b3bb148c3a9f19fb/skills-webkit-review-874x402-light.png), [WebKit dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/ea496c21b2dd7e1a961dc376ff2495b3/skills-webkit-review-874x402-dark.png)
- 834 × 1210: [Chromium light](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/0f6b4eb3f536e8c87f05802fbd2df881/skills-chromium-review-834x1210-light.png), [Chromium dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/6af9150bef3fe47a159334945e0bddce/skills-chromium-review-834x1210-dark.png), [WebKit light](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/6ced0eb65e1b04e0bbd2cd0d754eb5fc/skills-webkit-review-834x1210-light.png), [WebKit dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/5d0ec8ccd8fa997740f6e78ffdf51f06/skills-webkit-review-834x1210-dark.png)
- 1032 × 1376: [Chromium light](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/6d6ec97dcd1aeb4bdbe53f4f244b08ad/skills-chromium-review-1032x1376-light.png), [Chromium dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/cd641f5e100fa7150faaa38fcebe68ad/skills-chromium-review-1032x1376-dark.png), [WebKit light](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/44c77e9b4019830a3c84502f3981e2a1/skills-webkit-review-1032x1376-light.png), [WebKit dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/2a33e344fb9a34490198e09a008962bc/skills-webkit-review-1032x1376-dark.png)
- 1280 × 900: [Chromium light](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/bb645a344843ee04ad8c77e7a24ca991/skills-chromium-review-1280x900-light.png), [Chromium dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/a441a45ea1fe68a28f939d6e35db59c6/skills-chromium-review-1280x900-dark.png), [WebKit light](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/9f846a65d3ddb6b52eb22b1ec1b72bd5/skills-webkit-review-1280x900-light.png), [WebKit dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/88438d68ff4b084ce40515a3da9de46c/skills-webkit-review-1280x900-dark.png)
- Chromium: [the card sample at 1032 × 1376](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/a5817f2f32768c3a68a54ab54d2fa6c6/skills-chromium-card-ipad.png), [at 393 × 852](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/b1050f61fcecac9f1419b32635cae828/skills-chromium-card-iphone.png), [699](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/6bedbc44fdd4e5558697baf8cbae3263/skills-chromium-breakpoint-699.png), [700](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/189eaa2f0714c1bf1286c28402983d86/skills-chromium-breakpoint-700.png), [899](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/44fbb566c12935c03bbda95b87bc839e/skills-chromium-breakpoint-899.png), [900](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/14d112ec237e3ba1b5ebdcd4485d78b4/skills-chromium-breakpoint-900.png), [the Library over the list](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/c1fefa186032c01c55e59ebdf9c69598/skills-chromium-tablet-overlay-geometry.png), [long content on a phone](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/07a356043cbfbba68925f78fff64e2f6/skills-chromium-long-content-phone.png), [and wide](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/067d57969bb5efd8b02d68c1cf25ccf4/skills-chromium-long-content-wide.png), [the software keyboard stand-in on a phone](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/4463153206bf2738ef31fe803e6976c4/skills-chromium-software-keyboard-phone.png), [in landscape](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/cff509c42b8499bc3572d2362b0bc674/skills-chromium-software-keyboard-landscape.png), [on a tablet](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/8e4c7771859ed77d930135e182edc443/skills-chromium-software-keyboard-tablet.png), [loading](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/ef3c994b0f6906304008ad0262c58382/skills-chromium-loading.png), [360 × 420 in dark](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/a93259ae4de6dfc50584636d25789693/skills-chromium-minimum-dark.png)
- Spotlight on the card sample fixture: [1440 × 1080](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/b54837f6876abee5e5d6201599d01645/skills-wide.webm), [402 × 874](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-skills/uploads/a2eebee2457f6c39d107132d2512b907/skills-phone.webm)

The [browser suite](../../tests/browser/README.md) covers the review sizes 402 × 874, 874 × 402, 834 × 1210, 1032 × 1376 and 1280 × 900 in light and dark, the 699/700 and 899/900 breakpoints, and 360 × 420. It checks touch and keyboard navigation, the Tab order and disabled states, focus across breakpoints and after every modal closes, scrolling of the list and reader, long names and paths, state kept while rotating, rapid dismissal of the menu, forms, questions, editor and Library, and a stand-in for the software keyboard.

## Verification limits

The browser suite runs in Chromium and WebKit, the same engines as CI, with touch emulation and a desktop keyboard. No physical iPhone or iPad was used. Playwright's WebKit on Linux does not reproduce macOS Safari's keyboard setting that skips links and buttons. The suite instead requires an explicit `tabindex` on each of them, which Safari honours. A desktop browser cannot raise the software keyboard. The suite shrinks the visual viewport by a keyboard's height while the layout viewport stays, as iOS does. It then checks that the editor fits above the keyboard with its line being typed in view, its draft kept and focus held. This has not been verified on a device. The shared dev node's skills are not fixtures. The dev recording only reads them, and the populated, empty, loading and failed states are shown from the fixture.
