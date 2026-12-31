# PWA Debug

The reference install configuration for NeoCloud web apps, with the tools for debugging how they install and lay out on
iPhone, iPad and desktop. App id `pwadebug`, served at `/apps/pwadebug/`.

**PWA Debug is a standing exception to how apps are built here** (`.claude/skills/neocloud-apps-skill/`): it is a
debugging tool, not a product app, so it is built its own way and isn't rebuilt on the shell.

## The known good configuration

PWA Debug installs exactly as every app does: `@neocloud/pwa`'s `pwa()` (manifest, icons and install tags; the same
plugin `neocloudApp()` wraps) and the kit's window (safe areas, the keyboard, the colour behind the status bar and
Safari's bars). It adds nothing of its own to either, so installing it checks what apps ship. Change the configuration
in those places (`packages/pwa`, the kit), never here.

## Tools

- **Diagnostics**: every value the browser reports (display mode, window, document, visual viewport, screen, safe areas,
  theme-color, backgrounds, the kit window), live.
- **Edge Colours**: set theme-color, the page background, or fixed bands at the edges to a colour, and see what iOS
  paints behind its bars. The switch hands the bars over from the kit (`nc-window system-bars="manual"`).
- **Keyboard**: the kit's Composer at the foot of a screen, with the viewport readout above it.
- **Install Variants**: the reference configuration with one change each (`variants/list.js`), built as plain pages
  without the kit (`variants/plugin.js`, `variants/probe.js`), each with its own manifest so it can be added to the
  Home Screen on its own. Open one in Safari, then Share › Add to Home Screen. iOS keeps a page's tags as they were when
  it was added, so add it again after a change.
- **Layout variants** (the Layout section of Install Variants): the reference configuration in four frames, to compare
  on a phone: Inner Scroll (a fixed frame whose content scrolls in a box, as the kit does), and the page itself scrolling
  under a Glass Bar, a solid App Bar (Home Assistant's frame) or a Glass Bar with a Tab Bar, and Solid Bar, Default
  Status Bar: the App Bar installed without `black-translucent`, so iOS paints the strip in the bar's colour and draws
  no fade over it. (On iOS 27.2 the fade `black-translucent` brings lies over the page's own bar: its buttons blur.) Page scroll gets iOS's own
  scrolling, tap-the-status-bar-to-top, the fade under the status bar on iOS 27 and Safari scrolling a focused field
  into view; inner scroll gets independent scrolling areas (split views, stacks that keep each screen's place).
- **Log**: every page and variant writes what it saw (loads, viewport changes, focus, colour changes, snapshots) to the
  app's own PostgreSQL database on the server.

## Findings

iPhone 17 Pro simulator, iOS 26.5, December 2026, unless stated. Each variant was added to the Home Screen fresh; iOS
keeps a page's tags as they were when it was added.

- **Drawing behind the status bar.** Only `apple-mobile-web-app-status-bar-style` `black-translucent` does it, and it still
  works for new installs although iOS 26 deprecates it. With it: `innerHeight` 874, the document's client height
  812, the visual viewport 874, safe areas 62 top and 34 bottom, and a fixed `bottom: 0` element reaches the bottom of
  the screen. iOS picks the status bar text to suit the page under it (dark on white, white on black). Without it (the
  reference, which ships without it) the page starts below the status bar: 812 of 874 pt, top safe area 0.
- **The strip above an app that starts below the status bar** is painted by iOS, live, from:
  1. a fixed element covering the middle of the top edge: its background, even when only its colour changes;
  2. otherwise the page's background.

  theme-color doesn't count, in an installed app or in a Safari tab. A kit app's window is a fixed element covering the
  page, so the strip takes the window's own background, not the screen's inside it. That is probably why Assistants'
  strip stayed white over its grey Lists.
- **Safari tabs** paint the bars at the top and bottom from a fixed element at each edge, but read it only when a fixed
  element is added or removed, not when its colour changes. The kit swaps its edge strips for new ones on each screen
  change for this.
- **iOS 18.6 installed apps** start below the status bar and paint the strip in theme-color, live.
- **iOS 27.2 (iPhone, 393 × 852 pt) with `black-translucent`** lays the page out below the status bar (393 × 793, top
  safe area 0, bottom 34) but lets it run up under the status bar, where iOS fades it with the system's soft edge, as
  at the top of a native app. Without it (`default` or none), iOS paints a solid strip above the page, which meets the
  page in a hard line. In a Safari tab the page was 393 × 641.
- **iOS 27.2 lays its fade over the page's own bar.** With `black-translucent` (iOS 27.2 simulator, iPhone 17) the
  page reports 874 pt and a 62 pt top safe area but starts scrolled to −62, and iOS fades about the top 100 pt whatever
  the page does: Assistants' Lists and + buttons blur, as do the Glass Bar and Inner Scroll titles. A native app's
  buttons sit above that fade; a web page's can't.
- **The solid bar is the reference** (style guide rule 1; `bar="solid"`, no `apple-mobile-web-app-status-bar-style`):
  one fixed colour at the top as when content scrolls under, with the small title and the page's actions.
  iOS paints the strip above the page in the bar's colour, the bar starts right below it, and content scrolls under it
  with no fade and sharp buttons (Solid Bar and Classic Bar variants, iOS 27.2).
- **Icons added with `black-translucent` before keep that layout.** On the same phone an older Chats icon draws from the
  top of the screen while reporting 59 pt less than the screen (793 of 852): WebKit bug 313800. The kit's window takes
  the screen's height when the reported height plus the top safe area equals it.
- **An earlier misreading:** a page reporting `innerHeight` 874 while it loads isn't drawing behind the status bar; the
  value settles to 812 (log it after load, as the variants do).

## Reading the log from a computer

With the server's origin in `NEOC2_DEV_ORIGIN`:

```bash
curl -s "$NEOC2_DEV_ORIGIN/apps/pwadebug/api/log" | jq -r '.[] | "\(.page) \(.session) \(.at) \(.text)"'
```

`GET api/log` returns the newest 500 entries, newest first. Writes (`POST`, `DELETE`) need the `x-pwadebug: log` header
and a same-origin request, so only the app's pages make them.

## Commands

- `bun run dev`: the app and the variants on a dev server (the log needs a NeoCloud server).
- `bun run build`: `build/public/`, with the variants under `variants/`.
- `bun run neoc2:stage -- --target dev pwadebug` (from the root): build and check its archive for NeoCloud. Only a person
  deploys it, with `bun run neoc2:deploy -- --target dev pwadebug`.
- `bun run icons`: the home-screen icons (`app-icon/`).

## Requirements

`requirements/stories/`. There is no SwiftUI prototype: this is a developer tool with no Apple app to echo, built from
the kit's existing patterns.
