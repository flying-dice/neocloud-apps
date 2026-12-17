"""Exercise the extracted Processes release in a touch-enabled browser."""

import argparse
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright

from controls import (assert_reachable_controls, choose_from_menu, keyboard_order_and_disabled,
                      notices_name_each_package_copy, rapid_dismissal, readings_held, responsive_layouts, row,
                      stop_refreshing, tab_to)
from fixture import DESIGN_PROCESSES, MACHINE, REPLACEMENT, WATCHER, WORKER, ScopedHost, process, serve

WIDE = {"width": 1100, "height": 780}
COMPACT = {"width": 360, "height": 420}
LONG_PROCESS = process(328, 6402, "postgres: reporting service with a long worker name", managed=False, cpu=12)








def opens_directly(page, host):
    expect(row(page, WORKER)).to_be_visible()
    expect(row(page, WATCHER)).to_be_visible()
    # The qualified provider reports cumulative ticks and its scope, not utilization or process metadata (NEOC-614).
    expect(page.get_by_test_id("process-panel")).to_contain_text("CPU ticks")
    expect(page.get_by_test_id("process-list")).not_to_contain_text("%")
    expect(page.get_by_test_id("reading-scope")).to_have_text("UID 1000 · Provider process tree")
    row(page, WORKER).tap()
    facts = page.get_by_test_id("process-facts")
    expect(facts).to_contain_text("CPU ticks")
    expect(facts).to_contain_text("UID 1000")
    for absent in ("Virtual Memory", "Running Time", "Executable", "Command"):
        expect(facts).not_to_contain_text(absent)

    page.get_by_test_id("nav-machine").tap()
    machine = page.get_by_test_id("machine-panel")
    expect(machine).to_be_visible()
    expect(machine).to_contain_text(MACHINE["kernel"])
    expect(page.get_by_test_id("machine-swap")).to_contain_text("This machine did not report any")
    expect(page.get_by_test_id("machine-processor")).to_contain_text("Utilization unavailable")
    page.get_by_test_id("nav-processes").tap()
    expect(row(page, WORKER)).to_be_visible()

    # Do not reload while a periodic reading is still in flight. WebKit reports
    # the cancelled request as an access-control error on the outgoing page.
    stop_refreshing(page)
    expect(page.get_by_test_id("refresh")).to_be_enabled()

    # These web operations are human-session routes. No agent route is registered.
    for path in ("agents", "agent/processes"):
        response = page.request.get(f"./api/{path}")
        assert response.status == 404, response.url
    page.reload(wait_until="networkidle")
    expect(row(page, WORKER)).to_be_visible()
    assert not host.endings()


def failure_and_retry(page, host):
    status = page.get_by_test_id("reading-status")
    retry = page.get_by_test_id("retry")
    expect(status).to_contain_text("The host provider is not answering.")
    expect(page.get_by_test_id("process-row")).to_have_count(0)
    expect(retry).to_be_visible()
    host.set_available(True)
    retry.tap()
    expect(row(page, WORKER)).to_be_visible()
    stop_refreshing(page)
    row(page, WORKER).tap()
    inspector = page.get_by_test_id("inspector")
    expect(inspector).to_contain_text(WORKER["id"])
    expect(page.get_by_test_id("terminate")).to_be_enabled()

    host.set_available(False)
    page.get_by_test_id("refresh").tap()
    expect(status).to_contain_text(re.compile("showing the last reading", re.I))
    expect(row(page, WORKER)).to_be_visible()
    expect(inspector).to_contain_text(WORKER["id"])
    expect(page.get_by_test_id("terminate")).to_be_disabled()
    expect(page.get_by_test_id("force-terminate")).to_be_disabled()
    # While the next reading is on its way, the last reading's Try Again is unavailable, out of the Tab order and
    # ignores Enter. A press during a reading queues another one for when it ends, so the check counts every reading
    # the app asks for until it has stayed idle.
    readings = []

    def count(request):
        if request.url.endswith("/api/processes"):
            readings.append(request.url)
    page.on("request", count)
    with readings_held(page):
        page.get_by_test_id("refresh").tap()
        expect(retry).to_have_attribute("aria-disabled", "true")
        expect(retry).to_have_attribute("tabindex", "-1")
        assert_reachable_controls(page)
        retry.focus()
        page.keyboard.press("Enter")
    expect(retry).to_have_attribute("tabindex", "0")
    # A queued reading would start as soon as the held one ends and disable the control again.
    page.wait_for_timeout(500)
    expect(retry).to_have_attribute("tabindex", "0")
    expect(retry).not_to_have_attribute("aria-disabled", "true")
    page.remove_listener("request", count)
    assert len(readings) == 1, readings
    host.reuse_pid()
    host.set_available(True)
    page.get_by_test_id("refresh").tap()
    expect(row(page, REPLACEMENT)).to_be_visible()
    expect(row(page, WORKER)).to_have_count(0)
    expect(status).to_be_hidden()
    assert not host.endings()




