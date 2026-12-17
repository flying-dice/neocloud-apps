"""Exercise the Keychain health states and navigation against extracted sealed bytes."""

import argparse
from itertools import product
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

from fixture import HEALTH, MOUNT, UNAVAILABLE, FixtureKeychain, serve
from helpers import row, target_size
from interaction_checks import (alert_dismissal, disabled_areas, discard_across_breakpoint, keyboard, more_menu_dismissal,
                                responsive, sheet_dismissal)

DEVICES = {
    "Minimum phone": (360, 420, 1),
    "iPhone": (402, 874, 3),
    "iPad mini": (744, 1133, 2),
    "iPad": (1032, 1376, 2),
}


def unavailable(page):
    notice = page.get_by_test_id("availability-unavailable")
    expect(notice).to_be_visible()
    expect(notice).to_contain_text("Keychain unavailable")
    expect(page.get_by_test_id("availability-reason")).to_have_text(UNAVAILABLE["reason"])
    expect(page.get_by_test_id("availability-error")).to_be_hidden()
    expect(page.get_by_test_id("availability-opening")).to_be_hidden()


def focus_ring(control):
    expect(control).to_be_focused()
    assert control.evaluate("""element => {
        const style = getComputedStyle(element);
        return element.matches(':focus-visible') &&
            (style.outlineStyle !== 'none' || style.boxShadow !== 'none');
    }""")


def no_credential_controls(page):
    assert page.locator("input, textarea, select, form, [contenteditable=true]").count() == 0
    for control in page.get_by_role("button").all():
        assert control.get_attribute("data-testid") in {
            "library-open", "library-back", "availability-retry", "library-all-items",
        }, control.get_attribute("aria-label") or control.inner_text()


def layout(page, width):
    library = page.get_by_test_id("library-pane")
    items = page.get_by_test_id("items-pane")
    detail = page.get_by_test_id("detail-pane")
    expect(items).to_be_visible()
    if width >= 900:
        expect(library).to_be_visible()
        expect(detail).to_be_visible()
        expect(page.get_by_test_id("library-open")).to_be_hidden()
        assert library.bounding_box()["x"] < items.bounding_box()["x"] < detail.bounding_box()["x"]
        expect(detail.get_by_test_id("availability-unavailable")).to_be_visible()
        return

    expect(library).to_be_hidden()
    if width >= 700:
        expect(detail).to_be_visible()
        assert items.bounding_box()["x"] < detail.bounding_box()["x"]
        expect(detail.get_by_test_id("availability-unavailable")).to_be_visible()
    else:
        # The status continues the All Items pane below its heading (story 014).
        expect(detail).to_be_hidden()
        status = items.get_by_test_id("availability-unavailable")
        expect(status).to_be_visible()
        title = items.get_by_role("heading", name="All Items")
        assert title.bounding_box()["y"] + title.bounding_box()["height"] <= status.bounding_box()["y"]
    open_library = page.get_by_test_id("library-open")
    target_size(open_library)
    open_library.tap()
    expect(library).to_be_visible()
    if width < 700:
        expect(items).to_be_hidden()
        expect(detail).to_be_hidden()
    no_credential_controls(page)
    back = page.get_by_test_id("library-back")
    if width < 700 or page.viewport_size["height"] < 500:
        expect(back).to_have_count(0)
        page.get_by_test_id("library-all-items").tap()
        expect(page.locator("#items-title")).to_be_focused()
    else:
        target_size(back)
        back.tap()
        expect(open_library).to_be_focused()
    expect(library).to_be_hidden()
    open_library.press("Enter")
    expect(library).to_be_visible()
    page.keyboard.press("Escape")
    expect(library).to_be_hidden()
    expect(open_library).to_be_focused()
    focus_ring(open_library)


