# Launcher components

- AppGlyph translates the registry symbol and colour to decorative artwork. The app name alone labels the button.
- AppTile owns the button and its caption. AppGrid owns the list, its single tab stop and arrow-key navigation. HomeScreen owns search focus and launching the chosen app. Preserve the keyboard origin of each launch.
- WindowActions composes a phone or windowed menu. On phones it offers Home Screen, Reload and Close. Wider windows offer the layout selector instead of Home Screen. Keep the same system typography inside the detached popover.
- WindowMenu owns popover placement, focus restoration and desktop actions. The desktop template places HomeScreen behind the active windows. App owns session startup.

Use Storybook fixtures for rendering and event checks without a live registry. The app-level browser suite checks real desktop transitions and responsive layout.

Arrow keys follow the rendered columns after a resize. A new query resets the tab stop to the first match. A registry refresh that shortens the list keeps the last available item reachable. [Grid checks](../../tests/ui/grid.spec.js) cover phone and desktop geometry, keyboard launch and empty results using a local registry fixture.

See the [Phase 2 layout and interaction checks](phase-2.md).
