---
type: story
importance: "Must have"
---

# Compare how an app frames and scrolls its pages

As someone choosing how NeoCloud apps lay out, I want the same content in different app frames, each installable, so
that I can feel on a phone how scrolling, the status bar, fixed bars and the keyboard behave in each.

## Acceptance criteria

- The Install Variants screen has a Layout section: Inner Scroll (a fixed full-screen frame whose content scrolls in a
  box inside it, as the kit does), Page Scroll Glass Bar (the page scrolls under a translucent bar that sticks to the
  top), Page Scroll App Bar (the page scrolls under a solid fixed header with a shadow, as Home Assistant frames its
  app), Solid Bar Default Status Bar (the app bar installed with the default status bar style, so iOS paints the strip
  above the page in the bar's colour and draws no fade over the page) and Page Scroll Tab Bar (the glass bar plus a tab
  bar fixed to the bottom).
- Each uses the reference install configuration, without the kit, and has its own manifest so it can be added to the
  Home Screen on its own.
- Each shows the same readout, colour controls and log as the install variants, a text field to open the keyboard, and
  enough rows to scroll; it logs where it scrolled to and when the field takes focus.
- Bars run up behind the status bar by the top safe area; the tab bar sits above the home indicator.
