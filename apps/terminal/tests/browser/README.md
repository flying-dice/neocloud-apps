# Terminal browser acceptance

The browser workflow builds once on Linux with Node 22. A pinned neoc release
seals the app, then Chromium and WebKit exercise the exact same extracted public
assets. The loopback fixture mirrors the qualified Terminal app API with in-memory
sessions and synthetic output. It launches no subprocesses and stores no real
credentials. Host-provider qualification is a separate check.

The `authorized_scope` case serves the approved card's session from a provider
model that reports an authorized PTY scope (shell and starting folder,
NEOC-614). The qualified provider reports none, and the other cases check that
the Session sheet says the operator sets them.

The window is Framework7 Svelte ([design note](../../requirements/designs/005-framework7-svelte.md)), and the
checks keep the earlier test IDs. They also dismiss and replace the More menu,
the Session sheet and the confirmations before their transitions end, walk the
Tab order through the bar, the terminal, the touch keys and the sheet, check
that disabled controls are out of it, and lay out the card's session in both
appearances at 402 × 874, 874 × 402, 834 × 1210, 1032 × 1376 and 1280 × 900.
`hidden_window` hides the window's iframe as the launcher does for its Home
Screen, turns the phone, and shows the same iframe again: nothing is measured
while it is hidden, and it refits when shown. `sheet_cancelled_as_it_opens`
dismisses the Session sheet at each point of its opening, including before a
frame has drawn it, and asks for it again at once with Command-I.

To run against an extracted archive, install `requirements.txt` in a virtual
environment, run `python -m playwright install chromium webkit`, then run
`python tests/browser/check_terminal.py --browser chromium --public-dir <extracted>/public`.
Repeat with `--browser webkit`.
