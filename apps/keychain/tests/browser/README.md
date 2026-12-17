# Keychain browser acceptance

The browser checks exercise [NeoCloud availability](../../requirements/stories/014-check-keychain-availability.md) using the public assets extracted from the release-format archive. The test server preserves the installed mount and serves the archive bytes directly. Playwright provides the read-only health responses and checks that assets and requests stay within the mount.

The approved card's journey (All Items, accounts, the item list, search, add, an item's detail, Show and Delete) is blocked on the host credential adapter (NEOC-616). `FixtureKeychain` in `fixture.py` is a provider that reports credential access and serves the card's six items, so those states are built and checked now. Its passwords are obviously fake samples, its list never carries one, and a password is returned only for the item the window asks to show. The published host never reports these capabilities.

`interaction_checks.py` adds the Framework7 window's keyboard order and disabled states, closing menus, sheets and alerts as fast as they open (one check each, and the discard question across 700), focus after each transition, and the layouts at 402 × 874, 874 × 402, 834 × 1210, 1032 × 1376 and 1280 × 900 in light and dark.

Use the published Linux NeoCloud CLI to seal the built assets, then extract and run the same suite as CI:

```sh
bun install --ignore-scripts --no-audit --no-fund
bun run build
python3 scripts/package_sealed.py v0.0.0-ci /tmp/keychain-release --neoc /path/to/neoc
tar -xf /tmp/keychain-release/keychain-0.0.0-ci-linux_x64.app.ntar -C /tmp/keychain-release
python3 -m pip install -r tests/browser/requirements.txt
python3 -m playwright install chromium webkit
python3 -B tests/browser/check_keychain.py --browser chromium --public-dir /tmp/keychain-release/public
python3 -B tests/browser/check_keychain.py --browser webkit --public-dir /tmp/keychain-release/public
```
