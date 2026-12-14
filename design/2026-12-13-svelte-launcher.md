# The launcher on Svelte and Framework7, 13 and 14 December 2026

The product owner first chose option A in [neocloud-apps#1](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/issues/1): the desktop moved to Svelte 5 and Vite 8 on the Fleet UI Kit. On
14 December the owner chose a new stack for the portfolio, Framework7 Svelte with its iOS theme, and retitled the issue. That
choice supersedes the Fleet UI Kit requirement in older decisions
([portfolio decisions](2026-12-12-portfolio-decisions.md#every-app-is-a-svelte-app-on-framework7)). The Svelte port
stays: the registry, icons, wallpaper, app paths, standalone installation, Home Screen, Search, window state, menus and
[!6](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/merge_requests/6)'s phone fixes. Only the UI layer changes.

## Baseline

The [approved packet](2026-12-03-migration-review/README.md) covers the fifteen product apps and has no launcher card. The launcher's baseline is its own look before the migration, including the iPhone changes from [!6](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/merge_requests/6): the wallpaper, the lit app icons, the search field under the grid, the window bar and its ••• menu, and the phone layout.

## The stack

- `framework7` and `framework7-svelte` 9.4.0, `svelte` 5.59.2, `vite` 8.4.0 and `@sveltejs/vite-plugin-svelte` 7.3.2,
  pinned exactly in `package.json` with the lockfile. `framework7-icons` 5.0.5 supplies the glyphs.
- `src/main.js` installs Framework7's lite core with only the Popover and Searchbar modules, then
  `Framework7.use(Framework7Svelte)`, and mounts the app with Svelte 5's `mount`. `src/App.svelte` is a Framework7
  `App` with `theme="ios"` and `darkMode="auto"`. Framework7's core stylesheet and the two modules' stylesheets are
  bundled. Lists, Segmented, Buttons and Icons need no module.
- Everything is bundled locally. The Framework7 Icons font ships as its woff2 alone, inlined into the stylesheet,
  because NeoCloud's source storage keeps UTF-8 files. The build's `notices.txt` lists every package the bundle carries,
  with its licence. Each copy counts by its own package directory, so dom7's nested ssr-window 4.0.2 is listed beside
  the root ssr-window 5.0.1.
- **Same origin and CSP.** The page sets no CSP and NeoCloud sends none. The bundle has no `eval` and loads nothing
  remotely. Framework7 inserts one `<style>` element for its theme colours. App iframes keep their same-origin paths,
  `referrerpolicy` and permissions, and the test IDs that the dev preview's recorder uses to open other apps.

## Framework7 controls

| Part | Framework7 | Notes |
| --- | --- | --- |
| Search | `Searchbar`, inline, custom search | The launcher filters the grid. The field keeps its opaque surface, neutral border and 22-pixel rounded ends through Framework7's searchbar variables, without the iOS glass edge. |
| Clear | `Button` with an `Icon` | Framework7's own clear control is a pointer-only span. A Button stays in the Tab order with a 44-pixel target. |
| App and menu glyphs | `Icon` with Framework7 Icons | A tile's glyph is drawn from a `data-glyph` attribute, so the tile's text stays its title (the dev preview's recorder reads it). |
| ••• menu | `Popover` | Opened from the window's ••• button. It closes on Escape, an outside tap, a choice, or when the phone layout changes. |
| Layouts | `Segmented` (strong) with four `Button`s | The selected layout is the active segment. |
| Home Screen, Reload, Close | `List` (menu list) with `ListItem` links | The launcher gives the list's links the `menuitem` role and the list's `ul` and `li` no role, so the popover keeps its menu semantics. |

The launcher's own parts stay its own: the lit app tiles on the wallpaper, the window chrome, stage and snap preview,
the resize grip and the Home bar. They use Framework7's text and theme colour variables where they need a system colour.

### Material differences from the prototype

- **Glyphs.** Framework7 Icons replace the Phosphor glyphs. Most registry names are Framework7 Icons names. Three older
  names take the nearest glyph: `book_closed` draws `book`, `magnifyingglass` draws `search` and `terminal` draws
  `greaterthan_square`. Unknown names draw `app`.
- **The menu's surface.** Framework7's iOS popover is a translucent glass surface with 32-pixel corners, and its rows
  use Framework7's menu list metrics. The launcher supplies the root's popover backdrop itself, transparent, so a menu
  does not dim the windows.
- **Type.** Labels and the empty state use Framework7's iOS font stack at the iOS caption and subheadline sizes, 12 and
  15 pixels.

## Keyboard and focus

Safari leaves buttons out of the Tab order unless they set `tabindex`. The window menus, Clear and the Home bar set it.
In a menu, the arrow keys move between the choices, Enter or Space chooses, and Escape closes and returns focus to the
••• button.

## Phones on their side

The [!6](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/merge_requests/6) review found that a phone in landscape (874 × 402) got desktop windows and the Home bar, because the layout only checked for widths under 700 pixels. A phone is now also a touch screen shorter than 500 pixels. Tablets in either orientation and desktops keep windows.

## The retired kit bundle

The Svelte port left the generated kit bundle `app/public/uikit.js` (3,141,443 bytes) and `uikit-notices.txt` unused at
their Git paths, with the Home Screen PNGs and manifest. The Framework7 change removes the kit from the working app:
its dependency, build hooks, imports, elements and styles. These two historical files stay. Barricade reviews each
file's diff with `git diff --no-renames`. Deleting or moving the bundle gives one patch too large to review, and moving
the PNGs gives binary patches. Packaging ships only the clean Vite build in `build/public/` (README: The retired kit
bundle). Removing the files needs its own agreed review path.