def responsive_focus(page, width, height):
    opener = page.get_by_test_id("library-open")
    back = page.get_by_test_id("library-back")
    title = page.get_by_test_id("library-pane").get_by_role("heading", name="Keychain")
    tablet = {"width": width, "height": height}
    wide = {"width": 1032, "height": height}

    expect(opener).to_be_focused()
    page.set_viewport_size(wide)
    expect(title).to_be_focused()
    page.set_viewport_size(tablet)
    expect(opener).to_be_focused()

    page.keyboard.press("Enter")
    expect(back).to_be_focused()
    page.set_viewport_size(wide)
    expect(title).to_be_focused()


def recovery(page, finish, replies, first_reply, activate):
    opening = page.get_by_test_id("availability-opening")
    expect(opening).to_be_visible()
    expect(page.get_by_test_id("availability-retry")).to_be_hidden()
    no_credential_controls(page)
    if first_reply is None:
        expect(page.get_by_test_id("availability-error")).to_be_visible(timeout=12000)
        assert len(replies) == 1, replies
        replies.pop().abort()
    else:
        finish(*first_reply)

    error = page.get_by_test_id("availability-error")
    retry = page.get_by_test_id("availability-retry")
    expect(error).to_be_visible()
    expect(page.get_by_test_id("availability-unavailable")).to_be_hidden()
    expect(error).to_contain_text("Couldn’t check Keychain")
    expect(page.get_by_test_id("availability-status")).to_have_attribute("aria-live", "polite")
    target_size(retry)
    no_credential_controls(page)
    if activate == "keyboard":
        for _ in range(6):
            if retry.evaluate("el => document.activeElement === el"):
                break
            page.keyboard.press("Tab")
        focus_ring(retry)
    with page.expect_request(lambda request: urlsplit(request.url).path == HEALTH):
        if activate == "keyboard":
            page.keyboard.press("Enter")
        else:
            retry.tap()
    expect(opening).to_be_visible()
    expect(retry).to_have_attribute("aria-disabled", "true")
    if activate == "keyboard":
        focus_ring(retry)
        page.keyboard.press("Enter")
    assert len(replies) == 1, replies
    finish(200, UNAVAILABLE)
    unavailable(page)
    if activate == "keyboard":
        focus_ring(page.get_by_test_id("availability-unavailable"))


def assert_storage_empty(page, context):
    assert context.cookies() == []
    assert page.evaluate("""async () => localStorage.length === 0 &&
        sessionStorage.length === 0 &&
        (!self.indexedDB?.databases || (await indexedDB.databases()).length === 0) &&
        (!self.caches || (await caches.keys()).length === 0) &&
        (!navigator.serviceWorker || (await navigator.serviceWorker.getRegistrations()).length === 0)""")


