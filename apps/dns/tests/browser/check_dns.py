"""Exercise the sealed DNS browser assets against a loopback preview fixture."""

import argparse
import json
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright

from fixture import APPROVED_RECORDS, ARCHIVE_V4, ARCHIVE_V6, MOUNT, NEW_V6, OTHER, SERVER, WILDCARD, Preview, Provider, serve

WIDE = {"width": 1100, "height": 780}
COMPACT = {"width": 360, "height": 420}
TABLET = {"width": 1032, "height": 1376}
WILD_NAME = WILDCARD["name"]


def action(page, name):
    return page.locator(f'[data-action="{name}"]:visible')


def navigate(page, name, *, touch=False):
    if touch:
        action(page, "drawer").tap()
    target = page.get_by_test_id("sidebar").get_by_test_id(f"nav-{name}")
    if touch:
        target.tap()
    else:
        target.click()
    expect(page.get_by_role("heading", name=name.title(), exact=True)).to_be_visible()


def row(page, record, address=None):
    return page.locator(f'#name-rows [data-record="{record["name"]}|{address or record["address"]}"]')


def tab_to(page, control):
    for _ in range(24):
        if control.evaluate("(element) => element === document.activeElement"):
            return
        page.keyboard.press("Tab")
    expect(control).to_be_focused()


def check_access(page, url, _fixture):
    state = "?view=all%20names#list"
    with page.expect_response(lambda response: re.fullmatch(re.escape(url) + r"/assets/[^/]+\.css", response.url) and response.ok):
        page.goto(url + state)
    expect(page).to_have_url(url + "/" + state)
    expect(row(page, WILDCARD)).to_be_visible()
    expect(page.locator("input[type=password]")).to_have_count(0)
    tab_to(page, row(page, WILDCARD))
    row(page, WILDCARD).press("Enter")
    expect(page.get_by_test_id("record-detail")).to_contain_text(WILD_NAME)
    reload_between_polls(page)
    expect(row(page, OTHER)).to_be_visible()


def reload_between_polls(page):
    """Reload right after the window's board poll answers: WebKit reports a read cut off by the reload as a page error."""
    with page.expect_response(lambda response: response.url.endswith("/api/board")):
        pass
    page.reload()


def no_overflow(page):
    assert page.evaluate("""() => document.documentElement.scrollWidth <= innerWidth
        && [...document.querySelectorAll('main, section, form')].every(element =>
             element.clientWidth === 0 || element.scrollWidth <= element.clientWidth + 1)""")


def check_empty_names(page, url, _fixture):
    page.goto(url + "/")
    expect(page.get_by_test_id("names-count")).to_have_text("0 names, 0 addresses")
    expect(page.get_by_test_id("empty")).to_have_attribute("data-glyph", "globe")
    search = page.get_by_role("searchbox")
    expect(page.get_by_test_id("empty").get_by_role("button")).to_have_count(0)
    add = page.get_by_test_id("add-name")
    expect(add).to_be_visible()
    assert search.bounding_box()["height"] == 44
    search.fill("demo")
    expect(page.get_by_test_id("empty")).to_have_attribute("data-glyph", "search")
    tablet = {"width": 834, "height": 1210}
    for viewport in (COMPACT, {"width": 874, "height": 402}, tablet, COMPACT):
        page.set_viewport_size(viewport)
        # The field remounts in the pane when a wider layout replaces the phone toolbar.
        container = ".nc-search-inset" if viewport == tablet else ".nc-collection-toolbar"
        expect(search).to_have_count(1)
        if viewport != tablet:
            expect(page.get_by_test_id("names-toolbar").get_by_test_id("add-name")).to_be_visible()
            assert add.bounding_box()["y"] > viewport["height"] - 100
        expect(page.locator(container).get_by_role("searchbox")).to_have_value("demo")
        expect(page.locator(container + " .input-clear-button")).to_be_visible()
        # The glass capsule owns the fill in the toolbar. The tablet field paints its own.
        assert search.evaluate("""input => {
            const painted = input.closest('.nc-collection-toolbar .searchbar') || input;
            const color = getComputedStyle(painted).backgroundColor;
            return color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent'
                && color !== getComputedStyle(input.closest('.page')).backgroundColor;
        }""")
    page.locator(".nc-collection-toolbar .input-clear-button").tap()
    expect(search).to_have_value("")
    box = add.bounding_box()
    assert box["height"] == box["width"] == 44
    assert box["x"] > COMPACT["width"] - 80 and box["y"] > COMPACT["height"] - 100
    assert abs(search.bounding_box()["y"] - box["y"]) < 1
    add.tap()
    expect(page.locator("#record-name-input")).to_be_focused()
    page.keyboard.press("Escape")
    expect(add).to_be_focused()


