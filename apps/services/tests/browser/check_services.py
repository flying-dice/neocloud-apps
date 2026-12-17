"""Exercise the packaged Services browser interface with the qualified API shape."""

import argparse
import json
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright

from fixture import (
    DESIGN_SERVICES, FAILED, MANAGER_REASON, RUNNING, STARTING, STOPPED, UNREADABLE, ScopedServices, serve,
)

WIDE = {"width": 1100, "height": 780}
COMPACT = {"width": 360, "height": 420}
# The portfolio's review sizes: iPhone portrait and landscape, the two iPads and a desktop window.
SIZES = ((402, 874), (874, 402), (834, 1210), (1032, 1376), (1280, 900))
ROOT = Path(__file__).resolve().parents[2]
WORKER = next(service for service in DESIGN_SERVICES if service["unit"] == "index-worker")


def row(page, service):
    return page.get_by_test_id(f'row-{service["unit"]}')


# The contrast of an element's text with what is drawn behind it: its own background over its ancestors' (WCAG 2.2).
CONTRAST = """el => {
  const rgba = value => { const [r, g, b, a = 1] = value.match(/[\\d.]+/g).map(Number); return [r, g, b, a]; };
  const over = ([r, g, b, a], [R, G, B]) => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)];
  const layers = [];
  for (let node = el; node; node = node.parentElement) layers.push(rgba(getComputedStyle(node).backgroundColor));
  const back = layers.reverse().reduce((under, layer) => over(layer, under), [255, 255, 255]);
  const text = over(rgba(getComputedStyle(el).color), back);
  const luminance = rgb => rgb.map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [light, dark] = [luminance(text), luminance(back)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}"""


def cold_start(page, mount, host):
    requests_before_ui = []

    def serve_ui(route):
        requests_before_ui.append(tuple(host.requests))
        route.continue_()

    page.route("**/assets/*.js", serve_ui)
    page.goto(f"{mount}/")
    expect(row(page, RUNNING)).to_be_visible()
    assert requests_before_ui == [()]


def partial_list(page, host):
    expect(page.get_by_test_id("list")).to_be_visible()
    services = (FAILED, UNREADABLE, STOPPED, RUNNING, STARTING)
    for service in services:
        expect(row(page, service)).to_be_visible()
    positions = [row(page, service).bounding_box()["y"] for service in services]
    assert positions == sorted(set(positions)), positions
    expect(page.get_by_test_id("count")).to_contain_text("2 running of 5")
    expect(page.get_by_test_id("partial")).to_contain_text(re.compile(r"1.*(read|unavailable|failed)", re.I))
    row(page, UNREADABLE).tap()
    expect(page.get_by_test_id("detail")).to_contain_text(UNREADABLE["error"])


