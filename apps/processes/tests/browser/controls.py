"""Framework7's transient controls and keyboard reach in the Processes release, with the shared helpers of the checks.

The Sort and Refresh Every menus, the sidebar drawer and the ending confirmation are dismissed while they open. Tab
reaches every enabled control and skips disabled ones, focus lands on a visible control after each transition, and the
layouts the migration names keep every function in reach in light and dark."""

from contextlib import contextmanager
import re

from playwright.sync_api import expect

from fixture import DESIGN_PROCESSES, WATCHER, WORKER

# The migration's sizes (portfolio decisions, "Moving an app to Framework7"), the prototype's breakpoints on each side
# and the 360 x 420 minimum (story 014).
LAYOUTS = ((402, 874), (874, 402), (834, 1210), (1032, 1376), (1280, 900), (360, 420), (699, 800), (700, 800),
           (899, 800), (900, 800))


def row(page, process):
    return page.get_by_test_id("process-row").and_(page.locator(f'[data-process-id="{process["id"]}"]'))


def choose_from_menu(page, control, choice):
    """Open a Framework7 Popover menu (sort or refresh interval) and choose one of its items."""
    page.get_by_test_id(control).tap()
    menu = page.get_by_test_id("choice-menu")
    menu.get_by_role("menuitemradio", name=choice, exact=True).tap()
    expect(menu).to_have_count(0)


def stop_refreshing(page):
    choose_from_menu(page, "refresh-interval", "Never")
    expect(page.get_by_test_id("refresh-interval")).to_contain_text("Refreshing is off")


def tab_to(page, target):
    for _ in range(20):
        if target.evaluate("el => el === document.activeElement"):
            return
        page.keyboard.press("Tab")
    expect(target).to_be_focused()


def focused(page):
    """What has focus: its test id, else its id, else its accessible label, else its tag."""
    return page.evaluate("""() => {
      const el = document.activeElement;
      return el?.dataset.testid || el?.id || el?.getAttribute('aria-label') || el?.tagName.toLowerCase() || '';
    }""")


def tab_through(page, presses):
    seen = []
    for _ in range(presses):
        page.keyboard.press("Tab")
        seen.append(focused(page))
    return seen


@contextmanager
def readings_held(page, pattern="**/api/processes"):
    """Holds each request matching pattern until the block ends, then lets the held ones and any later ones through.
    Yields the held routes. The released handler stays routed and passes requests on: unrouting it here can race a
    request that is still falling through to the harness's own route."""
    held, holding = [], [True]

    def hold(route):
        if holding[0]:
            held.append(route)
        else:
            route.fallback()

    page.route(pattern, hold)
    try:
        yield held
    finally:
        holding[0] = False
        for route in held:
            route.fallback()


def assert_in_order(seen, expected):
    at = 0
    for name in seen:
        if at < len(expected) and name == expected[at]:
            at += 1
    assert at == len(expected), (expected, seen)


def assert_reachable_controls(page):
    """macOS WebKit leaves links and buttons without a tabindex out of the Tab order: every visible, enabled control sets
    one. A disabled control, and anything inside a visually disabled area, is out of the Tab order."""
    found = page.evaluate("""() => {
      const visible = el => el.getClientRects().length && !el.closest('[inert], [aria-hidden=true]')
        && getComputedStyle(el).visibility !== 'hidden';
      const off = el => el.disabled || el.getAttribute('aria-disabled') === 'true';
      const unreachable = [...document.querySelectorAll('a, button, [role=button]')]
        .filter(el => visible(el) && !off(el) && !(el.hasAttribute('tabindex') && el.tabIndex >= 0));
      const reachableDisabled = [...document.querySelectorAll('.disabled, [disabled], [aria-disabled=true]')]
        .flatMap(area => [area, ...area.querySelectorAll('a, button, input, [tabindex]')])
        .filter(el => el.tabIndex >= 0 && !el.disabled);
      return [...unreachable, ...reachableDisabled].map(el => el.outerHTML.slice(0, 160));
    }""")
    assert not found, found


