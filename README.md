# Apps, the NeoCloud desktop

A Framework7 desktop: every app that registers itself, on a Home Screen, opened in windows (each an iframe of the app).
Kept simple: a window floats, goes full screen, or takes half the screen.

- **Home Screen:** the registered apps as icons, with Framework7's Searchbar (Liquid Glass; Cmd/Ctrl+K from anywhere).
- **Windows:** no title, just a bar to move the window by and a ••• menu, laid out as vOS lays it out on Framework7's
  Liquid Glass popover: the layouts as a row
  of icons (Window, Full Screen, Split View Left, Split View Right; the current one tinted), then Reload and Close.
  Resize a floating window by the arc in its corner; double-click its bar for full screen.
- **Snap by dragging:** drag a window by its bar to the top edge for full screen, to the left or right edge for that
  half, or into a corner (top left, bottom left, top right, bottom right) for that quarter. A preview shows where it
  will go before you let go; drag it away again and it floats where it was.
- **Home bar:** goes back to the Home Screen. The windows stay loaded; an open app's icon brings them all back, that
  one in front. The layout is kept in the browser across reloads.
- **Compact screens:** one app at a time, full screen.

## How apps get here: a binding

This app owns a KV namespace, `registry`, and shares it with every app (`app/neocloud.json`):

```json
"resources": { "kv": { "registry": { "share": "*" } } },
"bindings": { "REGISTRY": { "kv": "registry" } }
```

An app shows up by binding it and writing its entry under its own name, for example when it loads:

```json
"bindings": { "APPS": { "kv": "apps/registry", "optional": true } }
```

```lua
require("neocloud:kv").bind("APPS"):put("notes", {
  title = "Notes",                 -- the icon's label and the window's title
  url = "/apps/notes/",            -- what the window opens
  icon = "square_pencil",          -- a Framework7 icon name (https://framework7.io/icons/)
  color = "#f5b400",               -- the icon's background
  description = "Notes in folders", -- shown on hover, and searched
})
```

`"optional": true` lets the app deploy on a node without this desktop; the write then fails, and the app can carry
on. Deleting the key takes the app off the desktop.

## Releasing

A tag `vX.Y.Z` runs the pipeline: it stamps the version into the manifest and the status bar, tars `app/` into
`apps-X.Y.Z.tar.gz`, uploads it to the package registry and creates a release linking it. On a NeoCloud node:
**Projects → Add from releases**, GitLab, this project, asset `apps-*.tar.gz`.

```sh
git tag v1.0.1 && git push origin v1.0.1
```