def filter_keyboard(page, host):
    expect(page.get_by_test_id("list")).to_be_visible()
    expect(row(page, STARTING)).to_contain_text("Starting")
    filters = {key: page.get_by_test_id(f"filter-{key}")
               for key in ("all", "running", "stopped", "failed", "auto")}
    counts = {"all": 5, "running": 2, "stopped": 1, "failed": 1, "auto": 2}
    for key, count in counts.items():
        expect(filters[key]).to_contain_text(str(count))
    filters["running"].tap()
    expect(row(page, STARTING)).to_be_visible()
    expect(row(page, STOPPED)).to_be_hidden()
    search = page.get_by_test_id("search").locator("input")
    search.fill("INDEX")
    expect(row(page, RUNNING)).to_be_visible()
    expect(row(page, STARTING)).to_be_hidden()
    expect(filters["running"]).to_contain_text("2")
    search.fill("typo")
    expect(page.get_by_test_id("empty")).to_contain_text("No matching services", ignore_case=True)
    expect(page.get_by_test_id("empty")).to_contain_text("typo")
    # Framework7's clear control empties the field with an input and a change event (its Input module): the full
    # list comes back.
    page.get_by_test_id("search").locator(".input-clear-button").tap()
    expect(search).to_have_value("")
    expect(row(page, STARTING)).to_be_visible()
    expect(page.get_by_test_id("empty")).to_have_count(0)
    search.fill("typo")
    expect(page.get_by_test_id("empty")).to_be_visible()
    search.fill("   ")
    expect(row(page, STARTING)).to_be_visible()
    search.fill("SVC2")
    expect(row(page, RUNNING)).to_be_visible()
    # The row must be reachable via the actual browser's tab order.
    result = row(page, RUNNING)
    for _ in range(20):
        if result.evaluate("el => el === document.activeElement"):
            break
        page.keyboard.press("Tab")
    expect(result).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.get_by_test_id("detail")).to_contain_text(RUNNING["unit"])
    expect(result).to_have_attribute("aria-current", "true")
    expect(filters["running"]).to_have_attribute("aria-current", "true")
    search.fill("")
    filters["stopped"].tap()
    expect(row(page, STOPPED)).to_be_visible()
    expect(row(page, RUNNING)).to_be_hidden()
    expect(page.get_by_test_id("detail")).not_to_contain_text(RUNNING["unit"])


def read_only(page, host):
    expect(page.get_by_test_id("list")).to_be_visible()
    with page.expect_response(lambda response: response.url.endswith(f'/api/services/{RUNNING["unit"]}')):
        row(page, RUNNING).tap()
    detail = page.get_by_test_id("detail")
    for text in (RUNNING["unit"], "Running", RUNNING["description"], str(RUNNING["main_pid"]),
                 "Start Automatically", "Not Available", "Program"):
        expect(detail).to_contain_text(text, ignore_case=True)
    actions = detail.get_by_role("button", name=re.compile(r"^(Start|Stop|Restart|Save|Unregister|Edit)$", re.I))
    expect(actions).to_have_count(0)
    for control in ("actions", "action-toggle", "action-restart", "detail-more"):
        expect(page.get_by_test_id(control)).to_have_count(0)


def refresh(page, host):
    expect(page.get_by_test_id("list")).to_be_visible()
    row(page, RUNNING).tap()
    detail = page.get_by_test_id("detail")
    expect(detail).to_contain_text("Running")
    host.configure(available=False)
    status = page.get_by_test_id("status")
    stale = re.compile(r"stale|last (reading|known)", re.I)
    expect(status).to_contain_text(stale, timeout=7500)
    expect(row(page, RUNNING)).to_be_visible()
    expect(detail).to_contain_text(RUNNING["unit"])
    changed = dict(RUNNING, active="inactive", sub="dead", main_pid=0)
    host.configure(rows=(changed, STARTING, STOPPED))
    expect(detail).to_contain_text("Stopped", timeout=7500)
    expect(status).to_be_hidden()


