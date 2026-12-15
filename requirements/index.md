# Apps launcher requirements

## Add Apps to the Home Screen

When someone adds the launcher from Safari, the Home Screen sheet and saved web app should show the Apps grid mark in the launcher's wallpaper colors.

- The launcher links an opaque 180 × 180 PNG as its Apple touch icon.
- Its web app manifest names the app Apps, opens the launcher in standalone mode, and advertises matching 192 × 192 and 512 × 512 PNG icons.
- The manifest, start URL and icons resolve within the launcher's own app path. An unauthenticated client can retrieve each icon as a PNG.

## Find and open apps

- The launcher loads its UI, registry, and Home Screen assets from its own mount when opened at either `/apps/apps` or `/apps/apps/`, including a revision mount. It also works at the root of a dedicated app host. Opening a slashless URL preserves its path, query, and fragment. The browser sends all launcher asset requests, including speculative preloads, to the launcher mount.
- As a launcher user, I want to find an app from Home quickly so I can open it without scanning every icon.
- The launcher lists registered apps in title order and refreshes the registry without a reload. A single directly editable “Search apps” field sits centered beneath the original Home Screen grid. Cmd/Ctrl+K focuses it.
- Results filter by title or description. The field stays in place as results change, including when no app matches. On a phone, the field stays above the virtual keyboard and results scroll above it when space is limited.
- Enter opens the first match. The inline Clear button appears when there is text. Clear and Escape reset the filter and give focus to the field. Opening an app resets the search.
- Opening an app from the keyboard moves focus to its window menu button. Returning Home from the keyboard focuses the front app's tile, or Search if its tile is absent.
- The Search field and inline Clear control have visible keyboard focus and touch targets at least 44 CSS pixels in both dimensions.
- The Home Screen uses the Framework7 Searchbar, the iOS theme's typography and Framework7 Icons. Existing registry icon names still show matching glyphs. Unknown names use the generic app glyph.
- App colors and the launcher wallpaper carry through to the Framework7 desktop. Controls are legible in light and dark appearance, at desktop and phone widths.

## Shell typography

Use the platform system typeface throughout the launcher, including popovers mounted outside the desktop. Match the iOS 27 prototype at the default text size. Use regular 17 px text with a 22 px line for window commands, search and empty results, and medium 13 px text with an 18 px line for app names. Secondary notices use the same 13 px footnote size at regular weight. Keep Framework7 Icons on symbols and monospace on code. Do not change the typography inside the app frames.

## Manage app windows

- Each open app has one iframe. Its window can float, resize, go full screen or use either half of the desktop. Dragging to an edge or corner previews a full, half or quarter layout before snapping. Dragging a snapped window away makes it float.
- A Framework7 popover shows the layout choices as a segmented row, then Reload and Close. Keyboard users can navigate, select and dismiss the choices.
- Returning Home keeps windows loaded. Choosing an already open app brings the windows back with that app in front. Layout, stacking and Home Screen state are restored across reloads.
- On a phone, upright or on its side, only the front app is visible and it fills the whole screen edge to edge: its bar reaches up under the status bar, and the app runs to the bottom edge without a launcher Home bar. Split choices and resize controls are unavailable. A phone is narrower than 700 CSS pixels, or a touch screen shorter than 500 CSS pixels. Turning a phone with an app open keeps the app loaded and edge to edge. Tablets, upright or on their side, and desktops keep floating windows.
- Home and app windows respect the device safe area at all widths. The launcher leaves status indicators to the device and reserves no space for its own clock, version or top search button.

### Installed phone layout

- The wallpaper extends under the system status area and down to the physical bottom edge, even when the standalone layout viewport excludes the status bar. Search sits 12 CSS pixels above the bottom safe area or keyboard, and the app rows are grouped at the top with an 18-pixel gap. Only results scroll.
- On a phone, show three dots at the top centre when an app opens, reloads or comes back to the front. Fade only the dots. Tapping on or near their position opens the menu below in one tap even after the dots disappear. Keep the dots visible while the menu is open and for keyboard focus. Respect reduced motion and light and dark appearance.
- The menu offers Home Screen, Reload and Close. Home Screen keeps the open app loaded.

### Search layout

Keep the existing wallpaper, icons and window styling. Under the app grid, use an opaque Framework7 Searchbar with a magnifier, 22-pixel rounded ends and a neutral border in both appearances.

## Build and install

- Build the launcher with Svelte 5 and Vite 8 on Framework7 Svelte with the iOS theme, at the exact versions the manifest and lockfile pin. The launcher's pins are the fleet's reference. Package Framework7, its stylesheets and icon font with the launcher so its controls work without a CDN, with their licence notices.
- Release the launcher as a sealed Linux x64 package with its original Home Screen PNGs and relative HTML and manifest links. Checks must compare the packaged public assets to the app source.
- Also publish the text-only source archive for existing catalog installs. The source archive keeps its commit-pinned Home Screen icon URLs where the catalog can only import text.

## Verification

The browser acceptance checks passed in Chromium and WebKit at desktop and phone widths, including both forms of the app and revision mount and the root of a dedicated app host. The phone checks use a 15-app fixture with modeled safe area insets and keyboard viewport changes. The orientation checks turn a phone with an open app between portrait and landscape and keep touch tablets and a desktop windowed. The Home Screen asset, catalog archive and window geometry checks passed.

## Shared iOS app frame

- Count each device inset once. The dots sit above the toolbar title in portrait and just below it in landscape, clear of the system gesture area. They take no extra row or space on the right. App actions keep their normal positions, including when launched from the Home Screen. Keep the app loaded on rotation. Older and external apps retain a separate menu.
- A result tap while Search owns the keyboard opens that result. The active app sees the space above the software keyboard. Restore its full height when rotation moves focus from search to a heading, even if the viewport still reports the keyboard. After a tablet rotates, floating windows fit the new stage.
- Use the system status bar over an opaque surface. On installed iPhones the time and navigation controls must stay sharp against both light and dark apps. Avoid a second status-bar shade. Keep the window menu accessible when the keyboard opens.

- In a participating iPhone app, the frame owns the left and right safe areas even when WebKit repeats them inside a pane. The app keeps the bottom inset for its own controls.
- Use the same light and dark blue control tints as the product apps. Keep Home Screen artwork, wallpaper and semantic colours independent.

## Component development

Exercise the production Home Screen tiles and menu in isolation and preserve the full keyboard, search and window acceptance tests. The [component model](designs/component-model.md) describes their boundaries.