def check_compact(page, url, _fixture):
    page.goto(url + "/")
    assert page.evaluate("() => matchMedia('(prefers-color-scheme: dark)').matches")
    # Framework7 follows the appearance with its dark class on the root, and the window's colours follow it.
    expect(page.locator("html")).to_have_class(re.compile(r"\bdark\b"))
    color = "() => getComputedStyle(document.querySelector('[data-testid=workspace]')).backgroundColor"
    dark = page.evaluate(color)
    page.emulate_media(color_scheme="light")
    page.wait_for_function(f"dark => ({color})() !== dark", arg=dark)
    page.emulate_media(color_scheme="dark")
    page.wait_for_function(f"dark => ({color})() === dark", arg=dark)
    expect(page.locator("#names-count")).to_have_text("2 names, 2 addresses")
    expect(page.locator("#name-rows [data-record]")).to_have_count(2)
    assert row(page, WILDCARD).evaluate("(element) => element.getBoundingClientRect().top") < row(
        page, OTHER).evaluate("(element) => element.getBoundingClientRect().top")
    search = page.get_by_role("searchbox")
    search.tap()
    search.fill("HOST2")
    expect(page.locator("#names-count")).to_have_text("1 name, 1 address")
    expect(row(page, OTHER)).to_have_count(0)
    search.fill("db8::10")
    expect(row(page, OTHER)).to_be_visible()
    search.fill("missing.example.test")
    expect(search).to_have_attribute("autocorrect", "off")
    expect(page.get_by_text("No Matching Names", exact=True)).to_be_visible()
    expect(page.get_by_text("No names match", exact=False)).to_contain_text("missing.example.test")
    search.fill("")
    expect(row(page, WILDCARD)).to_be_visible()
    no_overflow(page)

    row(page, WILDCARD).tap()
    detail = page.locator("#detail")
    expect(detail.get_by_role("heading", name=WILD_NAME)).to_be_visible()
    expect(detail.get_by_text(f"*.{WILD_NAME}", exact=True)).to_be_visible()
    no_overflow(page)
    action(page, "back").tap()
    expect(row(page, OTHER)).to_be_visible()
    navigate(page, "overview", touch=True)
    expect(page.get_by_test_id("service-status")).to_contain_text("DNS service unavailable")
    expect(page.locator("#primary").get_by_role("switch")).to_have_count(0)
    navigate(page, "log", touch=True)
    expect(page.locator("#primary")).to_contain_text(re.compile("log", re.I))
    navigate(page, "settings", touch=True)
    page.get_by_test_id("setting-row-port").tap()
    expect(page.get_by_test_id("setting-title")).to_be_focused()
    expect(page.locator("#setting-port-input")).to_be_editable()
    no_overflow(page)
    page.get_by_test_id("back-to-settings").tap()
    expect(page.get_by_test_id("setting-row-port")).to_be_focused()


def resize(page, size):
    """Resize, then let two frames pass: the window moves focus once the breakpoint change has been drawn."""
    page.set_viewport_size(size)
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")


def check_responsive_focus(page, url, _fixture):
    tablet = {"width": 834, "height": 900}
    resize(page, tablet)
    page.goto(url + "/")
    expect(page.get_by_test_id("names-count")).to_be_visible()
    opener = page.get_by_test_id("sidebar-toggle")
    back = page.get_by_test_id("sidebar-close")
    title = page.get_by_test_id("sidebar").get_by_role("heading", name="DNS")

    # Keep the width fixed while the phone controls change with the window height.
    short = {"width": 834, "height": 402}
    search = page.get_by_role("searchbox")
    search.focus()
    resize(page, short)
    expect(page.get_by_test_id("names-toolbar").get_by_role("searchbox")).to_be_focused()
    add = page.get_by_test_id("add-name")
    add.focus()
    resize(page, tablet)
    expect(page.get_by_test_id("names-toolbar")).to_have_count(0)
    expect(add).to_be_focused()
    opener.press("Enter")
    back.focus()
    resize(page, short)
    expect(back).to_have_count(0)
    expect(title).to_be_focused()
    page.keyboard.press("Escape")
    resize(page, tablet)
    expect(opener).to_be_focused()

    opener.press("Enter")
    back.focus()
    expect(back).to_be_focused()
    page.keyboard.press("Enter")
    expect(opener).to_be_focused()
    resize(page, TABLET)
    expect(title).to_be_focused()
    resize(page, tablet)
    expect(opener).to_be_focused()

    opener.press("Enter")
    back.focus()
    expect(back).to_be_focused()
    resize(page, TABLET)
    expect(title).to_be_focused()

    detail_title = page.get_by_test_id("record-title")
    detail_back = page.get_by_test_id("back-to-names")
    resize(page, tablet)
    row(page, WILDCARD).press("Enter")
    opener.press("Enter")
    resize(page, COMPACT)
    expect(back).to_have_count(0)
    page.keyboard.press("Escape")
    expect(detail_title).to_be_focused()
    detail_back.focus()
    resize(page, TABLET)
    expect(detail_title).to_be_focused()

    # Re-enter Names through its row, even when it is already selected.
    resize(page, tablet)
    opener.press("Enter")
    resize(page, COMPACT)
    expect(back).to_have_count(0)
    page.get_by_test_id("nav-names").press("Enter")
    expect(opener).to_be_visible()
    expect(row(page, WILDCARD)).to_be_visible()
    resize(page, TABLET)

    # A setting's editor: its phone Back goes with the phone width, and focus lands on the setting's title both ways.
    navigate(page, "settings")
    page.get_by_test_id("setting-row-upstream").press("Enter")
    setting_title = page.get_by_test_id("setting-title")
    setting_back = page.get_by_test_id("back-to-settings")
    resize(page, COMPACT)
    expect(setting_title).to_be_focused()
    setting_back.focus()
    resize(page, TABLET)
    expect(setting_title).to_be_focused()
    resize(page, COMPACT)
    expect(setting_title).to_be_focused()
    setting_back.press("Enter")
    expect(page.get_by_test_id("setting-row-upstream")).to_be_focused()


