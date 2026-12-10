# Apps launcher requirements

## Add Apps to the Home Screen

When someone adds the launcher from Safari, the Home Screen sheet and saved web app should show the Apps grid mark in the launcher's wallpaper colors.

- The launcher links an opaque 180 × 180 PNG as its Apple touch icon.
- Its web app manifest names the app Apps, opens the launcher in standalone mode, and advertises matching 192 × 192 and 512 × 512 PNG icons.
- The manifest, start URL and icons resolve within the launcher's own app path. An unauthenticated client can retrieve each icon as a PNG.

## Find and open apps

- The launcher loads its UI, registry, and Home Screen assets from its own mount when opened at either `/apps/apps` or `/apps/apps/`, including a revision mount. It also works at the root of a dedicated app host. Opening a slashless URL preserves its path, query, and fragment. The browser sends all launcher asset requests, including speculative preloads, to the launcher mount.
- The launcher lists registered apps in title order, refreshes the registry without a reload, and filters by title or description. Search is available from the Home Screen, the status bar, and Cmd/Ctrl+K. Enter opens the first match and Escape clears the filter.
- The Home Screen uses the Fleet UIKit search field, system typography and symbols. Existing registry icon names still show matching glyphs. Unknown names use the generic app glyph.
- App colors and the launcher wallpaper carry through to the UIKit desktop. Controls are legible in light and dark appearance, at desktop and phone widths.

## Manage app windows

- Each open app has one iframe. Its window can float, resize, go full screen or use either half of the desktop. Dragging to an edge or corner previews a full, half or quarter layout before snapping. Dragging a snapped window away makes it float.
- The Fleet UIKit popover shows the layout choices, Reload and Close. Keyboard users can navigate, select and dismiss the choices.
- Returning Home keeps windows loaded. Choosing an already open app brings the windows back with that app in front. Layout, stacking and Home Screen state are restored across reloads.
- At compact widths, only the front app is visible and it fills the available window area. Split choices and resize controls are unavailable.

## Build and install

- Use the pinned Fleet UIKit source to reproduce the launcher bundle. Package the bundle with the launcher so its controls work without a CDN.
- Keep the existing PWA artwork and the text-only catalog release compatibility.

## Verification

The browser acceptance checks passed in Chromium and WebKit at desktop and phone widths, including both forms of the app and revision mount and the root of a dedicated app host. The Home Screen asset and catalog archive checks passed.