def managed_fixture(page, host):
    """Provider-blocked states (NEOC-614) built against the fixture provider that can change services."""
    expect(page.get_by_test_id("count")).to_contain_text("3 running of 6")
    # The card draws no Refresh control: the list refreshes on its own (story 011).
    expect(page.get_by_test_id("refresh")).to_have_count(0)
    expect(page.get_by_test_id("filter-auto")).to_contain_text("5")
    row(page, WORKER).tap()
    detail = page.get_by_test_id("detail")
    for text in ("Failed", "Exited with code 1 at 09:34", "On Failure", "/opt/atlas/index-worker", "--every", "workspace"):
        expect(detail).to_contain_text(text)
    expect(detail).not_to_contain_text("does not change these settings")
    autostart = page.get_by_test_id("setting-autostart").get_by_role("checkbox", name="Start Automatically")
    expect(autostart).to_be_checked()
    toggle = page.get_by_test_id("action-toggle")
    expect(toggle).to_have_accessible_name("Start")
    toggle.tap()
    expect(toggle).to_have_accessible_name("Stop")
    expect(row(page, WORKER)).to_contain_text("Running")
    expect(page.get_by_test_id("count")).to_contain_text("4 running of 6")
    page.get_by_test_id("setting-autostart").tap()
    expect(autostart).not_to_be_checked()
    expect(page.get_by_test_id("filter-auto")).to_contain_text("4")
    # The description reads as the card wraps it; choosing the row edits it in place and Return hands focus back.
    description = page.get_by_test_id("setting-description")
    expect(description).to_contain_text(WORKER["description"])
    description.tap()
    page.get_by_test_id("setting-description-field").locator("input").fill("Rebuilds the search index.")
    page.keyboard.press("Enter")
    expect(row(page, WORKER)).to_contain_text("Rebuilds the search index.")
    expect(description).to_contain_text("Rebuilds the search index.")
    expect(description).to_be_focused()
    page.get_by_test_id("action-restart").focus()
    page.keyboard.press("Enter")
    expect(detail).to_contain_text("Restarted just now")
    changes = [(method, path) for method, path, _ in host.requests if method != "GET"]
    assert changes == [("POST", "/api/services/index-worker/start"), ("PATCH", "/api/services/index-worker"),
                       ("PATCH", "/api/services/index-worker"), ("POST", "/api/services/index-worker/restart")], changes
    # While a change is in flight, the disabled actions and repeated keys start no other: hold a restart meanwhile.
    held = []
    page.route("**/api/services/index-worker/restart", lambda route: held.append(route))
    restart = page.get_by_test_id("action-restart")
    restart.focus()
    page.keyboard.press("Enter")
    expect(restart).to_be_disabled()
    for control in (restart, toggle):
        control.dispatch_event("click")
    page.keyboard.press("Enter")
    page.keyboard.press("Space")
    page.wait_for_timeout(300)
    assert len(held) == 1, [route.request.url for route in held]
    held[0].continue_()
    expect(restart).to_be_enabled()
    changes = [(method, path) for method, path, _ in host.requests if method != "GET"]
    assert changes[4:] == [("POST", "/api/services/index-worker/restart")], changes


def unavailable_then_empty(page, host):
    status = page.get_by_test_id("status")
    expect(status).to_contain_text("No Service Manager", ignore_case=True)
    expect(status).to_contain_text(MANAGER_REASON)
    host.configure(rows=())
    page.get_by_test_id("retry").tap()
    expect(page.get_by_test_id("empty")).to_contain_text("No Services", ignore_case=True)
    expect(status).to_be_hidden()