def check_records(page, url, fixture):
    page.goto(url + "/")
    search = page.get_by_role("searchbox")
    search.fill("missing.example.test")
    # Escape on an untouched Add sheet closes it at once, without an uncaught error from the cleared form.
    action(page, "add").click()
    expect(page.locator("#record-name-input")).to_be_focused()
    expect(page.locator("#edit-title")).to_have_text("New Name")
    page.keyboard.press("Escape")
    expect(page.get_by_test_id("record-form")).not_to_be_visible()
    expect(page.get_by_test_id("add-name")).to_be_focused()
    action(page, "add").click()
    form = page.locator("#record-form")
    name = form.locator("#record-name-input")
    address = form.locator("#record-address-input")
    submit = page.locator("#edit-popup").get_by_role("button", name="Add", exact=True)
    expect(submit).to_be_disabled()
    name.fill(WILD_NAME.upper() + ".")
    address.fill("192.0.002.22")
    address.press("Enter")
    expect(form.get_by_role("alert")).to_contain_text("Not an IP address")
    expect(address).to_have_value("192.0.002.22")
    address.fill(WILDCARD["address"])
    submit.click()
    expect(form.get_by_role("alert")).to_contain_text("already held")
    expect(name).to_have_value(WILD_NAME.upper() + ".")
    expect(address).to_have_value(WILDCARD["address"])
    page.keyboard.press("Escape")
    action(page, "keep").click()
    expect(name).to_have_value(WILD_NAME.upper() + ".")
    expect(address).to_have_value(WILDCARD["address"])
    address.fill("2001:0db8:0:0:0:0:0:22")
    submit.click()

    detail = page.locator("#detail")
    expect(form).not_to_be_visible()
    expect(search).to_have_value("")
    expect(detail.get_by_role("heading", name=WILD_NAME)).to_be_visible()
    expect(detail.get_by_text(NEW_V6, exact=True)).to_be_visible()
    expect(page.locator("#names-count")).to_have_text("2 names, 3 addresses")
    expect(action(page, "delete")).to_have_text(re.compile("Delete This Address"))
    action(page, "delete").click()
    expect(row(page, WILDCARD, NEW_V6)).to_have_count(0)
    expect(row(page, WILDCARD)).to_be_visible()
    expect(action(page, "undo")).to_be_visible()
    page.keyboard.press("ControlOrMeta+z")
    expect(row(page, WILDCARD, NEW_V6)).to_have_count(1)
    expect(detail.get_by_text(NEW_V6, exact=True)).to_be_visible()
    assert ("DELETE", "/api/records") in fixture.requests


def check_other_addresses(page, url, fixture):
    page.goto(url)
    count = page.get_by_test_id("names-count")
    expect(count).to_have_text("5 names, 6 addresses")
    key4 = f'{ARCHIVE_V4["name"]}|{ARCHIVE_V4["address"]}'
    key6 = f'{ARCHIVE_V6["name"]}|{ARCHIVE_V6["address"]}'
    names = page.get_by_test_id("inventory")
    ipv4_row = names.get_by_test_id(f"name-record-{key4}").get_by_test_id("record-row")
    ipv6_row = names.get_by_test_id(f"name-record-{key6}").get_by_test_id("record-row")
    title = page.get_by_test_id("record-title")
    answers = page.get_by_test_id("record-answers")
    other_address = page.get_by_test_id(f"other-address-{key6}")
    compact = page.viewport_size == COMPACT
    activate = (lambda control: control.tap()) if compact else (lambda control: control.press("Enter"))

    activate(ipv4_row)
    expect(title).to_be_focused()
    expect(answers).to_contain_text(f'*.{ARCHIVE_V4["name"]}')
    expect(other_address).to_have_text(ARCHIVE_V6["address"])
    expect(page.get_by_test_id("delete-record")).to_have_accessible_name("Delete This Address")

    other_address.focus()
    with fixture.lock:
        assert fixture.add({"name": "updated.example.test", "address": "192.0.2.100"})[0] == 201
    expect(count).to_have_text("6 names, 7 addresses")
    expect(other_address).to_be_focused()
    activate(other_address)
    expect(title).to_be_focused()
    expect(answers).to_contain_text(ARCHIVE_V6["address"])
    expect(answers).not_to_contain_text(f'*.{ARCHIVE_V4["name"]}')
    expect(page.get_by_test_id(f"other-address-{key4}")).to_have_text(ARCHIVE_V4["address"])
    no_overflow(page)
    if compact:
        expect(names).to_be_hidden()
        page.get_by_test_id("back-to-names").tap()
        expect(ipv6_row).to_be_focused()
    else:
        expect(ipv6_row).to_have_attribute("aria-current", "true")