def keyboard_search(page, host):
    search = page.get_by_test_id("process-search").locator("input")
    expect(row(page, WORKER)).to_be_visible()
    stop_refreshing(page)
    tab_to(page, search)
    page.keyboard.type("WATCH")
    expect(row(page, WATCHER)).to_be_visible()
    expect(row(page, WORKER)).to_have_count(0)
    page.keyboard.press("ControlOrMeta+A")
    page.keyboard.type("31")
    expect(row(page, WATCHER)).to_be_visible()
    expect(row(page, WORKER)).to_have_count(0)
    tab_to(page, row(page, WATCHER))
    page.keyboard.press("Enter")
    inspector = page.get_by_test_id("inspector")
    expect(inspector).to_be_visible()
    expect(inspector).to_contain_text(WATCHER["name"])
    expect(inspector).to_contain_text(str(WATCHER["pid"]))
    expect(page.get_by_test_id("process-list")).to_be_visible()
    for action in ("terminate", "force-terminate"):
        ending = page.get_by_test_id(action)
        expect(ending).to_be_disabled()
    assert not host.endings()


def compact_navigation(page, host):
    expect(row(page, WATCHER)).to_be_visible()
    expect(page.get_by_test_id("inspector")).to_be_hidden()
    row(page, WATCHER).tap()
    expect(page.get_by_test_id("inspector")).to_contain_text(WATCHER["name"])
    expect(page.get_by_test_id("process-list")).to_be_hidden()
    page.get_by_test_id("back-to-processes").tap()
    expect(row(page, WATCHER)).to_be_visible()
    page.get_by_test_id("sidebar-toggle").tap()
    page.get_by_test_id("nav-machine").tap()
    machine = page.get_by_test_id("machine-panel")
    expect(machine).to_be_visible()
    expect(machine).to_contain_text(MACHINE["kernel"])
    page.get_by_test_id("sidebar-toggle").tap()
    page.get_by_test_id("nav-processes").tap()
    expect(row(page, WATCHER)).to_be_visible()
    assert not host.endings()


def first_reading_skeleton(page, host):
    """While the first reading is on its way Framework7's skeletons stand in for the list and the inspector, in the
    boxes the reading then takes."""
    for width in (402, 1032):
        with readings_held(page, "**/api/**"):
            page.set_viewport_size({"width": width, "height": 1000})
            page.goto("./")
            loading = page.get_by_test_id("reading-loading")
            expect(loading).to_have_attribute("aria-busy", "true")
            expect(page.get_by_test_id("loading-status")).to_have_text("Reading the machine")
            rows = loading.locator("li.process-row")
            expect(rows).to_have_count(7)
            skeleton = [rows.nth(index).bounding_box() for index in range(7)]
            if width >= 900:
                # Nothing is selected until someone chooses a row: the inspector stays empty.
                expect(page.get_by_test_id("process-detail")).to_contain_text("No Process Selected")
        expect(page.get_by_test_id("process-row")).to_have_count(7)
        expect(loading).to_have_count(0)
        expect(page.get_by_test_id("loading-status")).to_have_text("")
        loaded = [page.get_by_test_id("process-row").nth(index).bounding_box() for index in range(7)]
        for before, after in zip(skeleton, loaded):
            for side in ("x", "y", "width", "height"):
                assert abs(before[side] - after[side]) <= 0.5, (width, side, before, after)
    assert not host.endings()


