# Retired files

Nothing in this directory is built, shipped or served. It holds files the app no longer uses until they can be deleted
in a reviewable change.

## `uikit/`

`uikit.js` is the generated Fleet UI Kit bundle that the launcher loaded from `app/public/` before the Svelte port.
`uikit-notices.txt` holds its licence notices. Both are byte-identical to `app/public/` at `931c490` and were moved here
unchanged. The Vite build now compiles the kit from the pinned `uikit-lit` source. Deleting the 3,141,443-byte
`uikit.js` makes a diff larger than GitLab will show, so Barricade cannot review it. The files wait here until that
deletion has an agreed review path.

The checks keep both files out of the app:

- **Build.** Vite builds only what `index.html` imports. Nothing imports `retired/`.
- **Shipped assets.** Packaging copies only `app/`, and `scripts/package_release.py` rejects any file in `app/public/`
  that is not the Vite build or the Home Screen artwork. `scripts/test_home_screen.py` checks that no packaged file is
  either retired file, by name or by content.
- **Served paths.** NeoCloud serves `app/public/`. `vite.config.js` denies `retired/` to the dev server, and
  `tests/unit/retired.test.js` checks that the dev server refuses it.