def check_settings(page, url, fixture):
    page.goto(url + "/")
    assert page.evaluate("() => matchMedia('(prefers-color-scheme: light)').matches")
    navigate(page, "overview")
    expect(page.locator("#primary")).to_contain_text(SERVER["problem"])
    expect(page.get_by_test_id("service-status")).to_contain_text("DNS service unavailable")
    expect(page.locator("#primary").get_by_role("switch")).to_have_count(0)
    navigate(page, "log")
    expect(page.locator("#primary")).to_contain_text(SERVER["problem"])
    navigate(page, "settings")
    # Settings is a list; each setting has its own screen with its own Save and Revert (decision 008).
    expect(page.get_by_test_id("setting-empty")).to_be_visible()
    expect(page.get_by_test_id("setting-row-port")).to_contain_text("53")
    expect(page.get_by_test_id("setting-row-docker")).to_have_count(0)
    save = page.get_by_test_id("setting-save")
    revert = page.get_by_test_id("setting-revert")
    port = page.locator("#setting-port-input")
    upstream = page.locator("#setting-upstream-input")
    alert = page.locator("#setting-detail").get_by_role("alert")

    page.get_by_test_id("setting-row-port").press("Enter")
    expect(page.get_by_test_id("setting-title")).to_be_focused()
    expect(page.get_by_test_id("setting-row-port")).to_have_attribute("aria-current", "true")
    expect(port).to_have_value("53")
    expect(save).to_be_disabled()
    expect(revert).to_have_count(0)
    port.fill("65536")
    port.press("Tab")
    expect(alert).to_contain_text("1 to 65535")
    expect(save).to_be_disabled()
    expect(revert).to_be_visible()

    page.get_by_test_id("setting-row-upstream").click()
    expect(page.get_by_test_id("setting-title")).to_have_text("Upstream Servers")
    expect(page.get_by_test_id("upstream-servers")).to_contain_text("No upstream servers")
    upstream.fill("upstream.example.test")
    upstream.press("Tab")
    expect(alert).to_contain_text("upstream.example.test")
    expect(save).to_be_disabled()
    expect(upstream).to_have_value("upstream.example.test")

    typed_upstream = "2001:0db8::53, 198.51.100.53 2001:db8::53"
    upstream.fill(typed_upstream)
    # Each server's address, in canonical form and without repeats (an icon's name is its ligature text, so read the
    # addresses alone).
    expect(page.get_by_test_id("upstream-servers").locator(".dn-mono")).to_have_text(["2001:db8::53", "198.51.100.53"])
    fixture.refuse_next_save("upstream")
    save.click()
    expect(alert).to_contain_text("Settings are temporarily unavailable.")
    expect(upstream).to_have_value(typed_upstream)
    save.click()
    expect(upstream).to_have_value("2001:db8::53, 198.51.100.53")
    expect(revert).to_have_count(0)
    expect(page.get_by_test_id("setting-row-upstream")).to_contain_text("2")

    # The port's draft outlived the upstream save (story 016).
    page.get_by_test_id("setting-row-port").click()
    expect(port).to_have_value("65536")
    revert.press("Enter")
    expect(port).to_have_value("53")
    expect(port).to_be_focused()
    port.fill("5353")
    save.click()
    expect(save).to_be_disabled()
    expect(page.get_by_test_id("setting-row-port")).to_contain_text("5353")
    with page.expect_response(lambda response: response.url.endswith("/api/settings/log_every") and response.ok):
        page.locator("#log-every").check()
    expect(page.locator("#log-every")).to_be_checked()
    reload_between_polls(page)
    navigate(page, "settings")
    expect(page.locator("#log-every")).to_be_checked()
    page.get_by_test_id("setting-row-port").click()
    expect(port).to_have_value("5353")
    page.get_by_test_id("setting-row-upstream").click()
    expect(upstream).to_have_value("2001:db8::53, 198.51.100.53")
    assert {path for method, path in fixture.requests if method != "GET"} == {
        "/api/settings/port", "/api/settings/upstream", "/api/settings/log_every",
    }


def check_provider(page, url, fixture):
    """Provider-blocked states (NEOC-616) built against the fixture adapter that runs the server: the card's data."""
    page.goto(url + "/")
    sidebar_status = page.get_by_test_id("sidebar-status")
    expect(sidebar_status).to_have_text("Answering on port 53")
    expect(page.get_by_test_id("names-count")).to_have_text("5 names, 6 addresses")
    navigate(page, "overview")
    status = page.get_by_test_id("server-status")
    switch = page.get_by_test_id("server-switch")
    expect(status).to_have_text("Answering on port 53")
    expect(switch).to_be_checked()
    expect(switch).to_have_accessible_name("DNS Server")
    expect(page.get_by_test_id("glance-docker")).to_contain_text("This machine")
    switch.click()
    expect(status).to_have_text("Off")
    expect(sidebar_status).to_have_text("Off")
    expect(page.get_by_test_id("server-warning")).to_have_count(0)
    switch.focus()
    page.keyboard.press("Space")
    expect(status).to_have_text("Answering on port 53")

    # A server that keeps restarting elsewhere shows within the poll, with its reason and Retry (stories 006, 015).
    with fixture.lock:
        fixture.state.update(state="restarting", problem="Port 53 is already in use.")
    warning = page.get_by_test_id("server-warning")
    expect(warning).to_contain_text("The server keeps restarting", timeout=4000)
    expect(warning).to_contain_text("Port 53 is already in use.")
    expect(status).to_have_text("Restarting")
    page.get_by_test_id("server-retry").click()
    expect(warning).to_have_count(0)
    expect(status).to_have_text("Answering on port 53")

    navigate(page, "log")
    lines = page.get_by_test_id("log-lines")
    expect(lines).to_contain_text("dnsmasq: started, version 2.90")
    expect(lines).not_to_contain_text("query[A]")
    navigate(page, "settings")
    page.get_by_test_id("setting-row-docker").click()
    expect(page.get_by_test_id("setting-title")).to_have_text("Docker")
    expect(page.get_by_test_id("docker-engine")).to_contain_text("dnsmasq 2.90")
    with page.expect_response(lambda response: response.url.endswith("/api/settings/log_every") and response.ok):
        page.locator("#log-every").check()
    navigate(page, "log")
    expect(lines).to_contain_text("query[A] archive.example.test from 192.0.2.52")

    # Docker that cannot be reached: Names and Settings are kept, and another Docker can be named (story 010).
    with fixture.lock:
        fixture.state.update(docker_reachable=False)
    navigate(page, "overview")
    expect(page.get_by_test_id("docker-status")).to_be_visible(timeout=4000)
    expect(sidebar_status).to_have_text("Docker unreachable")
    address = page.get_by_test_id("docker-address").locator("input")
    address.fill("not a docker address")
    address.press("Tab")
    form = page.get_by_test_id("docker-form")
    expect(form.get_by_role("alert")).to_have_text("The address is not one Docker can be reached at.")
    expect(page.get_by_test_id("docker-connect")).to_be_disabled()
    address.fill("tcp://docker.example.test:2375")
    page.get_by_test_id("docker-connect").click()
    expect(status).to_have_text("Answering on port 53")
    expect(page.get_by_test_id("glance-docker")).to_contain_text("tcp://docker.example.test:2375")
    no_overflow(page)
    changes = [(method, path) for method, path in fixture.requests if method != "GET"]
    assert changes == [("PUT", "/api/server"), ("PUT", "/api/server"), ("POST", "/api/server/retry"),
                       ("PUT", "/api/settings/log_every"), ("PUT", "/api/docker")], changes
    assert ("GET", "/api/log") in fixture.requests