def run(browser, mount, public_dir, device, scheme, first_reply=None, activate=None, *, state=""):
    width, height, scale = DEVICES[device]
    context = browser.new_context(
        viewport={"width": width, "height": height}, device_scale_factor=scale,
        has_touch=True, color_scheme=scheme,
    )
    try:
        page = context.new_page()
        page.set_default_timeout(4500)
        expect.set_options(timeout=4500)
        errors = []
        assets = {}
        health_requests = []
        pending = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        mount_path = urlsplit(mount).path
        health_path = f"{mount_path}/api/health"

        def handle(route):
            request = route.request
            path = urlsplit(request.url).path
            requested = request.url.split("?", 1)[0]
            if requested == f"{mount}/api/health" and request.method == "GET":
                health_requests.append((request.method, path))
                if request.post_data or "authorization" in request.headers:
                    errors.append("Availability GET included a body or authorization")
                if activate is None:
                    route.fulfill(status=200, json=UNAVAILABLE)
                else:
                    pending.append(route)
            elif request.method == "GET" and (
                requested == mount or requested.startswith(f"{mount}/")
                and not path.startswith(f"{mount_path}/api/")
            ):
                route.continue_()
            else:
                errors.append(f"Unexpected request {request.method} {request.url}")
                route.abort()

        def record_asset(response):
            path = urlsplit(response.url).path
            if path != health_path:
                assert path not in assets or assets[path].status == response.status
                assets[path] = response

        def finish(status, body):
            assert len(pending) == 1, health_requests
            request_route = pending.pop()
            if status == 0:
                request_route.abort("internetdisconnected")
            elif isinstance(body, str):
                request_route.fulfill(status=status, body=body, content_type="application/json")
            else:
                request_route.fulfill(status=status, json=body)

        context.route("**/*", handle)
        page.on("response", record_asset)
        target = (f"{mount}/" if device == "iPad mini" else mount) + state
        with page.expect_request(lambda request: urlsplit(request.url).path == health_path):
            page.goto(target, wait_until="domcontentloaded")
        # The window settles on the mount's canonical trailing-slash address before it loads its assets.
        assert page.url == f"{mount}/{state}", page.url
        workspace = page.get_by_test_id("workspace")
        expect(workspace).to_be_visible()
        if activate is None:
            unavailable(page)
            layout(page, width)
            if device == "iPad mini" and scheme == "light" and not state:
                responsive_focus(page, width, height)
            assert len(health_requests) == 1, health_requests
        else:
            recovery(page, finish, pending, first_reply, activate)
            assert len(health_requests) == 2, health_requests
        no_credential_controls(page)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.evaluate(f"matchMedia('(prefers-color-scheme: {scheme})').matches")
        background = page.get_by_test_id("workspace").evaluate("el => getComputedStyle(el).backgroundColor")
        red, green, blue = map(int, re.findall(r"\d+", background)[:3])
        assert (max(red, green, blue) < 128) == (scheme == "dark"), background
        assert_storage_empty(page, context)
        page.wait_for_load_state("load")
        assert not errors, errors
        checked = set()
        for path, response in assets.items():
            relative = "index.html" if path in (mount_path, f"{mount_path}/") else unquote(path.removeprefix(f"{mount_path}/"))
            assert response.ok, (path, response.status)
            assert response.body() == (public_dir / relative).read_bytes(), path
            checked.add(Path(relative).name)
        assert "index.html" in checked and any(name.endswith(".js") for name in checked) \
            and any(name.endswith(".css") for name in checked), checked
    finally:
        context.close()


def before_javascript(browser, mount):
    context = browser.new_context(java_script_enabled=False)
    try:
        page = context.new_page()
        requests = []
        page.on("request", lambda request: requests.append(urlsplit(request.url).path))
        page.goto(mount)
        opening = page.get_by_test_id("availability-opening")
        expect(opening).to_be_visible()
        expect(opening).to_contain_text(re.compile(r"checking|opening", re.IGNORECASE))
        assert HEALTH not in requests, requests
        no_credential_controls(page)
    finally:
        context.close()


# ---- The card's journey against the fixture credential provider (NEOC-616 blocks the real one) ----

def reveals(host):
    return [path for _, path, _ in host.requests if path == "/api/items/reveal"]


def browse_and_find(page, host):
    """Stories 001-003: All Items, accounts with counts, sorted rows, an account's items, search and no results."""
    expect(page.get_by_test_id("count")).to_have_text("6 items")
    expect(page.get_by_test_id("count-all")).to_have_text("6")
    expect(page.get_by_test_id("account-maya@example.test")).to_contain_text("3")
    expect(page.get_by_test_id("account-ops@example.test")).to_contain_text("3")
    rows = page.get_by_test_id("list").get_by_role("button")
    expect(rows).to_have_count(6)
    names = [label.split(",")[0] for label in rows.evaluate_all("rows => rows.map(row => row.getAttribute('aria-label'))")]
    assert names == sorted(names), names
    page.get_by_test_id("account-ops@example.test").click()
    expect(page.get_by_role("heading", name="ops@example.test", level=1)).to_be_visible()
    expect(page.get_by_test_id("count")).to_have_text("3 items")
    expect(row(page, "git.example.test", "maya@example.test")).to_be_hidden()
    search = page.get_by_test_id("search").locator("input")
    # The field must stay distinct from the collection surface in the split view.
    assert search.evaluate("""field => getComputedStyle(field).backgroundColor !==
        getComputedStyle(field.closest('.page')).backgroundColor""")
    search.fill("CONSOLE")
    expect(page.get_by_test_id("list").get_by_role("button")).to_have_count(1)
    search.fill("vault")
    expect(page.get_by_test_id("no-results")).to_be_visible()
    expect(page.get_by_test_id("no-results")).to_contain_text("No item for ops@example.test matches “vault”.")
    search.fill("   ")
    expect(page.get_by_test_id("list").get_by_role("button")).to_have_count(3)
    page.get_by_test_id("library-all-items").click()
    expect(page.get_by_test_id("list").get_by_role("button")).to_have_count(6)
    assert not reveals(host), host.requests


