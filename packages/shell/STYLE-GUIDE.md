# NeoCloud style guide

The house look for every NeoCloud app. It starts from the decisions made while building the shell (`@neocloud/shell`) and
its Notes demos, and grows as more are made. Each rule says what to do, why, and where the shell already does it, so an
app built on the shell gets it without thinking about it. When an app's approved design (its SwiftUI prototype) says
otherwise, the design wins for that app; note it in the app's README.

**iOS 18 settles open questions.** Where this guide doesn't decide something, do what iOS 18 does, checked on the iOS 18.6
simulator, not from memory. The rules below that depart from iOS 18 (compose in the bar, no bottom toolbar for one or
two actions) are deliberate house decisions.

## The bar

1. **One bar style: a solid bar.** A bar of one fixed colour (`#F9F9F9` light, `#1C1C1E` dark), not a translucent
   material or glass, with a small, centred title and the screen's actions in it, the same at the top of the content as
   when the content scrolls under it. No large titles.
   *Why:* calm and predictable on every screen, and nothing about the bar changes as you scroll.
   *Shell:* `nc-stack` (the kit's `opaque` bar in `--nc-bar-background`). The shell has no large-title bar: a large
   title would break this rule, so no design asks for one.
2. **The bar ends cleanly.** At the top of the content there is no hairline, border or divider between the bar and the
   page: the bar finishes and the page's ground begins.
   *Shell:* the bar's hairline only shows once content scrolls under it.
3. **The search field is not part of the bar.** It sits on the page's ground below the bar, with space between them
   (10 pt), and the list's first header close under it (20 pt to the header text). Don't put it inside the bar, and
   don't tuck it up against the bar's edge.
   *Shell:* `nc-search` in an `nc-screen` (`--nc-search-lift: 0px`, `--nc-search-after: -10px`).
4. **Actions live in the bar, not a bottom toolbar.** The screen's primary action (compose, add) is the outermost item
   at the trailing edge (top right), as iOS places it; secondary actions sit to its left, with ⋯ menus holding the rest
   (sort, filter, pin, delete). Don't use a bottom toolbar for one or two actions.
   *Shell:* `nc-bar-item` (trailing by default). The first trailing item is the outermost, so write the primary action
   first.
   *Selecting several items* (iOS 18, Files): Select All takes the leading place, Done the trailing one, and the
   actions on the selection sit in a bottom toolbar. Where there is no Select All (Reminders), the back button stays.
5. **The bar's surroundings match it.** The strip behind the status bar, and Safari's band around its address bar, are
   the colour of the bar, in light and dark. No grey band, no blocky step.
   *Shell:* `nc-app` keeps them in step (theme-color, page background, Safari's edge sampling).

## The status bar and install

6. **Default status bar.** No `apple-mobile-web-app-status-bar-style`: the app starts below the status bar.
   *Why:* with black-translucent, iOS 27 fades the top of the page, blurring the bar's own buttons.
   *Shell:* `@neocloud/pwa` writes the page head; don't add the tag. (Measured in apps/pwadebug; see its README.)
7. **Installed apps open on the launcher's colours with their own icon**, full screen, and the page doesn't zoom.
   *Shell:* `@neocloud/pwa` (manifest, icons from `app-icon.mjs`); `nc-app` stops pinch and double-tap zoom.

## Colour and light

8. **Light and dark follow the system, live.** Switching appearance repaints the app at once, without a reload.
   *Shell:* `nc-app`.
9. **No HDR whites.** Nothing on screen is brighter than the page's white. Materials and effects stay within standard
   range, so an HDR phone shows the same whites as a screenshot.
   *Shell:* the kit's material recipes are capped at white.
10. **Grounds:** grey (grouped) for lists of places and settings (folders, mailboxes, lists of lists), with rows in
    rounded inset groups; white (plain), edge to edge, for a page of text (a note, a message), a checklist (iOS 18
    Reminders) and a list of people (iOS 18 Contacts).
    *Shell:* `nc-screen ground="grouped|plain"`, `nc-list` (insetGrouped by default).

A list's own colour (a Reminders list's) tints its title and its add button, not the back button or the bar's other
items, which keep the app's tint (iOS 18 Reminders).

## Lists

11. **Rows say what's inside them.** A place's row carries its symbol, its name, a count in grey and a chevron. An item's
    row has its title over a second line in grey: its date, then the start of its text.
    *Shell:* `nc-row` (`symbol`, `value`, `accessory="chevron"`, `subtitle`).
12. **Pinned first.** Pinned items have their own section at the top of a list.

## Movement

13. **Screens slide, nothing jumps.** Push and pop slide the whole screen, as UIKit does. During the slide the bar keeps
    its background and its size; only the title and buttons cross-fade. No line, band or flash appears and disappears.
    *Shell:* `nc-stack`.
14. **Going back is instant to start.** The back button and the edge swipe both work, and the screen underneath is
    already drawn (its rows, icons and scroll position) as it slides in.
    *Shell:* `nc-stack` keeps covered screens laid out.
15. **No overscroll.** Content stops at its ends: nothing rubber-bands past the top or bottom of a screen.
    *Why:* a bounce shows whatever is behind the screen (a black gap under the bar), and the page around a web app's
    screens would bounce as well. Don't paint over the gap; prevent it.
    *Shell:* the kit's window sets `overscroll-behavior: none` on the page, and its scrollers (screens, collection
    views, scroll views) use it too.

## Editing

16. **New things open ready to use.** A new note opens with its text focused and the keyboard up. Its first line is its
    title.
    *Shell:* an `[autofocus]` field in an `nc-screen` is focused as the screen comes on top.
17. **The keyboard never hides the bar.** The bars stay on screen above the keyboard.
    *Shell:* `nc-app`.

## Feedback

18. **No toasts.** iOS 18 has none: show the result where it happened (the row changes, goes, or says so), and use an
    alert when the person must know or decide something. Don't add a passing banner for "Copied" or "Deleted".

## iPad

19. **Three columns, as iPadOS Notes.** Places (folders, filters), the list, and the open item. The places column is
    white rows in rounded groups on the grey ground, as on the phone (rule 10), with the open place highlighted; not the
    sidebar list style. At rest the places column is hidden and the list sits beside the item. The sidebar button at the leading edge of the list's bar shows
    and hides the places column. The expand button (two diagonal arrows) at the leading edge of the item's bar hides
    the list, so the item fills the window; it then shows the collapse arrows, which bring the list back. Where the
    window is too narrow for two columns (an iPhone, a narrow iPad window), there is one column: places behind the
    list's back button, and neither button shows.
    *Why:* the list is what you move through; the item is what you read. One tap gives the item the whole window.
    *Shell:* the kit's `nc-split-view-controller` (`split-style="tripleColumn"`), an `nc-stack` in each column and the
    phone's in `compact` (Patterns/iPad split view).
20. **Compose sits top right of the rightmost panel.** On iPad the primary action (compose, add) is the outermost item
    of the item's bar, whether an item is open or the panel is empty ("No Chat Open"); the list's bar keeps its ⋯. On
    iPhone it's in the list's bar (rule 4).

## Open questions

- A text editor's toolbar (Notes' checklist, attachments, markup) against rule 4: not settled, because iOS 18 Notes isn't
  on the simulator to check.
- Chats and Assistants are on the shell, but their prototypes keep the search field closer under the bar than the
  shell puts it (each README says so): whether the prototypes follow the shell's place is open.