def keyboard_order_and_disabled(page, host):
    """Tab follows the panes' order through every enabled control, and skips Terminate and Force Terminate while
    ending is unavailable."""
    expect(row(page, WORKER)).to_be_visible()
    stop_refreshing(page)
    assert_reachable_controls(page)
    # Tab from the start of the sidebar: its heading takes focus only when the app sends it there.
    page.get_by_test_id("sidebar-title").focus()
    assert_in_order(tab_through(page, 12), [
        "nav-processes", "nav-machine", "refresh-interval", "Search processes", "process-sort", "refresh", "process-row",
    ])

    row(page, WATCHER).focus()
    page.keyboard.press("Enter")
    expect(page.get_by_test_id("inspector-title")).to_be_focused()
    for action in ("terminate", "force-terminate"):
        expect(page.get_by_test_id(action)).to_be_disabled()
    assert_reachable_controls(page)
    seen = tab_through(page, 4)
    assert "terminate" not in seen and "force-terminate" not in seen, seen

    row(page, WORKER).focus()
    page.keyboard.press("Enter")
    expect(page.get_by_test_id("inspector-title")).to_be_focused()
    assert_in_order(tab_through(page, 3), ["terminate", "force-terminate"])

    # While a reading is on its way, Refresh is disabled and out of the Tab order.
    with readings_held(page):
        page.get_by_test_id("refresh").tap()
        expect(page.get_by_test_id("refresh")).to_be_disabled()
        assert_reachable_controls(page)
    expect(page.get_by_test_id("refresh")).to_be_enabled()
    assert not host.endings()


def rapid_dismissal(page, host):
    """Menus, the drawer and the confirmation dismissed or replaced while they open finish closing on their own, with
    no late transition callback, and focus returns to the control that opened them."""
    sort, dialog = page.get_by_test_id("process-sort"), page.get_by_test_id("confirmation")
    menus = page.get_by_test_id("choice-menu")
    expect(row(page, WORKER)).to_be_visible()
    stop_refreshing(page)

    for _ in range(4):
        sort.tap()
        page.keyboard.press("Escape")
    expect(menus).to_have_count(0)
    expect(sort).to_be_focused()
    # A second press replaces the open menu: the first is dismissed and removed while the replacement mounts. The
    # second press reaches the button under the menu's backdrop through a script.
    sort.tap()
    expect(menus).to_have_count(1)
    menus.first.evaluate("menu => { menu.dataset.opening = 'first'; }")
    sort.evaluate("button => button.click()")
    expect(menus).to_have_count(1)
    expect(page.locator("[data-testid=choice-menu][data-opening=first]")).to_have_count(0)
    expect(menus.get_by_role("menuitemradio", checked=True)).to_be_focused()
    page.keyboard.press("Escape")
    expect(menus).to_have_count(0)
    expect(sort).to_be_focused()
    # A resize across a breakpoint closes the menu that is open.
    sort.tap()
    expect(menus).to_have_count(1)
    page.set_viewport_size({"width": 834, "height": 1000})
    expect(menus).to_have_count(0)
    page.set_viewport_size({"width": 1100, "height": 780})
    # WebKit can report the breakpoint change after the resize returns, and the app then closes any open menu. Opening
    # the next menu waits until the app has taken the wide layout: the sidebar toggle is drawn only below 900.
    expect(page.get_by_test_id("sidebar-toggle")).to_have_count(0)
    # The keyboard chooses, and focus returns to the control.
    interval = page.get_by_test_id("refresh-interval")
    interval.focus()
    page.keyboard.press("Enter")
    expect(menus.get_by_role("menuitemradio", name="Never")).to_be_focused()
    page.keyboard.press("ArrowUp")
    page.keyboard.press("Enter")
    expect(menus).to_have_count(0)
    expect(interval).to_contain_text("Every 5 seconds")
    expect(interval).to_be_focused()
    stop_refreshing(page)

    terminate, force = page.get_by_test_id("terminate"), page.get_by_test_id("force-terminate")
    row(page, WORKER).tap()
    for _ in range(4):
        terminate.tap()
        page.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    expect(terminate).to_be_focused()
    # Force Terminate's Cancel holds the focus as the alert appears, so an immediate Return cancels.
    force.tap()
    page.keyboard.press("Enter")
    expect(dialog).to_have_count(0)
    expect(force).to_be_focused()
    assert not host.endings()
    # Terminate's confirm holds it, so an immediate Return confirms once.
    terminate.tap()
    page.keyboard.press("Enter")
    expect(page.get_by_test_id("ending-result")).to_contain_text(re.compile("asked.*quit", re.I))
    expect(dialog).to_have_count(0)
    expect(terminate).to_be_focused()
    assert len(host.endings()) == 1, host.endings()

    # The drawer at 834: opened and closed at once, then dismissed with its scrim.
    page.set_viewport_size({"width": 834, "height": 1000})
    toggle, sidebar = page.get_by_test_id("sidebar-toggle"), page.get_by_test_id("sidebar")
    for _ in range(3):
        toggle.tap()
        page.keyboard.press("Escape")
    expect(sidebar).to_be_hidden()
    expect(toggle).to_be_focused()
    toggle.tap()
    expect(page.get_by_test_id("sidebar-close")).to_be_focused()
    page.get_by_test_id("sidebar-scrim").tap(position={"x": 700, "y": 500})
    expect(sidebar).to_be_hidden()
    expect(toggle).to_be_focused()
    # Late transition callbacks have had their time; the harness fails the check on any page error.
    page.wait_for_timeout(800)