def focus_across_widths(page, host):
    """keepFocusAcrossBreakpoints (src/focus.js): a focused control that a resize hides hands focus to a visible one,
    both directions across 900 and 700, for a resized window and for the Launcher's resized app frame."""
    def focused_and_visible(locator):
        expect(locator).to_be_visible()
        expect(locator).to_be_focused()

    resize = lambda width: page.set_viewport_size({"width": width, "height": 1000})
    toggle, heading = page.get_by_test_id("sidebar-toggle"), page.get_by_test_id("sidebar-title")
    expect(row(page, WORKER)).to_be_visible()
    # The closed overlay's trigger: the docked sidebar's heading on a desktop, the trigger on a tablet or phone.
    for width in (1032, 1440):
        toggle.focus()
        resize(width)
        focused_and_visible(heading)
        resize(834)
        focused_and_visible(toggle)
    resize(402)
    focused_and_visible(toggle)
    resize(1032)
    focused_and_visible(heading)
    resize(402)
    focused_and_visible(toggle)
    # The open overlay's Back control, then Escape at a fixed width.
    resize(834)
    toggle.tap()
    close = page.get_by_test_id("sidebar-close")
    close.focus()
    resize(1032)
    focused_and_visible(heading)
    resize(834)
    focused_and_visible(toggle)
    toggle.tap()
    expect(page.get_by_test_id("sidebar")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.get_by_test_id("nav-processes")).to_be_hidden()
    focused_and_visible(toggle)
    # The phone's inspector Back: the inspector's heading beside the list and again on the phone.
    resize(402)
    row(page, WORKER).tap()
    back = page.get_by_test_id("back-to-processes")
    back.focus()
    resize(1032)
    focused_and_visible(page.get_by_test_id("inspector-title"))
    resize(402)
    focused_and_visible(page.get_by_test_id("inspector-title"))

    page.set_viewport_size({"width": 1500, "height": 1000})
    page.set_content(f'<iframe src="{page.url}" style="width: 834px; height: 900px; border: 0"></iframe>')
    frame = page.frame_locator("iframe")
    frame_resize = lambda width: page.locator("iframe").evaluate("(frame, width) => { frame.style.width = width + 'px'; }", width)
    toggle, heading = frame.get_by_test_id("sidebar-toggle"), frame.get_by_test_id("sidebar-title")
    expect(frame.get_by_test_id("process-row").first).to_be_visible()
    for _ in range(2):
        toggle.focus()
        frame_resize(1032)
        focused_and_visible(heading)
        frame_resize(402)
        focused_and_visible(toggle)
        frame_resize(834)
        focused_and_visible(toggle)
    assert not host.endings()


def compact_row_density_and_back(page, host):
    long_row = row(page, LONG_PROCESS)
    expect(long_row).to_be_visible()
    expect(long_row).to_have_accessible_name(re.compile(re.escape(LONG_PROCESS["name"])))
    standard_height = row(page, WORKER).bounding_box()["height"]
    assert 62 <= standard_height <= 63, standard_height
    long_height = long_row.bounding_box()["height"]
    assert abs(long_height - standard_height) <= 1, (long_height, standard_height)

    long_row.tap()
    expect(page.get_by_test_id("process-name")).to_have_text(LONG_PROCESS["name"])
    back = page.get_by_test_id("back-to-processes")
    expect(back).to_have_accessible_name("Back to Processes")
    expect(back.locator("span")).to_have_text("Processes")
    back_bounds = back.bounding_box()
    assert min(back_bounds["width"], back_bounds["height"]) >= 44, back_bounds
    back.press("Enter")
    expect(long_row).to_be_focused()
    assert not host.endings()


def open_ending(page, action):
    stop_refreshing(page)
    row(page, WORKER).tap()
    page.get_by_test_id(action).tap()
    dialog = page.get_by_test_id("confirmation")
    expect(dialog).to_be_visible()
    expect(dialog).to_contain_text(WORKER["name"])
    return dialog


def expected_ending(action):
    return ("POST", f'/api/processes/{WORKER["id"]}/{action}', {"confirm": True}, True)