def check_loading(page, url, _fixture):
    """While the board is on its way the window keeps its loaded layout, with skeleton rows (Fleet loading skeletons)."""
    held = []
    board = re.compile(r".*/api/board$")
    page.route(board, lambda route: held.append(route))
    page.goto(url + "/")
    expect(page.get_by_test_id("names-loading")).to_have_text("Loading names")
    expect(page.locator('[aria-busy="true"]').first).to_be_visible()
    expect(page.get_by_test_id("sidebar")).to_be_visible()
    expect(page.get_by_test_id("add-name")).to_be_disabled()
    expect(page.get_by_test_id("board-status")).to_have_count(0)
    # Let the held reads through to the fixture, then stop holding. Each held route is answered here: removing the route
    # alone lets the browser send the read, but leaves Playwright's route task waiting until shutdown cancels it.
    for route in held:
        route.continue_()
    page.unroute(board)
    expect(page.get_by_test_id("names-count")).to_have_text("2 names, 2 addresses")
    expect(page.get_by_test_id("names-loading")).to_have_count(0)
    expect(page.get_by_test_id("add-name")).to_be_enabled()


def check_docker_withdrawn(page, url, fixture):
    """On a phone, a Docker editor the provider stops offering closes back to the Settings list."""
    page.goto(url + "/")
    navigate(page, "settings", touch=True)
    page.get_by_test_id("setting-row-docker").tap()
    expect(page.get_by_test_id("docker-engine")).to_be_visible()
    with fixture.lock:
        fixture.capabilities = ["control", "log"]
    expect(page.get_by_test_id("setting-row-port")).to_be_visible(timeout=4000)
    expect(page.get_by_test_id("setting-row-docker")).to_have_count(0)


# Every enabled link, button and checkbox the page shows sets a tabindex: macOS Safari's default keyboard setting skips
# those that don't (Linux WebKit uses full keyboard access, so a Tab walk here passes either way).
UNTABBABLE = """() => [...document.querySelectorAll('a[href], button, input[type=checkbox]')]
    .filter(el => !el.disabled && el.getAttribute('aria-disabled') !== 'true' && !el.hasAttribute('tabindex')
      && el.checkVisibility())
    .map(el => el.dataset.testid ?? el.closest('[data-testid]')?.dataset.testid ?? el.outerHTML.slice(0, 80))"""
# The focused control's test ID or id, else that of the control it belongs to (the search field's form).
ACTIVE = """() => { const el = document.activeElement;
    return el?.dataset.testid || el?.id || el?.closest('[data-testid]')?.dataset.testid || el?.tagName; }"""


def tab_through(page, limit, until=lambda reached: False):
    """Press Tab from the top of the page up to `limit` times, or until `until(reached)` holds: what each press reached."""
    page.evaluate("() => document.activeElement?.blur()")
    reached = []
    for _ in range(limit):
        page.keyboard.press("Tab")
        reached.append(page.evaluate(ACTIVE))
        if until(reached):
            break
    return reached


def check_keyboard(page, url, fixture):
    """Tab reaches every enabled control in order, the switches' checkboxes included; a disabled action (Save, Connect,
    Add, a switch while the server changes) leaves the Tab order, says it is disabled and does nothing on Enter, and
    returns once it is enabled."""
    page.goto(url + "/")
    expect(page.get_by_test_id("names-count")).to_have_text("5 names, 6 addresses")
    assert page.evaluate(UNTABBABLE) == []
    reached = tab_through(page, 12, until=lambda reached: reached[-1] == "record-row")
    assert reached == ["nav-overview", "nav-names", "nav-log", "nav-settings", "add-name", "search-names", "record-row"], reached

    # Settings: the list's rows and the Log Every Question switch, which Space turns on.
    navigate(page, "settings")
    assert page.evaluate(UNTABBABLE) == []
    switch = page.locator("#log-every")
    reached = tab_through(page, 20, until=lambda reached: reached[-1] == "log-every")
    assert reached[-1] == "log-every", reached
    assert switch.evaluate("el => getComputedStyle(el.closest('.toggle')).outlineStyle") != "none"
    with page.expect_response(lambda response: response.url.endswith("/api/settings/log_every") and response.ok):
        page.keyboard.press("Space")
    expect(switch).to_be_checked()

    # Save is disabled until the port changes, and out of the Tab order; Enter on it saves nothing. The port is typed
    # back to its saved value first, so a draft exists that only the disabled Save keeps from being sent.
    page.get_by_test_id("setting-row-port").press("Enter")
    save = page.get_by_test_id("setting-save")
    port = page.locator("#setting-port-input")
    port.fill("53")
    for state in (("aria-disabled", "true"), ("tabindex", "-1")):
        expect(save).to_have_attribute(*state)
    expect(save).to_be_disabled()
    reached = tab_through(page, 30)
    assert "setting-save" not in reached, reached
    save.focus()
    page.keyboard.press("Enter")
    port.fill("5353")
    expect(save).to_have_attribute("tabindex", "0")
    expect(save).to_be_enabled()
    assert page.evaluate(UNTABBABLE) == []
    # While the save is on its way the switch waits, out of the Tab order.
    fixture.write_delay = 1.5
    save.press("Enter")
    expect(switch).to_be_disabled()
    reached = tab_through(page, 30)
    assert "log-every" not in reached, reached
    expect(switch).to_be_enabled(timeout=5000)
    fixture.write_delay = 0
    expect(page.get_by_test_id("setting-row-port")).to_contain_text("5353")
    # The 5353 save is the only port write: Enter on the disabled Save sent nothing before it.
    assert fixture.requests.count(("PUT", "/api/settings/port")) == 1, fixture.requests

    # The Add sheet's Add is disabled, and out of the Tab order, until both fields hold something.
    navigate(page, "names")
    page.get_by_test_id("add-name").press("Enter")
    add = page.get_by_test_id("save-record")
    expect(page.locator("#record-name-input")).to_be_focused()
    expect(add).to_be_disabled()
    expect(add).to_have_attribute("tabindex", "-1")
    page.locator("#record-name-input").fill("nas.example.test")
    page.locator("#record-address-input").fill("192.0.2.80")
    expect(add).to_have_attribute("tabindex", "0")
    # From Name, Tab goes on to Address and the switch; Shift+Tab goes back to Add and Cancel in the bar.
    page.locator("#record-name-input").focus()
    order = []
    for key in ("Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"):
        page.keyboard.press(key)
        order.append(page.evaluate(ACTIVE))
    assert order == ["record-address-input", "record-subdomains", "record-address-input", "record-name-input",
                     "save-record", "cancel-record"], order
    page.keyboard.press("Escape")
    expect(page.get_by_test_id("keep-editing")).to_be_focused()
    page.keyboard.press("Tab")
    expect(page.get_by_test_id("discard-changes")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.locator(".popup")).to_have_count(0)
    expect(page.get_by_test_id("add-name")).to_be_focused()
    changes = [(method, path) for method, path in fixture.requests if method != "GET"]
    assert changes == [("PUT", "/api/settings/log_every"), ("PUT", "/api/settings/port")], changes


