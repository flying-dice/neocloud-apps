# Services browser acceptance

Chromium and WebKit exercise keyboard and touch input against the public files
from the sealed Services release. An in-memory API fixture mirrors the qualified
scoped provider's service readings. All services and PIDs are fixture records only.
One case serves the approved design's services from a fixture provider that also
starts, stops and configures them (`ScopedServices(capabilities=...)`), so the
states blocked on the platform (NEOC-614) are built and checked before the live
provider offers them. The qualified provider never reports these capabilities.
The NeoCloud host acceptance independently verifies the deployed provider.

The fixture provider also drives the Framework7 checks: the More and Restart
Policy menus by touch and keyboard, rapid dismissal of a menu with transitions
on, and the five review sizes (402 × 874, 874 × 402, 834 × 1210, 1032 × 1376 and
1280 × 900) in light and dark. Before the browser runs, the check compares
`notices.txt` with the installed packages' `package.json` files, including dom7's nested ssr-window.

Pass the extracted public directory from the Linux Services release. To create an
archive locally on Linux, use the packaging CLI pinned in the release workflow.

```sh
bun install --ignore-scripts --no-audit --no-fund
bun run build
scratch="$(mktemp -d)"
python3 scripts/package_sealed.py v0.0.0-ci "$scratch" --neoc /path/to/neoc
tar -xf "$scratch/services-0.0.0-ci-linux_x64.app.ntar" -C "$scratch"
python3 -m venv "$scratch/venv"
"$scratch/venv/bin/python" -m pip install -r tests/browser/requirements.txt
"$scratch/venv/bin/python" -m playwright install chromium webkit
"$scratch/venv/bin/python" -B tests/browser/check_services.py --browser chromium --public-dir "$scratch/public"
"$scratch/venv/bin/python" -B tests/browser/check_services.py --browser webkit --public-dir "$scratch/public"
```
