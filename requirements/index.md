# Apps launcher requirements

## Add Apps to the Home Screen

When someone adds the launcher from Safari, the Home Screen sheet and saved web app should show the Apps grid mark in the launcher's slate and violet palette.

- The launcher links an opaque 180 × 180 PNG as its Apple touch icon.
- Its web app manifest names the app Apps, opens the launcher in standalone mode, and advertises matching 192 × 192 and 512 × 512 PNG icons.
- The manifest, start URL and icons resolve within the launcher's own app path. An unauthenticated client can retrieve each icon as a PNG.

## Find and open apps

- The launcher loads its UI, registry, and Home Screen assets from its own mount when opened at either `/apps/apps` or `/apps/apps/`, including a revision mount. It also works at the root of a dedicated app host. Opening a slashless URL preserves its path, query, and fragment. The browser sends all launcher asset requests, including speculative preloads, to the launcher mount.
- As a launcher user, I want to find an app from Home quickly so I can open it without scanning every icon.
- The launcher lists registered apps in title order and refreshes the registry without a reload. A rectangular Search control near the bottom of Home expands into a focused “Search apps” field on activation. Cmd/Ctrl+K also opens and focuses search.
- Results scroll above the search controls and filter by title or description. The field stays in place as results change, including when no app matches. On a phone, the field stays above the virtual keyboard and the results remain scrollable in the available space.
- Enter opens the first match. Clear resets the filter and keeps the field focused. Cancel or Escape closes search, restores the full grid and returns focus to the Search button. Opening an app ends the search.
- Opening an app from the keyboard moves focus to its window menu button. Returning Home from the keyboard focuses the front app's tile, or Search if its tile is absent.
- The Search, Clear and Cancel controls have visible keyboard focus and touch targets at least 44 CSS pixels in both dimensions.
- The Home Screen uses the Fleet UIKit search field, system typography and symbols. Existing registry icon names still show matching glyphs. Unknown names use the generic app glyph.
- The launcher uses flat, opaque neutral surfaces in light and dark appearance. Search, app windows, menus and snap previews use solid fills or outlines. App tiles use the registered colors with solid fills and readable foreground symbols.

## Manage app windows

- Each open app has one iframe. Its window can float, resize, go full screen or use either half of the desktop. Dragging to an edge or corner previews a full, half or quarter layout before snapping. Dragging a snapped window away makes it float.
- The Fleet UIKit popover shows the layout choices, Reload and Close. Keyboard users can navigate, select and dismiss the choices.
- Returning Home keeps windows loaded. Choosing an already open app brings the windows back with that app in front. Layout, stacking and Home Screen state are restored across reloads.
- At compact widths, only the front app is visible and it fills the available window area. Split choices and resize controls are unavailable.
- Home and app windows respect the device safe area at all widths. The launcher leaves status indicators to the device and reserves no space for its own clock, version or top search button.

### Launcher appearance

Use a calm editor canvas and clearly separated working areas, drawing on [Fleet's design](https://blog.jetbrains.com/fleet/2024/12/introducing-fleets-new-islands-ui/). Keep the color accent for focus and selection. Place an opaque Search control in its own row below the scrolling grid. On a phone the row stays near the bottom. At wider sizes it aligns with the grid in a centered work area. In active search, use the same row for the UIKit field and Cancel, with Clear inside the field.

## Build and install

- Use the pinned Fleet UIKit source to reproduce the launcher bundle. Package the bundle with the launcher so its controls work without a CDN.
- Keep the PWA grid motif and text-only catalog release compatibility. The browser theme and Home Screen icon colors match the launcher palette.

## Verification

The browser acceptance checks passed in Chromium and WebKit, including both forms of the app and revision mount and the root of a dedicated app host. The phone and tablet checks use a 15-app fixture in both appearances, with modeled safe areas and keyboard viewport changes. The Home Screen asset and catalog archive checks passed.
