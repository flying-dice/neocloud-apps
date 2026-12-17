# Telemetry browser acceptance

The browser suite exercises the [NeoCloud Telemetry decision](../../requirements/decisions/012-show-qualified-operator-logs.md) using the public files extracted from the release-format archive. Playwright models successful, empty, stale and unauthorized operator reads with independent data for each test. A capable fixture (`Operator(traces=True)`) also models bounded trace reads (NEOC-617) and sample probes (NEOC-613) and serves the approved card's four traces, so the provider-gated Trace route and Try It are proved without the capability on a real node; every other case asserts that no trace read is requested and no probe is run. The test checks requests against the packaged files and the approved read endpoints.

The window is Framework7 Svelte ([design note](../../requirements/designs/003-framework7-svelte.md)), and the checks keep the earlier test IDs. `keyboard_order` walks the Tab order both ways through the sidebar, the bar items, the search field, the pickers, the rows and the detail, and presses bar items with Space. `disabled_states` checks that a disabled Run is out of the Tab order and ignores clicks, that Tab stays on Render Error's alert while the window is inert, and that the alert's buttons answer Space and Enter. `rapid_dismissal` dismisses the alert and the overlay sidebar before their transitions end and asks for them again at once, and presses Copy Details three times without waiting. The layouts run in both appearances at the card's 402 × 874, 874 × 402, 834 × 1210, 1032 × 1376 and 1280 × 900, at 1100 × 700, at the launcher's 900 × 640 window, where every sidebar label must fit whole, and at 360 × 420.

Use the published Linux neoc CLI to seal the UI, then extract the same bytes for both browsers.

```sh
bun install --ignore-scripts --no-audit --no-fund
bun run build
python3 scripts/package_sealed.py v0.0.0-ci /tmp/telemetry-release --neoc /path/to/neoc
tar -xf /tmp/telemetry-release/telemetry-0.0.0-ci-linux_x64.app.ntar -C /tmp/telemetry-release
python3 -m pip install -r tests/browser/requirements.txt
python3 -m playwright install chromium webkit
python3 -B tests/browser/check_telemetry.py --browser chromium --public-dir /tmp/telemetry-release/public
# or, after bun run build, against the build output directly: --public-dir app/public
python3 -B tests/browser/check_telemetry.py --browser webkit --public-dir /tmp/telemetry-release/public
```

Deploy that archive to a disposable NeoCloud node with the declared grants and open the app once. Run the live contract check with the scratch node's loopback origin and token file. It also accepts a loopback test gateway that supplies the disposable node's authentication when the token file is omitted.

```sh
python3 -B tests/browser/check_live_contract.py --node http://127.0.0.1:9090 \
  --archive /tmp/telemetry-release/telemetry-0.0.0-ci-linux_x64.app.ntar --token-file /path/to/scratch-token
```
