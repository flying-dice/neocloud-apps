# Agents browser acceptance

The tests open the assets extracted from the app release at both forms of the NeoCloud app mount. The loopback fixture models direct registry access, remote metadata CRUD, refused saves and the same-origin write requirement. The real-provider fixture exposes no chat, execution or tool endpoint. A second fixture (`CapableRegistry`) is a provider that offers chat, the NEOC-618 contract the window expects: it serves the approved card's agents, chats and transcript, streams turns as newline-delimited JSON, and answers permission requests and Stop. The browser blocks off-origin requests.

The [scenarios](remote-registrations.feature) map to the [Fleet registration story](../../requirements/stories/020-manage-remote-registrations-in-fleet.md). The Playwright runner exercises the archive's browser behavior in Chromium and WebKit. NeoCloud authentication, Postgres persistence and physical device accessibility require their respective integration or device checks.

The window is Framework7 Svelte ([design note](../../requirements/designs/002-framework7-svelte.md)). The checks keep the earlier test IDs. They also dismiss and replace Info, the editor and its alert before their transitions end, walk the Tab order through each pane and the sheet, check that disabled controls are out of it, and draw the card's chat in both appearances at 402 × 874, 874 × 402, 834 × 1210, 1032 × 1376 and 1280 × 900.

Run from the app repository with Node 22 and Python 3.13. Use Chromium or WebKit with the corresponding Playwright browser installed.

```sh
bun install --ignore-scripts --no-audit --no-fund
bun run build
python -m pip install -r tests/browser/requirements.txt
python -m playwright install chromium
mkdir -p dist/browser-release
archive="$(python scripts/package_release.py v0.0.0-ci dist)"
tar -xzf "$archive" -C dist/browser-release
python tests/browser/check_agents.py --browser chromium --public-dir dist/browser-release/public
# Or against the build directly:
python tests/browser/check_agents.py --browser webkit --public-dir app/public
```
