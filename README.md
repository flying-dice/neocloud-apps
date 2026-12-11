# Apps, the NeoCloud desktop

A Fleet UIKit desktop: every app that registers itself, on a Home Screen, opened in windows (each an iframe of the app).
Kept simple: a window floats, goes full screen, or takes half the screen.

In Safari, open the launcher and choose **Share → Add to Home Screen** to save Apps with its grid icon. VOS serves the icon from the launcher itself. The text-only alpha.2 catalog archive loads the same artwork from the matching GitHub commit.

- **Home Screen** shows the registered apps as icons. Tap the Search field below the icons or press Cmd/Ctrl+K from the desktop.
  Type an app name or description and press Enter to open the first match. Clear or Escape restores the full grid.
- **Windows:** no title, just a bar to move the window by and a ••• menu, in a UIKit popover: the layouts as a row
  of icons (Window, Full Screen, Split View Left, Split View Right; the current one tinted), then Reload and Close.
  Resize a floating window by the arc in its corner; double-click its bar for full screen.
- **Snap by dragging:** drag a window by its bar to the top edge for full screen, to the left or right edge for that
  half, or into a corner (top left, bottom left, top right, bottom right) for that quarter. A preview shows where it
  will go before you let go; drag it away again and it floats where it was.
- **Home bar:** goes back to the Home Screen. The windows stay loaded; an open app's icon brings them all back, that
  one in front. The layout is kept in the browser across reloads.
- **Compact screens:** one app at a time, full screen.

## Desktop registration

Install this repository as the app `apps`. It shares the KV namespace at `kv://apps/registry`. To appear on the
desktop, include `"resource_allowlist": ["kv://apps/registry"]` in your manifest and write an entry under your app name.

```luau
require("kv://apps/registry"):put("notes", {
  title = "Notes",
  url = "/apps/notes/",
  icon = "square_pencil",
  color = "#f5b400",
  description = "Notes in folders",
})
```

The launcher accepts the fleet’s existing icon names and shows a generic app symbol for unfamiliar names. Catch an unavailable registry when your app also runs without the desktop. Deleting a registry entry removes its icon.

## Install

In NeoCloud, use **Projects → Add from releases**. Choose GitHub, keep the default host, use app name `apps`, enter
`flying-dice/neocloud-apps`, and set the asset pattern to `apps-*.tar.gz`. The repository is public. Use a
NeoCloud build with support for [resource URIs](https://github.com/flying-dice/neoc/commit/c652650ae0ad04b4f53b92e7b239993484e1ecb4)
and accept the declared modules when installing the first release.

On Linux x64, use the sealed `apps-<version>-linux_x64.app.ntar` release asset for direct NeoCloud deployment.
It contains the original Home Screen PNGs and serves them from the launcher mount, alongside the manifest and UI bundle.
The text-only catalog asset uses commit-pinned artwork URLs. [Deploying a sealed app](https://github.com/flying-dice/neoc/blob/afe4969dc75ecfc71e8b46db492b4e381dd45bf3/crates/neocloud/requirements/stories/040-deploy-a-sealed-app.md).

## Building the UI

Run `npm ci --ignore-scripts` and `npm run build` from the repository root. This rebuilds the checked-in `app/public/uikit.js` and its license notices from the pinned Fleet UIKit revision. The launcher serves the bundle and its fonts from its own app path.

## Releasing

Push a version tag to GitHub. GitHub Actions builds and verifies the text-only source archive and the Linux x64
sealed archive. The release publishes the same files verified by CI. A tag such as `v1.2.0-rc.1` publishes a prerelease.

```sh
git tag v1.2.0
git push origin v1.2.0
```