def delayed_confirmation_focus(page, host):
    """Hold the fixture response until the dialog closes, with and without further navigation."""
    pending = []
    page.route("**/api/processes/*/terminate", lambda route: pending.append(route))
    dialog = open_ending(page, "terminate")
    button = page.get_by_test_id("terminate")
    interval = page.get_by_test_id("refresh-interval")
    for move_focus in (False, True):
        if move_focus:
            button.tap()
        page.get_by_test_id("confirm-action").tap()
        expect(dialog).to_have_count(0)
        expect(button).to_be_disabled()
        expect(page.get_by_test_id("inspector-title")).to_be_focused()
        if move_focus:
            interval.focus()
        pending.pop().continue_()
        expect(button).to_be_enabled()
        expect(interval if move_focus else button).to_be_focused()
    assert host.endings() == [expected_ending("terminate")] * 2


def confirmed_and_cancelled_endings(page, host):
    dialog = open_ending(page, "terminate")
    assert not host.endings()
    page.get_by_test_id("cancel-confirmation").tap()
    expect(dialog).to_be_hidden()
    expect(row(page, WORKER)).to_be_visible()
    assert not host.endings()

    page.get_by_test_id("terminate").tap()
    expect(dialog).to_be_visible()
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    assert not host.endings()

    page.get_by_test_id("terminate").tap()
    page.get_by_test_id("confirm-action").tap()
    result = page.get_by_test_id("ending-result")
    expect(result).to_contain_text(re.compile("asked.*quit", re.I))
    expect(row(page, WORKER)).to_be_visible()
    assert host.endings() == [expected_ending("terminate")]

    page.get_by_test_id("force-terminate").tap()
    expect(dialog).to_contain_text(re.compile("cannot save|can.t save|without saving", re.I))
    page.get_by_test_id("confirm-action").tap()
    expect(result).to_contain_text(re.compile("stopped", re.I))
    expect(row(page, WORKER)).to_have_count(0)
    assert host.endings() == [expected_ending("terminate"), expected_ending("force-terminate")]
    assert WATCHER["id"] in host.rows


def card_fixture(page, host):
    """Provider-blocked states (NEOC-614) built against the fixture provider that serves the approved card's data."""
    indexer, workspace = DESIGN_PROCESSES[0], DESIGN_PROCESSES[3]
    rows = page.get_by_test_id("process-row")
    expect(rows).to_have_count(7)
    expect(rows.first).to_contain_text("Indexer")
    expect(rows.first).to_contain_text("PID 18442 · sam")
    expect(rows.first).to_contain_text("68.2%")
    expect(rows.first).to_contain_text("1.2 GB")
    expect(page.get_by_test_id("reading-caption")).to_contain_text("7 processes")
    expect(page.get_by_test_id("reading-scope")).to_have_count(0)
    choose_from_menu(page, "process-sort", "Memory")
    expect(page.get_by_test_id("process-sort")).to_contain_text("Memory")
    expect(rows.first).to_contain_text("Indexer")
    expect(rows.nth(1)).to_contain_text("Window Service")
    choose_from_menu(page, "process-sort", "Name")
    expect(rows.first).to_contain_text("Indexer")
    expect(rows.nth(1)).to_contain_text("Log Service")
    choose_from_menu(page, "process-sort", "CPU")
    row(page, indexer).tap()
    facts = page.get_by_test_id("process-facts")
    for text in ("68.2% of one core", "1.2 GB", "3.1 GB", "1h 24m", "sam", "Workspace · 1748", "/opt/atlas/indexer --watch"):
        expect(facts).to_contain_text(text)
    expect(facts).not_to_contain_text("Threads")
    expect(page.get_by_test_id("process-state").locator(".chip-label")).to_have_text("Running")
    expect(page.get_by_test_id("terminate")).to_be_enabled()
    expect(page.get_by_test_id("ending-reason")).to_have_count(0)
    page.get_by_test_id("related-process").tap()
    expect(page.get_by_test_id("process-name")).to_have_text("Workspace")
    expect(row(page, workspace)).to_have_attribute("aria-current", "true")
    expect(page.get_by_test_id("ending-reason")).to_contain_text("operator allowed")
    page.get_by_test_id("nav-machine").tap()
    expect(page.get_by_test_id("machine-processor")).to_contain_text("23.4%")
    expect(page.get_by_test_id("machine-swap")).to_contain_text("1.4 GB")
    expect(page.get_by_test_id("machine-disks")).to_contain_text("412 GB")
    expect(page.get_by_test_id("machine-panel")).to_contain_text("179.7 KB/s")
    assert not host.endings()


