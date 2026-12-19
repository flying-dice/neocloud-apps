---
type: story
importance: "Must have"
---

# Compare install configurations

As someone working out why two installed apps lay out differently, I want variants of the install configuration that can each be added to the Home Screen, so that I can change one thing at a time.

## Acceptance criteria

- The Install Variants screen lists each variant with what it changes from the reference. At least: Reference (the shared tooling's configuration, with `apple-mobile-web-app-status-bar-style` black-translucent), Default Status Bar (default instead), No Status Bar Style (none at all), Dark Theme (manifest theme and background black, one theme-color without media), No Color Scheme (no `color-scheme` meta), Manifest Only (no `apple-*` tags) and Apple Tags Only (no manifest).
- Each variant is a plain page, without the kit, so it shows what the configuration alone does: it marks the top and bottom of the page with a line, shows the same live readout and the same edge colour controls, and writes to the shared log.
- Opening a variant shows how to add it to the Home Screen (from Safari, Share > Add to Home Screen) and links back to PWA Debug.
- The variants come from the shared tooling's own functions plus each variant's change, so the Reference variant never drifts from what apps ship.
