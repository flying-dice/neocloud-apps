# Browser checks

`check_starter.py` serves the built page at `https://starter.example.test/apps/<app>/` from inside the browser, answers `api/items` with harmless fixture items, and aborts any request to another origin. `bun run ci` runs it in Chromium and WebKit against the page the release archive carries.

| Check | What it covers |
| --- | --- |
| `check_phone` | 402 × 874 with touch: the list, an item sliding over it with its title focused and the address following, Back by the link and by the browser. The bar's title, back target and first row with a 62-point status inset: below it, once, on a direct visit, and at the top in the launcher's frame. |
| `check_keyboard` | Every enabled link, button and checkbox has a `tabindex` (Safari's Tab order). Tab through the rows, Enter to open, Shift+Tab to the back link, Enter to return to the same row. |
| `check_split` | 834 × 1210, 1032 × 1376, 1280 × 900 and the 874 × 402 phone on its side: the list's proportional width, the placeholder, the item beside the list, the selected row, focus kept on the list, and one item page at a time. |
| `check_resize` | An open item survives crossing the 700-pixel breakpoint both ways, gaining or losing its back link. |
| `check_reload_keeps_item` | A reload or a link to `#!/items/<id>/` opens the item; an unknown item says so. |
| `check_scroll_retained` | A 40-row list keeps its scroll position and focus across an item and Back. |
| `check_rapid` | Back pressed while the item is still sliding in, the browser's Back straight after a push, and five rows chosen in one task each end in one consistent state, with no page left behind. |
| `check_states` | The loading state. A failed read at phone and desktop sizes, and on an item's page opened by its address on a phone (not "Item Not Found"): Try Again is disabled and out of the Tab order while it reads, one read for two presses before it is disabled, focus back on it after another failure and on the page's title once the items arrive. An empty list at phone and desktop sizes. |
| `check_long_back_label` | On a 360-point phone, a long labelled Back ends in an ellipsis, the title stays centred and a trailing action stays in the bar, on a direct visit and in the launcher's frame. |
| `check_mount_and_assets` | The mount without its trailing slash still loads the page's module, stylesheet and API under the mount. |
| `check_appearances` | Light and dark at every review size, with the list and an open item. `--screenshots <dir>` saves them. |

Run one browser with `bun run ci -- --browser webkit`, or the check alone after `bun run build`: `python tests/browser/check_starter.py --browser chromium`. `--browser-executable` launches another build of the browser, for hosts where Playwright's own can't start.
