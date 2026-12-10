# Apps launcher requirements

## Add Apps to the Home Screen

When someone adds the launcher from Safari, the Home Screen sheet and saved web app should show the Apps grid mark in the launcher's wallpaper colors.

- The launcher links an opaque 180 × 180 PNG as its Apple touch icon.
- Its web app manifest names the app Apps, opens the launcher in standalone mode, and advertises matching 192 × 192 and 512 × 512 PNG icons.
- The manifest, start URL and icons resolve within the launcher's own app path. An unauthenticated client can retrieve each icon as a PNG.