def check_provider_keyboard(page, url, fixture):
    """The server's switch and Docker's Connect: Tab reaches the switch, which waits out of the Tab order while the server
    changes; Connect is disabled and out of the Tab order while the address is one Docker can't be reached at."""
    page.goto(url + "/")
    navigate(page, "overview")
    switch = page.get_by_test_id("server-switch")
    expect(switch).to_be_checked()
    assert page.evaluate(UNTABBABLE) == []
    reached = tab_through(page, 20, until=lambda reached: reached[-1] == "server-switch")
    assert reached[-1] == "server-switch", reached
    fixture.write_delay = 1.5
    page.keyboard.press("Space")
    expect(page.get_by_test_id("server-status")).to_have_text("Turning off")
    expect(switch).to_be_disabled()
    reached = tab_through(page, 20)
    assert "server-switch" not in reached, reached
    expect(page.get_by_test_id("server-status")).to_have_text("Off", timeout=5000)
    fixture.write_delay = 0
    expect(switch).not_to_be_checked()
    expect(switch).to_be_enabled()

    navigate(page, "settings")
    page.get_by_test_id("setting-row-docker").press("Enter")
    connect = page.get_by_test_id("docker-connect")
    address = page.get_by_test_id("docker-address").locator("input")
    address.fill("not a docker address")
    expect(connect).to_be_disabled()
    expect(connect).to_have_attribute("tabindex", "-1")
    reached = tab_through(page, 30)
    assert "docker-connect" not in reached, reached
    address.fill("tcp://docker.example.test:2375")
    expect(connect).to_have_attribute("tabindex", "0")
    assert page.evaluate(UNTABBABLE) == []


ESCAPE = "document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))"
MOMENTS = {
    "same task": "",
    "before a frame": "for (let turn = 0; turn < 20; turn++) await Promise.resolve();",
    "first frame": "await new Promise(requestAnimationFrame);",
    "sliding in": "await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);",
}


def check_motion_rapid_dismissal(page, url, fixture):
    """With Framework7's transitions on, the Add sheet and the Discard question dismissed, replaced or reopened while they
    open or close leave no popup, dialog or backdrop behind, no late callback error, the window usable, and focus on the
    control that opened them. The sidebar overlay dismissed as it opens gives focus back to its button."""
    page.goto(url + "/")
    expect(page.get_by_test_id("names-count")).to_be_visible()
    add = page.get_by_test_id("add-name")
    workspace = page.get_by_test_id("workspace")
    popups = page.locator(".popup")
    dialogs = page.locator(".dialog")
    backdrops = page.locator(".backdrop-in")
    # Escape at every moment of the sheet's opening. A click from evaluate does not focus, so focus first.
    for _ in range(2):
        for moment, wait in MOMENTS.items():
            add.evaluate(f"async control => {{ control.focus(); control.click(); {wait} {ESCAPE}; }}")
            expect(popups, moment).to_have_count(0)
            expect(backdrops, moment).to_have_count(0)
            expect(workspace, moment).not_to_have_attribute("inert", "")
            expect(add, moment).to_be_focused()
    # Escape answers the question with Keep Editing, the next asks again, the third answers that: one question at a
    # time, none left behind, and the draft stays.
    add.click()
    expect(page.locator(".popup.modal-in")).to_have_count(1)
    name = page.locator("#record-name-input")
    expect(name).to_be_focused()
    name.fill("draft.example.test")
    page.get_by_test_id("cancel-record").click()
    expect(page.get_by_test_id("discard-question")).to_be_visible()
    expect(page.get_by_test_id("keep-editing")).to_be_focused()
    for _ in range(3):
        page.keyboard.press("Escape")
    expect(page.get_by_test_id("discard-question")).to_have_count(0)
    expect(dialogs).to_have_count(0)
    expect(name).to_have_value("draft.example.test")
    expect(page.get_by_test_id("cancel-record")).to_be_focused()
    # Discard: while the sheet slides away the window stays inert; then focus is back on Add Name.
    page.get_by_test_id("cancel-record").click()
    page.get_by_test_id("discard-changes").click()
    expect(page.locator(".popup.modal-out")).to_have_count(1)
    expect(workspace).to_have_attribute("inert", "")
    expect(popups).to_have_count(0)
    expect(workspace).not_to_have_attribute("inert", "")
    expect(add).to_be_focused()
    # It opens afresh, and a close whose transition never reports an end still finishes.
    for transition in ("", "none"):
        add.click()
        expect(page.locator(".popup.modal-in")).to_have_count(1)
        expect(name).to_have_value("")
        expect(name).to_be_focused()
        popups.evaluate("(popup, transition) => { popup.style.transition = transition; }", transition)
        page.keyboard.press("Escape")
        expect(popups).to_have_count(0)
        expect(add).to_be_focused()
    # The sidebar overlay, closed as it opens, at the tablet width.
    resize(page, {"width": 834, "height": 1210})
    toggle = page.get_by_test_id("sidebar-toggle")
    for moment, wait in MOMENTS.items():
        toggle.evaluate(f"async control => {{ control.focus(); control.click(); {wait} {ESCAPE}; }}")
        expect(page.get_by_test_id("sidebar-scrim"), moment).to_be_hidden()
        expect(toggle, moment).to_be_focused()
    page.wait_for_timeout(1200)
    expect(page.locator(".popup, .dialog")).to_have_count(0)
    assert not [request for request in fixture.requests if request[0] != "GET"], fixture.requests


