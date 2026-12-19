---
type: story
importance: "Must have"
---

# Install the reference configuration

As someone building a NeoCloud app, I want one app that is installed exactly as every app ships, so that I can check on a real device that the shared install configuration still works before blaming my own app.

## Acceptance criteria

- PWA Debug is built with the shared tooling (`webApp()` in `packages/tooling/web-app.js`) and the kit's window, with nothing added for itself: its manifest, head tags, icons and window behaviour are the ones every app gets.
- Added to the Home Screen from Safari, it opens on its own, full screen, with its own icon and name, and starts on its home screen.
- The home screen says how it is running (installed or in a browser tab) and summarises the viewport, the screen and the safe areas, and each summary opens the full readout.
- A Configuration screen shows the manifest the page links to (fetched, as JSON) and the install tags in the page's head, as the browser sees them.
- In light and dark, the colour behind the status bar, and in Safari behind its bars, matches the screen on top (the kit's `ui-window` keeps them in step).
