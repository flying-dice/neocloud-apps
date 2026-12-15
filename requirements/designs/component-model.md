# Launcher components

- AppGlyph translates the registry symbol and colour to decorative artwork. The app name alone labels the button.
- AppTile owns the button and its caption. HomeScreen owns the list, the single tab stop, search focus, and launching the chosen app. Preserve the keyboard origin of each launch.
- WindowActions composes a phone or windowed menu. On phones it offers Home Screen, Reload and Close. Wider windows offer the layout selector instead of Home Screen. Keep the same system typography inside the detached popover.
- WindowMenu owns popover placement, focus restoration and desktop actions. The desktop template places HomeScreen behind the active windows. App owns session startup.

Use Storybook fixtures for rendering and event checks without a live registry. The app-level browser suite checks real desktop transitions and responsive layout.