def reveal(page, host):
    """Story 004 and decision 004: dots until Show, asking while the keychain answers, forgotten on Hide and on leaving."""
    git = row(page, "git.example.test", "maya@example.test")
    git.click()
    expect(page.get_by_test_id("detail-title")).to_have_text("git.example.test")
    expect(page.get_by_test_id("detail-account")).to_have_text("maya@example.test")
    expect(page.get_by_test_id("password-hidden")).to_be_visible()
    expect(git).to_have_attribute("aria-current", "true")
    assert not reveals(host) and "fake-git-0002" not in page.content(), host.requests
    toggle = page.get_by_test_id("password-toggle")
    host.hold_reveals()
    toggle.click()
    expect(page.get_by_test_id("password-asking")).to_contain_text("Asking the keychain")
    expect(toggle).to_be_hidden()
    host.release()
    expect(page.get_by_test_id("password")).to_have_text("fake-git-0002")
    expect(toggle).to_have_attribute("aria-label", "Hide password")
    toggle.click()
    expect(page.get_by_test_id("password-hidden")).to_be_visible()
    assert "fake-git-0002" not in page.content()
    # A late answer after leaving the item shows nothing.
    host.hold_reveals()
    toggle.click()
    expect(page.get_by_test_id("password-asking")).to_be_visible()
    row(page, "vault.example.test", "maya@example.test").click()
    host.release()
    expect(page.get_by_test_id("detail-title")).to_have_text("vault.example.test")
    page.wait_for_timeout(300)
    expect(page.get_by_test_id("password-hidden")).to_be_visible()
    assert "fake-git-0002" not in page.content() and "fake-vault-0002" not in page.content()
    # A search that hides the open item closes it.
    page.get_by_test_id("password-toggle").click()
    expect(page.get_by_test_id("password")).to_have_text("fake-vault-0002")
    page.get_by_test_id("search").locator("input").fill("build")
    expect(page.get_by_test_id("detail-title")).to_be_hidden()
    assert "fake-vault-0002" not in page.content()


