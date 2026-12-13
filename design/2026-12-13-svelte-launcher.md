# The launcher on Svelte and the Fleet UI Kit, 13 December 2026

The product owner chose option A in #1: the desktop moves to the common stack, Svelte 5 and Vite 8 on the Fleet UI Kit. The Home Screen, Search, window state, menus and rendering are Svelte components. The Kit's Lit elements stay: `ui-search-text-field`, `ui-image-view` and `ui-popover`.

## Baseline

The [approved packet](2026-12-03-migration-review/README.md) covers the fifteen product apps and has no launcher card. The launcher's baseline is its own look before the migration, including the iPhone changes from !6: the wallpaper, the lit app icons, the search field under the grid, the window bar and its ••• menu, and the phone layout.

## From the Kit

- `fleet-base` supplies the base layer, focus ring, type ramp and colour tokens. Icon labels, the empty state, notices and the window menu use the type tokens. The window menu, its layout choices and its destructive action use the label, fill, separator, tint and danger tokens rather than fixed iOS colours.
- The registry's symbol names are registered with `UIImage.registerBundledSvgSymbols`, as in the product apps.
- `keepControlsInTabOrder` keeps the window menus, Clear and the Home bar in the Tab order in Safari.

## Gaps in the Kit

The launcher keeps its own CSS for these parts. The Kit has no recipe for them.

- **Home Screen icons.** `ui-icon-tile` is a pale wash with a tinted glyph for list rows. The launcher draws a lit tile in the app's colour with a white glyph and its title on the wallpaper.
- **Windows and the stage.** The Kit has no desktop window chrome, no snap preview and no resize grip.
- **The window menu's layout row.** `ui-menu` presents a list of actions. It cannot hold a row of layout icons above them, so the launcher fills a `ui-popover` itself.
- **Search on the wallpaper.** The Kit's search field fill is for islands. The launcher keeps the opaque surface and neutral border that !6 set for the wallpaper in both appearances.

## Phones on their side

The !6 review found that a phone in landscape (874 × 402) got desktop windows and the Home bar, because the layout only checked for widths under 700 pixels. A phone is now also a touch screen shorter than 500 pixels. Tablets in either orientation and desktops keep windows.

## The retired kit bundle

The port leaves the generated kit bundle `app/public/uikit.js` (3,141,443 bytes) and `uikit-notices.txt` unused at their
Git paths, with the Home Screen PNGs and manifest. Barricade reviews each file's diff with `git diff --no-renames`.
Deleting or moving the bundle gives one patch too large to review, and moving the PNGs gives binary patches. Packaging
ships only the clean Vite build in `build/public/` (README: The retired kit bundle). Removing the files needs its own
agreed review path.