def compact(page, host):
    expect(page.get_by_test_id("list")).to_be_visible()
    page.get_by_test_id("filters-back").tap()
    expect(page.get_by_test_id("filters")).to_be_visible()
    page.get_by_test_id("filter-running").tap()
    expect(page.get_by_test_id("list")).to_be_visible()
    expect(page.get_by_test_id("filters")).to_be_hidden()
    row(page, RUNNING).tap()
    expect(page.get_by_test_id("detail")).to_be_visible()
    expect(page.get_by_test_id("detail")).to_contain_text(RUNNING["unit"])
    expect(page.get_by_test_id("list")).to_be_hidden()
    page.get_by_test_id("list-back").tap()
    expect(row(page, RUNNING)).to_be_visible()
    page.get_by_test_id("filters-back").tap()
    expect(page.get_by_test_id("filters")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def menus(page, host):
    """More and Restart Policy: Framework7 popovers driven by touch and keyboard, focus returning to their buttons."""
    row(page, WORKER).tap()
    policy = page.get_by_test_id("setting-restart")
    expect(policy).to_contain_text("On Failure")
    policy.focus()
    page.keyboard.press("Enter")
    menu = page.get_by_role("menu", name="Restart Policy")
    expect(menu.get_by_role("menuitemradio", name="On Failure")).to_be_focused()
    expect(menu.get_by_role("menuitemradio", name="On Failure")).to_have_attribute("aria-checked", "true")
    page.keyboard.press("ArrowDown")
    expect(menu.get_by_role("menuitemradio", name="Always")).to_be_focused()
    page.keyboard.press("Enter")
    expect(menu).to_have_count(0)
    expect(policy).to_contain_text("Always")
    expect(policy).to_be_focused()
    more = page.get_by_test_id("detail-more")
    more.tap()
    page.get_by_role("menu", name="More for service").get_by_role("menuitem", name="Restart").tap()
    expect(page.get_by_test_id("detail")).to_contain_text("Restarted just now")
    changes = [(method, path) for method, path, _ in host.requests if method != "GET"]
    assert changes == [("PATCH", "/api/services/index-worker"), ("POST", "/api/services/index-worker/restart")], changes
    changed = next(service for service in host.rows if service["unit"] == WORKER["unit"])
    assert changed["restart_policy"] == "always", changed



def rapid_dismissal(page, host):
    """With motion allowed for the rest of the UI (the menus themselves open and close without animation), a menu
    dismissed, replaced or outlived by a breakpoint change leaves no popover, backdrop or late callback behind, and
    focus goes back to its button."""
    row(page, WORKER).tap()
    more = page.get_by_test_id("detail-more")
    popover = page.locator(".popover")
    for _ in range(3):
        more.click()
        page.keyboard.press("Escape")
    expect(popover).to_have_count(0)
    expect(more).to_be_focused()
    # A tap outside closes the menu; the Restart Policy button opens a new one at once.
    more.click()
    policy = page.get_by_test_id("setting-restart")
    box = policy.bounding_box()
    page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    policy.click()
    expect(popover).to_have_count(1)
    expect(page.get_by_role("menu", name="Restart Policy")).to_be_visible()
    page.keyboard.press("Escape")
    expect(popover).to_have_count(0)
    # A menu open when the window crosses a breakpoint closes; focus moves to a control that is still shown.
    more.click()
    expect(popover).to_have_count(1)
    page.set_viewport_size({"width": 402, "height": 874})
    expect(popover).to_have_count(0)
    expect(page.locator(".popover-backdrop.backdrop-in")).to_have_count(0)
    page.wait_for_timeout(500)
    assert not host.requests or all(method == "GET" for method, _, _ in host.requests), host.requests


rapid_dismissal.motion = True


PANES = ("filters", "inventory", "inspector")
# The rendered controls in the window, measured in one evaluation so a layout change cannot land between finding a
# control and reading its rectangle.
RENDERED_CONTROLS = """() => [...document.querySelectorAll("#workspace a[href], #workspace button:not([tabindex='-1'])")]
  .filter(node => node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden')
  .map(node => { const box = node.getBoundingClientRect(); return { left: box.left, right: box.right, html: node.outerHTML.slice(0, 160) }; })"""


def responsive(page, host):
    """The five review sizes: the panes each width shows, nothing wider than the window, the selection, search and
    scroll position kept across a rotation, and the description field kept in view above a software keyboard."""
    shown = {402: ("inventory",), 874: ("inventory", "inspector"), 834: ("inventory", "inspector"),
             1032: PANES, 1280: PANES}
    for width, height in SIZES:
        page.set_viewport_size({"width": width, "height": height})
        # Wait for the layout of this size before measuring it.
        for pane in PANES:
            if pane in shown[width]:
                expect(page.get_by_test_id(pane)).to_be_visible()
            else:
                expect(page.get_by_test_id(pane)).to_be_hidden()
        expect(row(page, WORKER)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        for control in page.evaluate(RENDERED_CONTROLS):
            assert control["left"] >= -1 and control["right"] <= width + 1, (width, control)
    # Search and the open service survive rotating from the iPad to the phone and back.
    page.set_viewport_size({"width": 1032, "height": 1376})
    search = page.get_by_test_id("search").locator("input")
    search.fill("index")
    row(page, WORKER).tap()
    # Start and Restart stay readable in both appearances (WCAG AA for their 14-pixel labels).
    for action in ("action-toggle", "action-restart"):
        ratio = page.get_by_test_id(action).evaluate(CONTRAST)
        assert ratio >= 4.5, (action, round(ratio, 2))
    page.set_viewport_size({"width": 402, "height": 874})
    expect(page.get_by_test_id("detail")).to_contain_text(WORKER["unit"])
    expect(page.get_by_test_id("inventory")).to_be_hidden()
    page.set_viewport_size({"width": 1032, "height": 1376})
    expect(search).to_have_value("index")
    expect(row(page, WORKER)).to_have_attribute("aria-current", "true")
    # On the phone, the description field stays in view when a software keyboard shortens the window.
    page.set_viewport_size({"width": 402, "height": 874})
    page.get_by_test_id("setting-description").tap()
    field = page.get_by_test_id("setting-description-field").locator("input")
    expect(field).to_be_focused()
    page.set_viewport_size({"width": 402, "height": 360})
    expect(field).to_be_in_viewport(ratio=1)
    page.keyboard.press("Escape")
    expect(page.get_by_test_id("setting-description")).to_be_focused()
    # The scrolled list keeps its place when a phone turns to landscape (a short phone, so the list scrolls).
    page.get_by_test_id("list-back").tap()
    page.set_viewport_size({"width": 402, "height": 360})
    search.fill("")
    expect(page.get_by_test_id("list").locator("li")).to_have_count(len(DESIGN_SERVICES))
    scroller = page.get_by_test_id("inventory").locator(".page-content")
    # WebKit applies a new viewport size after the call returns: scroll once the list overflows the short window.
    expect(page.locator(".toolbar-bottom").get_by_test_id("search")).to_be_visible()
    page.wait_for_function("el => el.scrollHeight - el.clientHeight >= 120", arg=scroller.element_handle(), timeout=3000)
    scroller.evaluate("el => { el.scrollTop = 120; }")
    page.set_viewport_size({"width": 874, "height": 402})
    expect(page.get_by_test_id("inspector")).to_be_visible()
    # Check after WebKit has had a chance to scroll the still-focused field into view.
    scroller.evaluate("""async () => {
      for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
    }""")
    # Two panes can fit on a landscape phone. Its compact toolbar still needs a gap before Filters.
    title = page.locator("#inventory-title").bounding_box()
    filters = page.get_by_test_id("filters-back").bounding_box()
    assert title["x"] + title["width"] + 8 <= filters["x"], (title, filters)
    expect(search).to_be_focused()
    assert scroller.evaluate("el => el.scrollTop") == 120, "the list lost its scroll position"


def run(browser, public_dir, check, viewport, scheme):
    host = ScopedServices(rows=DESIGN_SERVICES, capabilities=("control", "configure")) \
        if check in (managed_fixture, menus, rapid_dismissal, responsive) else ScopedServices()
    if check is unavailable_then_empty:
        host.configure(available=False)
    with serve(public_dir, host) as mount:
        # The checks ask for reduced motion unless they check behaviour with motion allowed.
        context = browser.new_context(viewport=viewport, has_touch=True, color_scheme=scheme,
                                      reduced_motion="no-preference" if getattr(check, "motion", False) else "reduce")
        try:
            page = context.new_page()
            page.set_default_timeout(7500)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("response", lambda response: errors.append(response.url)
                    if response.status >= 400 and "/api/" not in response.url else None)
            origin = mount.removesuffix("/apps/services")

            def route_local(route):
                if route.request.url.startswith(origin + "/"):
                    route.continue_()
                else:
                    errors.append(f"External request: {route.request.url}")
                    route.abort()

            context.route("**/*", route_local)
            if check is cold_start:
                check(page, mount, host)
            else:
                page.goto(mount if check is compact else f"{mount}/")
                check(page, host)
            assert page.evaluate(f"matchMedia('(prefers-color-scheme: {scheme})').matches")
            background = page.get_by_test_id("workspace").evaluate("el => getComputedStyle(el).backgroundColor")
            red, green, blue = map(int, re.findall(r"\d+", background)[:3])
            assert (max(red, green, blue) < 128) == (scheme == "dark"), background
            assert not errors, errors
            expect(page.locator('input[type=password]')).to_have_count(0)
            assert all(auth is None for _, _, auth in host.requests), host.requests
            if not host.capabilities:
                assert all(method == "GET" for method, _, _ in host.requests), host.requests
        finally:
            context.close()


def installed_package(app, *chain):
    """The package.json of the installed copy at the end of the chain, resolved as Node does: the first name from the
    app, each next one from the real location of the one before. Nested copies (dom7's own ssr-window) fall out of that."""
    where = app.resolve()
    for name in chain:
        for directory in (where, *where.parents):
            base = directory if directory.name == "node_modules" else directory / "node_modules"
            if (base / name / "package.json").is_file():
                where = (base / name).resolve()
                break
        else:
            raise AssertionError(f"{name} is not installed for {app}")
    return json.loads((where / "package.json").read_text(encoding="utf-8"))


BUNDLED = {
    "framework7": ("framework7",), "framework7-svelte": ("framework7-svelte",), "framework7-icons": ("framework7-icons",),
    "svelte": ("svelte",), "dom7": ("framework7", "dom7"), "ssr-window": ("framework7", "ssr-window"),
    "dom7/node_modules/ssr-window": ("framework7", "dom7", "ssr-window"),
}


def check_notices(public_dir):
    """notices.txt names each package copy the bundle carries, nested copies included, at its locked version."""
    notices = (public_dir / "notices.txt").read_text(encoding="utf-8")
    for path, chain in BUNDLED.items():
        name = path.rsplit("node_modules/", 1)[-1]
        heading = f'{name} {installed_package(ROOT, *chain)["version"]} (MIT)'
        assert re.search(rf"^{re.escape(heading)}$", notices, re.M), f"notices.txt lacks {heading}"
    assert "uikit" not in notices.lower() and "phosphor" not in notices.lower()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), required=True)
    parser.add_argument("--public-dir", type=Path, required=True)
    parser.add_argument("--browser-executable", type=Path, help="Use an existing local browser binary")
    args = parser.parse_args()
    for relative in ("index.html", "notices.txt"):
        if not (args.public_dir / relative).is_file():
            parser.error(f"the extracted public directory is missing {relative}")
    for pattern in ("assets/*.js", "assets/*.css"):
        if len(list(args.public_dir.glob(pattern))) != 1:
            parser.error(f"the extracted public directory needs one {pattern}")
    check_notices(args.public_dir)
    cases = [(check, WIDE, "light") for check in (
        cold_start, partial_list, filter_keyboard, read_only, managed_fixture, menus, rapid_dismissal, refresh,
        unavailable_then_empty,
    )] + [(compact, COMPACT, scheme) for scheme in ("light", "dark")] + [
        (responsive, {"width": 1032, "height": 1376}, scheme) for scheme in ("light", "dark")]
    failures = []
    with sync_playwright() as playwright:
        browser_type = getattr(playwright, args.browser)
        browser = browser_type.launch(executable_path=args.browser_executable)
        try:
            for check, viewport, scheme in cases:
                label = f"{args.browser}: {check.__name__} ({scheme})"
                try:
                    run(browser, args.public_dir, check, viewport, scheme)
                    print(f"{label} passed", flush=True)
                except Exception as failure:
                    failures.append(f"{label}\n{failure}")
        finally:
            browser.close()
    if failures:
        raise AssertionError("\n\n".join(failures))


if __name__ == "__main__":
    main()
