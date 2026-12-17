# Calculator browser acceptance

The suite exercises the built Calculator app at /apps/calculator/ with
touch-enabled Chromium and WebKit. It checks the adaptive Framework7 keypad,
light and dark appearance, touch, mouse and keyboard input, the pressed state,
visible working, and recovery from calculation and transport errors, including
the failure notice under rapid failures.

A local HTTP server serves the built assets. Playwright supplies deterministic
responses at the calculation endpoint to verify the browser’s HTTP requests and
simulate a service failure. The suite exercises the frontend contract without
running the NeoCloud service, VOS Home, or the agent entry point.

```sh
bun install
bun run build
python -m pip install -r tests/browser/requirements.txt
python -m playwright install chromium webkit
python -B tests/browser/check_calculator.py --browser chromium --public-dir app/public
python -B tests/browser/check_calculator.py --browser webkit --public-dir app/public
```

Use Python 3.11 or later. On Ubuntu, install Chromium with
`python -m playwright install --with-deps chromium` to install system
dependencies. Use `--public-dir PATH` to test assets built elsewhere or
`--screenshots PATH` to save the viewport and state captures.