def add_item(page, host):
    """Stories 006-008: Add waits for service and account, refuses a duplicate, adopts, adds, and asks before discarding."""
    page.get_by_test_id("add-item").click()
    sheet = page.get_by_test_id("add-sheet")
    expect(sheet).to_be_visible()
    confirm = page.get_by_test_id("add-confirm")
    expect(confirm).to_be_disabled()
    expect(page.get_by_test_id("add-password")).to_have_attribute("type", "password")
    page.get_by_test_id("add-service").fill(" git.example.test ")
    page.get_by_test_id("add-account").fill("maya@example.test")
    expect(confirm).to_be_enabled()
    confirm.click()
    expect(page.get_by_test_id("add-footer")).to_have_text("This item is here already.")
    page.get_by_test_id("add-service").fill("wiki.example.test")
    expect(page.get_by_test_id("add-footer")).to_have_text("Leave the password empty for an item the keychain already has.")
    page.keyboard.press("Enter")
    expect(sheet).to_be_hidden()
    expect(page.get_by_test_id("detail-title")).to_have_text("wiki.example.test")
    expect(row(page, "wiki.example.test", "maya@example.test")).to_have_attribute("aria-current", "true")
    expect(page.get_by_test_id("account-maya@example.test")).to_contain_text("4")
    expect(page.get_by_test_id("count")).to_have_text("7 items")
    page.get_by_test_id("add-item").click()
    page.get_by_test_id("add-service").fill("new.example.test")
    page.get_by_test_id("add-account").fill("ops@example.test")
    page.get_by_test_id("add-confirm").click()
    expect(page.get_by_test_id("add-footer")).to_contain_text("has no password for this service and account")
    page.get_by_test_id("add-password").fill("fake-new-0002")
    page.get_by_test_id("add-confirm").click()
    expect(page.get_by_test_id("detail-title")).to_have_text("new.example.test")
    expect(page.get_by_test_id("count")).to_have_text("8 items")
    expect(page.get_by_test_id("add-password")).to_have_count(0)
    # Cancel asks only after typing; Keep Editing keeps the text.
    page.get_by_test_id("add-item").click()
    page.get_by_test_id("add-cancel").click()
    expect(sheet).to_be_hidden()
    page.get_by_test_id("add-item").click()
    page.get_by_test_id("add-password").fill("fake-draft-0002")
    page.get_by_test_id("add-cancel").click()
    expect(page.get_by_test_id("discard-sheet")).to_be_visible()
    page.get_by_test_id("keep-editing").click()
    expect(page.get_by_test_id("add-password")).to_have_value("fake-draft-0002")
    page.get_by_test_id("add-cancel").click()
    page.get_by_test_id("discard-changes").click()
    expect(sheet).to_be_hidden()
    expect(page.get_by_test_id("count")).to_have_text("8 items")
    expect(page.get_by_test_id("add-password")).to_have_count(0)


def delete_item(page, host):
    """Story 009: Delete Item asks first; confirming removes the item and returns to the list."""
    row(page, "metrics.example.test", "ops@example.test").click()
    page.get_by_test_id("delete-item").click()
    alert = page.get_by_test_id("delete-alert")
    expect(alert).to_be_visible()
    expect(alert).to_contain_text("Delete metrics.example.test?")
    expect(alert).to_contain_text("for every program that uses it")
    page.get_by_test_id("delete-cancel").click()
    expect(alert).to_be_hidden()
    expect(page.get_by_test_id("detail-title")).to_have_text("metrics.example.test")
    # The item's More menu offers Copy Account and Delete Item; Delete Item asks the same question.
    page.get_by_test_id("detail-more").click()
    menu = page.get_by_role("menu")
    expect(menu).to_contain_text("Copy Account")
    menu.get_by_text("Delete Item").click()
    expect(alert).to_be_visible()
    page.get_by_test_id("delete-confirm").click()
    expect(row(page, "metrics.example.test", "ops@example.test")).to_be_hidden()
    expect(page.get_by_test_id("account-ops@example.test")).to_contain_text("2")
    expect(page.get_by_test_id("detail-empty")).to_be_visible()
    assert ("POST", "/api/items/remove", None) in host.requests


def delete_filtered_last_item(page, host):
    """A refused deletion returns focus. An empty result still lets the viewer clear search."""
    search = page.get_by_test_id("search").locator("input")
    search.fill("metrics")
    row(page, "metrics.example.test", "ops@example.test").click()
    remove = page.get_by_test_id("delete-item")
    confirm = page.get_by_test_id("delete-confirm")
    page.route("**/api/items/remove", lambda route: route.fulfill(
        status=409, json={"error": "The item is in use."}), times=1)
    remove.click()
    confirm.click()
    expect(page.get_by_test_id("delete-error")).to_have_text("The item is in use.")
    expect(remove).to_be_focused()
    # The provider returns its latest inventory, which can now be empty.
    page.route("**/api/items/remove", lambda route: route.fulfill(json={"items": []}), times=1)
    remove.click()
    confirm.click()
    expect(page.get_by_test_id("no-results")).to_be_visible()
    expect(search).to_have_value("metrics")
    search.fill("")
    expect(page.get_by_test_id("empty")).to_be_visible()