def cross_origin_endings(page, host):
    path = f'./api/processes/{WORKER["id"]}/terminate'
    assert page.request.post(path, data={"confirm": True}).status == 403
    assert page.request.post(path, data={"confirm": True}, headers={
        "X-Processes-Request": "1",
        "Sec-Fetch-Site": "cross-site",
    }).status == 403
    assert not host.endings()


def reused_pid(page, host):
    open_ending(page, "force-terminate")
    assert not host.endings()
    host.reuse_pid()
    page.get_by_test_id("confirm-action").tap()
    expect(page.get_by_test_id("ending-result")).to_contain_text(
        re.compile("already ended|has quit|has ended|pid.*(reused|changed|belongs)|different process|another process|choose.*again|start time", re.I)
    )
    assert host.endings() == [expected_ending("force-terminate")]
    assert REPLACEMENT["id"] in host.rows
    expect(row(page, REPLACEMENT)).to_be_visible()
    expect(page.get_by_test_id("inspector")).to_contain_text(WORKER["id"])
    expect(page.get_by_test_id("force-terminate")).to_be_disabled()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), required=True)
    parser.add_argument("--public-dir", type=Path, required=True)
    parser.add_argument("--executable", type=Path, help="Use a locally installed browser executable.")
    args = parser.parse_args()
    for relative in ("index.html", "notices.txt"):
        if not (args.public_dir / relative).is_file():
            parser.error(f"the extracted public directory is missing {relative}")
    for pattern in ("assets/*.js", "assets/*.css"):
        if len(list(args.public_dir.glob(pattern))) != 1:
            parser.error(f"the extracted public directory needs one {pattern}")

    checks = (
        (opens_directly, WIDE),
        (card_fixture, WIDE),
        (first_reading_skeleton, WIDE),
        (cross_origin_endings, WIDE),
        (failure_and_retry, WIDE),
        (keyboard_search, WIDE),
        (compact_navigation, COMPACT),
        (focus_across_widths, {"width": 834, "height": 1000}),
        (compact_row_density_and_back, COMPACT),
        (confirmed_and_cancelled_endings, WIDE),
        (reused_pid, WIDE),
        (keyboard_order_and_disabled, WIDE),
        (rapid_dismissal, WIDE),
        (delayed_confirmation_focus, WIDE),
        (responsive_layouts, WIDE),
    )
    notices_name_each_package_copy(args.public_dir)
    for asset in args.public_dir.rglob("*"):
        if asset.is_file():
            data = asset.read_bytes()
            assert WORKER["id"].encode() not in data, asset

    failures = []
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.browser).launch(executable_path=args.executable)
        try:
            for check, viewport in checks:
                host = ScopedHost(design=check in (card_fixture, first_reading_skeleton, responsive_layouts))
                if check is failure_and_retry:
                    host.set_available(False)
                if check is compact_row_density_and_back:
                    host.rows[LONG_PROCESS["id"]] = LONG_PROCESS.copy()
                with serve(args.public_dir, host) as mount:
                    context = browser.new_context(base_url=f"{mount}/", viewport=viewport, has_touch=True)
                    try:
                        context.set_default_timeout(10000)
                        page = context.new_page()
                        errors = []
                        page.on("pageerror", lambda error: errors.append(str(error)))
                        page.on("response", lambda response: errors.append(response.url)
                                if response.status >= 400 and "/api/" not in response.url else None)
                        origin = mount.removesuffix("/apps/processes")

                        def route_local(route):
                            if route.request.url.startswith(origin + "/"):
                                route.continue_()
                            else:
                                errors.append(f"Unexpected external request: {route.request.url}")
                                route.abort()

                        context.route("**/*", route_local)
                        page.goto("./")
                        check(page, host)
                        assert not errors, errors
                        expect(page.locator("input[type=password]")).to_have_count(0)
                        print(f"{args.browser}: {check.__name__} passed", flush=True)
                    except Exception as failure:
                        failures.append(f"{check.__name__}: {failure}")
                    finally:
                        context.close()
        finally:
            browser.close()
    if failures:
        raise AssertionError("\n\n".join(failures))


if __name__ == "__main__":
    main()
