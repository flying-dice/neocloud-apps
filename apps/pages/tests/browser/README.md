# Pages browser acceptance

The tests open the assets extracted from the app release at both forms of the NeoCloud app mount. The local HTTP fixture implements the Alpha.2 browser-facing Pages API and records requests. It exposes only port-based read-only publications and can refuse access, refresh, publication or removal. A `test_capable_*` case instead serves the approved card's sites from a provider that can also switch, edit and serve hostnames, the controls the Alpha provider cannot reach yet (NEOC-615). The browser blocks off-origin network requests.

Coverage includes approved tablet and phone layouts in both appearances, the five review sizes (402 × 874, 874 × 402, 834 × 1210, 1032 × 1376 and 1280 × 900) and the minimum viewport, keyboard and touch, search and address presentation, hosting and access states, publication and removal, and retry with the last loaded list or form draft intact. A case with `_motion_` in its name runs with Framework7's transitions on, to dismiss menus, sheets and questions while they move; the others ask for reduced motion. Every enabled link, button and checkbox must set a `tabindex`, because Safari's default keyboard setting skips any that don't. Linux WebKit follows the full keyboard setting, so it can't show that gap by pressing Tab. The notices check compares `notices.txt` with the installed packages' own `package.json` files, nested package copies included. A software keyboard is simulated by shortening the window. Real folder access, Docker lifecycle, and the sealed Hyper integration belong to the provider and NeoCloud integration checks. Physical iOS gestures and VoiceOver require device testing.

Run from the app repository with Node 22 and Python 3.13. Use Chromium or WebKit with the corresponding Playwright browser installed.

```sh
bun install --ignore-scripts --no-audit --no-fund
bun run build
python -m pip install -r tests/browser/requirements.txt
python -m playwright install chromium
mkdir -p dist/browser-release
archive="$(python scripts/package_release.py v0.0.0-ci dist)"
tar -xzf "$archive" -C dist/browser-release
python tests/browser/check_pages.py --browser chromium --public-dir dist/browser-release/public
```

The same check accepts the public directory extracted from the operator release .app.ntar. This verifies the browser against those exact packaged bytes.