def loading(page, host):
    """While the list is on its way, the panes keep their places with Framework7 skeleton rows."""
    held = []
    items = re.compile(r".*/api/items$")
    page.route(items, lambda route: held.append(route))
    page.reload()
    expect(page.get_by_test_id("loading")).to_have_text("Opening the keychain")
    expect(page.get_by_test_id("list-skeleton").get_by_role("listitem", include_hidden=True)).to_have_count(6)
    expect(page.get_by_test_id("accounts-skeleton").get_by_role("listitem", include_hidden=True)).to_have_count(2)
    expect(page.get_by_test_id("list")).to_have_count(0)
    # Answer the held read from the fixture, then stop holding.
    for route in held:
        route.fulfill(response=route.fetch())
    page.unroute(items)
    expect(page.get_by_test_id("count")).to_have_text("6 items")
    expect(page.get_by_test_id("loading")).to_have_count(0)
    expect(page.get_by_test_id("list-skeleton")).to_have_count(0)
    expect(page.get_by_test_id("accounts-skeleton")).to_have_count(0)


def compact(page, host):
    """Below 700 points: the list first, the Library and the item as screens with named ways back."""
    expect(page.get_by_test_id("list")).to_be_visible()
    expect(page.get_by_test_id("library-pane")).to_be_hidden()
    expect(page.get_by_test_id("detail-pane")).to_be_hidden()
    opener = page.get_by_test_id("library-open")
    target_size(opener)
    target_size(page.get_by_test_id("add-item"))
    opener.tap()
    expect(page.get_by_test_id("library-pane")).to_be_visible()
    expect(page.get_by_test_id("items-pane")).to_be_hidden()
    page.get_by_test_id("account-maya@example.test").tap()
    expect(page.get_by_test_id("library-pane")).to_be_hidden()
    expect(page.get_by_role("heading", name="maya@example.test", level=1)).to_be_visible()
    row(page, "git.example.test", "maya@example.test").tap()
    expect(page.get_by_test_id("detail-title")).to_be_focused()
    expect(page.get_by_test_id("items-pane")).to_be_hidden()
    back = page.get_by_test_id("detail-back")
    expect(back).to_have_attribute("aria-label", "Back to maya@example.test")
    target_size(back)
    back.tap()
    expect(row(page, "git.example.test", "maya@example.test")).to_be_visible()
    expect(page.get_by_test_id("detail-pane")).to_be_hidden()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def run_capable(browser, public_dir, check, viewport, scheme):
    host = FixtureKeychain()
    with serve(public_dir, api=host) as mount:
        context = browser.new_context(viewport=viewport, has_touch=True, color_scheme=scheme)
        try:
            page = context.new_page()
            page.set_default_timeout(6000)
            expect.set_options(timeout=6000)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            # A refusal is an HTTP error the browser logs; anything else on the console is a defect.
            page.on("console", lambda message: errors.append(message.text) if message.type == "error"
                    and not message.text.startswith("Failed to load resource") else None)
            origin = mount.removesuffix(MOUNT)

            def route_local(route):
                if route.request.url.startswith(origin + "/"):
                    route.continue_()
                else:
                    errors.append(f"External request: {route.request.url}")
                    route.abort()

            def no_password_in_list(response):
                if urlsplit(response.url).path == f"{MOUNT}/api/items" and response.request.method == "GET":
                    if "password" in response.text():
                        errors.append("The list carried a password")

            context.route("**/*", route_local)
            page.on("response", no_password_in_list)
            page.goto(f"{mount}/")
            expect(page.get_by_test_id("list")).to_be_visible()
            check(page, host)
            assert page.evaluate(f"matchMedia('(prefers-color-scheme: {scheme})').matches")
            assert all(auth is None for _, _, auth in host.requests), host.requests
            assert_storage_empty(page, context)
            assert not errors, errors
        finally:
            context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), required=True)
    parser.add_argument("--public-dir", type=Path, required=True)
    parser.add_argument("--browser-executable", type=Path)
    args = parser.parse_args()
    cases = [
        ("unavailable", device, scheme, None, None)
        for device, scheme in product(DEVICES, ("light", "dark"))
    ]
    cases.extend([
        ("failed GET", "iPad", "light", (503, {"error": "Test transport failure"}), "keyboard"),
        ("unsupported adapter", "iPhone", "dark", (200, {**UNAVAILABLE, "credential_access": True}), "touch"),
        ("invalid JSON", "iPhone", "light", (200, "{invalid"), "touch"),
        ("empty explanation", "iPhone", "light", (200, {**UNAVAILABLE, "reason": ""}), "touch"),
        ("offline", "iPhone", "dark", (0, None), "touch"),
        ("timeout", "iPhone", "dark", None, "touch"),
    ])
    failures = []
    with sync_playwright() as playwright, serve(args.public_dir) as mount:
        browser = getattr(playwright, args.browser).launch(executable_path=args.browser_executable)
        try:
            before_javascript(browser, mount)
            print(f"{args.browser} opening before JavaScript passed", flush=True)
        except Exception as failure:
            failures.append(f"{args.browser} opening before JavaScript\n{failure}")
        for name, device, scheme, reply, activate in cases:
            label = f"{args.browser} {device} {scheme} {name}"
            try:
                run(browser, mount, args.public_dir, device, scheme, reply, activate)
                print(f"{label} passed", flush=True)
            except Exception as failure:
                failures.append(f"{label}\n{failure}")
        for check, viewport, scheme in [
            (browse_and_find, {"width": 1032, "height": 1376}, "light"),
            (loading, {"width": 1032, "height": 1376}, "light"),
            (reveal, {"width": 1032, "height": 1376}, "light"),
            (add_item, {"width": 1280, "height": 800}, "dark"),
            (delete_item, {"width": 980, "height": 640}, "light"),
            (delete_filtered_last_item, {"width": 980, "height": 640}, "dark"),
            (compact, {"width": 393, "height": 852}, "light"),
            (compact, {"width": 360, "height": 420}, "dark"),
            (keyboard, {"width": 1032, "height": 1376}, "light"),
            (disabled_areas, {"width": 1032, "height": 1376}, "dark"),
            *[(check, viewport, scheme)
              for check in (more_menu_dismissal, alert_dismissal, sheet_dismissal, discard_across_breakpoint)
              for viewport, scheme in (({"width": 1032, "height": 1376}, "light"), ({"width": 402, "height": 874}, "dark"))],
            *[(responsive, {"width": width, "height": height}, scheme)
              for width, height in ((402, 874), (874, 402), (834, 1210), (1032, 1376), (1280, 900))
              for scheme in ("light", "dark")],
            # The narrowest three-pane window, where the Library is narrowest.
            (responsive, {"width": 900, "height": 1200}, "light"),
        ]:
            label = f"{args.browser} fixture provider {check.__name__} {viewport['width']}x{viewport['height']} {scheme}"
            try:
                run_capable(browser, args.public_dir, check, viewport, scheme)
                print(f"{label} passed", flush=True)
            except Exception as failure:
                failures.append(f"{label}\n{failure}")
        with serve(args.public_dir, MOUNT + "@preview") as preview:
            for device in ("iPhone", "iPad mini"):
                try:
                    run(browser, preview, args.public_dir, device, "light", state="?pane=all%20items#library")
                    print(f"{args.browser} {device} isolated revision mount passed", flush=True)
                except Exception as failure:
                    failures.append(f"{args.browser} {device} isolated revision mount\n{failure}")
        browser.close()
    if failures:
        raise AssertionError("\n\n".join(failures))


if __name__ == "__main__":
    main()