def check_motion_add_focus(page, url, fixture):
    """With the sheet's close transition on, the board is read again before the sheet has gone: the added name's title
    still takes focus, once the window behind is no longer inert."""
    page.goto(url + "/")
    page.get_by_test_id("add-name").click()
    page.locator("#record-name-input").fill("nas.example.test")
    page.locator("#record-address-input").fill("192.0.2.80")
    page.locator("#record-address-input").press("Enter")
    expect(page.locator(".popup")).to_have_count(0)
    expect(page.get_by_test_id("record-title")).to_have_text("nas.example.test")
    expect(page.get_by_test_id("record-title")).to_be_focused()
    expect(page.get_by_test_id("toast")).to_contain_text("Name added.")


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
    "path-to-regexp": ("framework7", "path-to-regexp"), "clsx": ("svelte", "clsx"),
}


def check_notices(public):
    """notices.txt names each package copy the bundle carries, dom7's nested ssr-window included, at its locked version,
    and nothing of the Fleet UI Kit."""
    root = Path(__file__).resolve().parents[2]
    notices = (public / "notices.txt").read_text(encoding="utf-8")
    for path, chain in BUNDLED.items():
        name = path.rsplit("node_modules/", 1)[-1]
        entry = installed_package(root, *chain)
        heading = f'{name} {entry["version"]} ({entry["license"]})'
        assert re.search(rf"(?m)^{re.escape(heading)}$", notices), heading
    for retired in ("uikit", "phosphor", "lit-html", "kiwi"):
        assert retired not in notices.lower(), retired
    print("PASS check_notices", flush=True)


REVIEW_SIZES = ({"width": 402, "height": 874}, {"width": 874, "height": 402}, {"width": 834, "height": 1210},
                {"width": 1032, "height": 1376}, {"width": 1280, "height": 900})
# The prototype's breakpoints: one pane under 700, the sidebar as an overlay under 900.
BREAKPOINTS = ({"width": 699, "height": 900}, {"width": 700, "height": 900}, {"width": 899, "height": 900},
               {"width": 900, "height": 900})


def shown(page, test_id):
    """Is the control in the page and drawn? A bar button the layout does not need is not in the page at all."""
    control = page.get_by_test_id(test_id)
    return control.count() > 0 and control.evaluate("el => el.checkVisibility({ visibilityProperty: true })")


def check_review_sizes(page, url, _fixture):
    """At each review size and breakpoint, in both appearances, the panes are the ones the card and prototype show for
    that width, nothing overflows, the chosen name and the search survive every rotation, a pane's content scrolls under
    its bar, and a field being typed in stays above a software keyboard."""
    key = f'{ARCHIVE_V6["name"]}|{ARCHIVE_V6["address"]}'
    page.goto(url + "/")
    expect(page.get_by_test_id("names-count")).to_have_text("5 names, 6 addresses")
    page.locator(f'[data-record="{key}"]').click()
    expect(page.get_by_test_id("record-title")).to_be_focused()
    for theme in ("light", "dark"):
        page.emulate_media(color_scheme=theme)
        for size in REVIEW_SIZES + BREAKPOINTS:
            resize(page, size)
            where = f'{size["width"]} × {size["height"]} {theme}'
            width = size["width"]
            # The name stays chosen, so the phone shows its detail and the tablet and desktop show it beside the list.
            expect(page.get_by_test_id("record-title"), where).to_have_text(ARCHIVE_V6["name"])
            assert shown(page, "record-detail"), where
            assert shown(page, "inventory") == (width >= 700), where
            assert shown(page, "sidebar") == (width >= 900), where
            assert shown(page, "sidebar-toggle") == (700 <= width < 900), where
            if width < 700:
                assert shown(page, "back-to-names"), where
            else:
                expect(page.get_by_test_id("back-to-names"), where).to_have_count(0)
            if width >= 900:
                # The card's dividers at 192 and 522 of 1032, scaled with the window.
                left = page.get_by_test_id("inventory").evaluate("el => el.getBoundingClientRect().left")
                right = page.get_by_test_id("inventory").evaluate("el => el.getBoundingClientRect().right")
                assert abs(left - width * 192 / 1032) <= 1 and abs(right - width * 522 / 1032) <= 1, (where, left, right)
            no_overflow(page)
            assert page.evaluate("() => document.documentElement.classList.contains('dark')") == (theme == "dark"), where
    # The search survives a rotation, and the phone's list scrolls under its bar.
    resize(page, {"width": 402, "height": 874})
    page.get_by_test_id("back-to-names").click()
    search = page.get_by_role("searchbox")
    search.fill("example")
    resize(page, {"width": 874, "height": 402})
    expect(search).to_have_value("example")
    content = page.get_by_test_id("inventory").locator(".page-content")
    assert content.evaluate("el => el.scrollHeight > el.clientHeight"), "The landscape list should scroll"
    content.evaluate("el => { el.scrollTop = el.scrollHeight; }")
    last = page.get_by_test_id("name-rows").locator("[data-record]").last
    expect(last).to_be_in_viewport()
    title = page.get_by_test_id("inventory").locator(".navbar-inner > .title")
    expect(title).to_have_text("Names")
    expect(title).to_have_css("opacity", "1")
    expect(page.get_by_test_id("names-toolbar").get_by_test_id("add-name")).to_be_in_viewport()
    resize(page, {"width": 402, "height": 874})
    expect(search).to_have_value("example")
    # A software keyboard shortens the window: the field being typed in stays in view.
    page.get_by_test_id("add-name").click()
    address = page.locator("#record-address-input")
    address.click()
    resize(page, {"width": 402, "height": 300})
    expect(address).to_be_focused()
    expect(address).to_be_in_viewport()
    page.keyboard.press("Escape")
    expect(page.locator(".popup")).to_have_count(0)


