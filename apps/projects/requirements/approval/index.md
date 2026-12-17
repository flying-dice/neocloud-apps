# Approved NeoCloud visual baseline

The product owner approved the iPhone and iPad review on 3 December 2026. The
[iPhone baseline](iphone.png) and [iPad baseline](ipad.png) show the board at
402 × 874 and 1032 × 1376 CSS pixels. The
[versioned migration packet](https://github.com/flying-dice/neocloud-apps/blob/bfb6c0c06ed44d9dfe0c6b226ed6769508f802b2/design/2026-12-03-migration-review/README.md)
records the approval across all applications.

The web implementation follows the two-pane iPad workspace and the iPhone
toolbar with a separate Projects screen. Its Board, Issues and Pages selector
is Framework7's segmented control. The iPhone board scrolls inside its own pane.

The [portfolio decisions of 12 December 2026](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md)
extend this baseline to desktop: from 900 points the window keeps the iPad
composition, with the project list scaled from its 220 point width at 1032.
They also move every app to Framework7 Svelte in its iOS theme.

## Review against the card on Framework7, 14 December 2026

The app was compared with the approved card at 402 × 874, 874 × 402,
834 × 1210, 1032 × 1376 and 1280 × 900 in both appearances, and at the
699/700 and 899/900 breakpoints, on Framework7 Svelte 9.4.0 in Chromium and
WebKit. The project list, board lanes, cards, view selector, Add Issue and
toolbar keep the card's placement, grouping, colours and proportions:

- At 1032 the project list is 220 wide, the view selector is a 32-point
  capsule 26 in from the list, the lanes start 18 in and are 250 wide, and
  Add Issue ends 27 from the window's edge with a small plus 10 before its
  label.
- On the iPhone the first lane is 270 wide, 17 in, and the next one peeks.
- While the workspace loads, Framework7's skeleton draws the project list, the
  heading, the view selector and the three lanes in place. When the data
  arrives, the lanes and the selector fill the same boxes.

The material differences that come from Framework7 are recorded in
[Projects on Framework7 Svelte](../designs/003-framework7-svelte.md). In short:
Framework7 Icons replace the SF Symbols, with To Do's dashed ring drawn in
CSS; the card's and project's actions open as popover menus; and the issue,
project and page sheets are Framework7 popups. At 1032 the card titles fit on
one line, as on the card, in Framework7's iOS font stack at medium weight.

The web viewport has no OS status bar, so content starts at the top of the
window. The issue detail and the New Issue sheet are not drawn on the card.
They follow stories 005 and 008 in Framework7's popup.

The shipped browser features and their verification are tracked in
[Use the Fleet Projects workspace](../stories/022-use-the-fleet-workspace.md).
Earlier comparison images are archived unchanged in [actual](actual/).