def assert_inside(page, locator, label):
    box, width = locator.bounding_box(), page.viewport_size["width"]
    assert box and box["x"] >= -0.5 and box["x"] + box["width"] <= width + 0.5, (label, box, width)


def responsive_layouts(page, host):
    """The panes at each named size in light and dark: no sideways scrolling, the panes the prototype's breakpoints
    give, every list control in reach, a long command line wrapped in its island and the search kept across views."""
    indexer = DESIGN_PROCESSES[0]
    long_command = "/opt/atlas/indexer --watch " + " ".join(f"--include=/srv/atlas/shard-{n:02}/catalogue" for n in range(14))
    host.rows[indexer["id"]]["cmdline"] = long_command
    expect(page.get_by_test_id("process-row")).to_have_count(7)
    stop_refreshing(page)
    page.get_by_test_id("refresh").tap()
    row(page, indexer).tap()
    expect(page.get_by_test_id("process-facts")).to_contain_text("shard-13")
    for scheme in ("light", "dark"):
        page.emulate_media(color_scheme=scheme)
        for width, height in LAYOUTS:
            page.set_viewport_size({"width": width, "height": height})
            page.get_by_test_id("nav-processes").evaluate("link => link.click()")
            expect(page.locator("html")).to_have_class(re.compile(r"\bdark\b") if scheme == "dark" else re.compile(r"^(?!.*\bdark\b)"))
            if width < 700:
                page.get_by_test_id("back-to-processes").evaluate("link => link.isConnected && link.click()")
            first = row(page, indexer)
            expect(first).to_be_visible()
            if width < 700:
                expect(page.locator(".toolbar-bottom").get_by_test_id("process-search")).to_be_visible()
                expect(first.locator(".item-footer")).to_contain_text("PID ")
            else:
                # WebKit may deliver the breakpoint change after resize. Wait for the search to move
                # from the compact toolbar to the list header before measuring the controls.
                expect(page.locator(".processes-header").get_by_test_id("process-search")).to_be_visible()
            for control in ("process-search", "process-sort", "refresh"):
                assert_inside(page, page.get_by_test_id(control), (width, height, control))
            sidebar = page.get_by_test_id("sidebar")
            if width >= 900:
                expect(sidebar).to_be_visible()
            else:
                expect(sidebar).to_be_hidden()
            first.tap()
            command = page.get_by_test_id("process-facts").locator(".processes-command")
            command.scroll_into_view_if_needed()
            expect(command).to_contain_text("shard-13")
            assert command.evaluate("el => el.scrollWidth <= el.clientWidth + 1"), (width, height, "command overflows")
            assert_inside(page, command, (width, height, "command"))
            if width < 700:
                expect(page.get_by_test_id("process-list")).to_be_hidden()
                page.get_by_test_id("back-to-processes").tap()
                expect(first).to_be_focused()
                expect(first).to_be_in_viewport()
            else:
                expect(page.get_by_test_id("process-list")).to_be_visible()
            overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert overflow <= 0, (width, height, scheme, overflow)

    # State survives a change of view: the search and the sort stay as they were.
    page.set_viewport_size({"width": 1032, "height": 1376})
    search = page.get_by_test_id("process-search").locator("input")
    # Workspace and Sync Worker match; the open Indexer stays listed.
    search.fill("work")
    expect(page.get_by_test_id("process-row")).to_have_count(3)
    page.get_by_test_id("nav-machine").tap()
    tiles = [page.get_by_test_id(f"machine-{key}").bounding_box() for key in ("processor", "memory", "swap")]
    assert abs(tiles[0]["y"] - tiles[1]["y"]) < 1 and tiles[2]["y"] > tiles[0]["y"], tiles
    page.get_by_test_id("nav-processes").tap()
    expect(search).to_have_value("work")
    expect(page.get_by_test_id("process-row")).to_have_count(3)
    page.get_by_role("button", name="Clear search").tap()
    expect(search).to_have_value("")
    assert not host.endings()


def notices_name_each_package_copy(public_dir):
    """notices.txt names every package copy the bundle carries, nested ones by their own directory, and no Fleet UI
    Kit package."""
    text = (public_dir / "notices.txt").read_text()
    headings = set(re.findall(r"^(\S+ \d+\.\d+\.\d+) \(MIT\)$", text, re.M))
    expected = {"framework7 9.4.0", "framework7-svelte 9.4.0", "framework7-icons 5.0.5", "svelte 5.59.2", "dom7 4.0.6",
                "ssr-window 4.0.2", "ssr-window 5.0.1"}
    assert expected <= headings, sorted(headings)
    assert not re.search(r"uikit|\blit\b|phosphor|kiwi", text, re.I), "notices name a retired package"