def check_landscape_safe_area(page, url, _fixture):
    """On a phone in landscape the navigation fills the window, so its rows keep the device's right inset. Chromium only:
    it alone can emulate the insets."""
    page.context.new_cdp_session(page).send("Emulation.setSafeAreaInsetsOverride",
                                            {"insets": {"left": 0, "right": 47, "top": 0, "bottom": 21}})
    page.goto(url + "/")
    expect(page.get_by_test_id("names-count")).to_be_visible()
    action(page, "drawer").click()
    sidebar = page.locator(".dn-sidebar")
    expect(sidebar.get_by_test_id("nav-names")).to_be_visible()
    assert sidebar.evaluate("el => el.getBoundingClientRect().width") == page.viewport_size["width"]
    assert sidebar.evaluate("el => getComputedStyle(el).getPropertyValue('--f7-safe-area-right')") == "47px"


PROVIDER_CHECKS = (check_provider, check_docker_withdrawn, check_provider_keyboard, check_review_sizes)


def run_case(browser, public, check, viewport, theme, records=None, *, mount=MOUNT, motion=False):
    """Run one check in a fresh context. Checks ask for reduced motion, so Framework7's sheet and question open and close
    at once, unless `motion` lets them animate."""
    fixture = Provider() if check in PROVIDER_CHECKS else Preview() if records is None else Preview(records)
    with serve(public, fixture, mount) as url:
        context = browser.new_context(viewport=viewport, color_scheme=theme, has_touch=viewport == COMPACT,
                                      service_workers="block", reduced_motion="no-preference" if motion else "reduce")
        page = context.new_page()
        blocked = []
        errors = []

        def limit_network(route):
            requested = route.request.url.split("?", 1)[0]
            if requested == url or requested.startswith(url + "/"):
                route.continue_()
            else:
                blocked.append(route.request.url)
                route.abort()

        context.route("**/*", limit_network)
        page.on("pageerror", lambda error: errors.append(str(error)))
        try:
            check(page, url, fixture)
            assert blocked == [], f"Requests outside the DNS mount: {blocked}"
            assert errors == [], f"Uncaught errors: {errors}"
            assert not any(path.startswith("/api/agent/") for _, path in fixture.requests)
            print(f"PASS {check.__name__} at {viewport['width']} × {viewport['height']}{' with motion' if motion else ''}", flush=True)
        except Exception:
            print(f"FAIL {check.__name__}: blocked requests={blocked}; browser errors={errors}", flush=True)
            raise
        finally:
            # Let route handlers still running finish before the context goes, so none is cancelled during shutdown.
            context.unroute_all(behavior="wait")
            context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), required=True)
    parser.add_argument("--public-dir", type=Path, required=True)
    parser.add_argument("--executable", type=Path, help="Use a locally installed browser executable.")
    args = parser.parse_args()
    if not (args.public_dir / "index.html").is_file():
        parser.error("--public-dir must point to the extracted app archive's public directory")
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.browser).launch(executable_path=args.executable)
        try:
            for check in (check_access, check_compact, check_responsive_focus, check_records, check_settings):
                compact = check == check_compact
                run_case(browser, args.public_dir, check, COMPACT if compact else WIDE, "dark" if compact else "light")
            run_case(browser, args.public_dir, check_access, WIDE, "light", mount=MOUNT + "@preview")
            run_case(browser, args.public_dir, check_loading, WIDE, "light")
            run_case(browser, args.public_dir, check_empty_names, COMPACT, "dark", ())
            for viewport in (WIDE, TABLET, COMPACT):
                run_case(browser, args.public_dir, check_other_addresses, viewport, "light", APPROVED_RECORDS)
            run_case(browser, args.public_dir, check_provider, TABLET, "light")
            run_case(browser, args.public_dir, check_docker_withdrawn, COMPACT, "light")
            run_case(browser, args.public_dir, check_keyboard, WIDE, "light", APPROVED_RECORDS)
            run_case(browser, args.public_dir, check_review_sizes, REVIEW_SIZES[3], "light")
            run_case(browser, args.public_dir, check_provider_keyboard, TABLET, "dark")
            if args.browser == "chromium":
                run_case(browser, args.public_dir, check_landscape_safe_area, REVIEW_SIZES[1], "light")
            for viewport in (WIDE, COMPACT):
                run_case(browser, args.public_dir, check_motion_rapid_dismissal, viewport, "light", motion=True)
                run_case(browser, args.public_dir, check_motion_add_focus, viewport, "dark", motion=True)
            check_notices(args.public_dir)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
