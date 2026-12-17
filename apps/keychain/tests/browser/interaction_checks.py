"""Keyboard order, disabled states, transient controls and responsive layout of the Framework7 window.

Each check takes a page opened on the fixture provider's six items (check_keychain.run_capable).
"""

from playwright.sync_api import expect

from helpers import IN_WORKSPACE, row, settled, tab_stops, target_size

# Escape presses inside one frame, as a fast keyboard sends them: only Svelte's microtask runs between them.
ESCAPES_IN_ONE_FRAME = """async count => {
    for (let press = 0; press < count; press++) {
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await new Promise(queueMicrotask);
    }
}"""
TITLE_CLEAR_OF_BUTTONS = """pane => {
    const bar = pane.querySelector('.navbar-inner');
    const title = bar.querySelector(':scope > .title').getBoundingClientRect();
    return [...bar.querySelectorAll(':scope > .left, :scope > .right')].every(side => {
        const box = side.getBoundingClientRect();
        return box.right <= title.left + 1 || box.left >= title.right - 1;
    });
}"""


def no_reveal_or_delete(host):
    assert not [path for _, path, _ in host.requests if path in ("/api/items/remove", "/api/items/reveal")], host.requests


def keyboard(page, host):
    """Tab reaches every control in order on every engine, Space and Enter choose, and disabled controls are skipped."""
    # macOS Safari leaves links and buttons without an explicit tabindex out of the Tab order, which Linux WebKit does
    # not reproduce: every control states its own.
    implicit = """() => [...document.querySelectorAll('a[href], button, [role="button"], [role="menuitem"]')]
        .filter(el => !el.hasAttribute('tabindex')).map(el => el.outerHTML.slice(0, 120))"""
    assert page.evaluate(implicit) == [], page.evaluate(implicit)
    page.get_by_test_id("library-all-items").focus()
    stops = ["library-all-items"] + tab_stops(page, 12)
    for expected in ("account-maya@example.test", "account-ops@example.test", "add-item", "search",
                     "item-assets.example.test/maya@example.test", "item-vault.example.test/maya@example.test"):
        assert expected in stops, stops
    assert stops.index("account-ops@example.test") < stops.index("add-item") < stops.index("search") \
        < stops.index("item-assets.example.test/maya@example.test"), stops

    # Space chooses a row; the detail's controls follow it in the Tab order.
    git = row(page, "git.example.test", "maya@example.test")
    git.focus()
    page.keyboard.press(" ")
    expect(page.get_by_test_id("detail-title")).to_have_text("git.example.test")
    expect(git).to_have_attribute("aria-current", "true")
    git.focus()
    stops = tab_stops(page, 8)
    for expected in ("detail-more", "password-toggle", "delete-item"):
        assert expected in stops, stops
    # Enter on a toolbar button.
    page.get_by_test_id("add-item").focus()
    page.keyboard.press("Enter")
    sheet = page.get_by_test_id("add-sheet")
    expect(sheet).to_be_visible()
    expect(page.get_by_test_id("add-service")).to_be_focused()
    assert page.evaluate(implicit) == [], page.evaluate(implicit)

    # Add is disabled until service and account are in: out of the Tab order, and Tab stays in the sheet.
    confirm = page.get_by_test_id("add-confirm")
    expect(confirm).to_have_attribute("aria-disabled", "true")
    expect(confirm).to_have_attribute("tabindex", "-1")
    stops = tab_stops(page, 6)
    assert "add-confirm" not in stops, stops
    assert not page.evaluate(IN_WORKSPACE), stops
    for expected in ("add-account", "add-password"):
        assert expected in stops, stops
    page.get_by_test_id("add-service").fill("wiki.example.test")
    page.get_by_test_id("add-account").fill("maya@example.test")
    expect(confirm).not_to_have_attribute("aria-disabled", "true")
    expect(confirm).to_have_attribute("tabindex", "0")
    page.get_by_test_id("add-cancel").focus()
    page.keyboard.press(" ")
    expect(page.get_by_test_id("discard-sheet")).to_be_visible()
    expect(page.get_by_test_id("discard-changes")).to_be_focused()
    page.keyboard.press("Tab")
    expect(page.get_by_test_id("keep-editing")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.get_by_test_id("discard-sheet")).to_be_hidden()
    expect(page.get_by_test_id("add-cancel")).to_be_focused()
    expect(page.get_by_test_id("add-service")).to_have_value("wiki.example.test")
    page.keyboard.press("Escape")
    page.get_by_test_id("discard-changes").press("Enter")
    expect(sheet).to_be_hidden()
    expect(page.get_by_test_id("add-item")).to_be_focused()
    settled(page)


def disabled_areas(page, host):
    """Nothing hidden, inert or disabled takes focus: not while loading, nor behind a closed Library or an open sheet."""
    held = []
    page.route("**/api/items", lambda route: held.append(route))
    page.reload()
    expect(page.get_by_test_id("loading")).to_be_attached()
    focusable = """() => [...document.querySelectorAll(':is(a[href], button, input, [tabindex]):not([tabindex="-1"], [disabled])')]
        .filter(el => el.closest('[aria-hidden="true"], [inert], .disabled') && !el.closest('[inert]'))
        .map(el => el.outerHTML.slice(0, 120))"""
    assert page.evaluate(focusable) == [], page.evaluate(focusable)
    for route in held:
        route.fulfill(response=route.fetch())
    page.unroute("**/api/items")
    expect(page.get_by_test_id("count")).to_have_text("6 items")
    assert page.evaluate(focusable) == [], page.evaluate(focusable)
    page.get_by_test_id("add-item").click()
    expect(page.get_by_test_id("add-service")).to_be_focused()
    assert page.evaluate("() => document.getElementById('workspace').inert")
    assert page.evaluate(focusable) == [], page.evaluate(focusable)
    # While the keychain answers an add, Cancel and the fields are disabled: out of the Tab order and announced so.
    page.get_by_test_id("add-service").fill("wiki.example.test")
    page.get_by_test_id("add-account").fill("maya@example.test")
    held.clear()
    page.route("**/api/items", lambda route: held.append(route) if route.request.post_data else route.continue_())
    page.get_by_test_id("add-confirm").click()
    expect(page.get_by_test_id("adding")).to_be_visible()
    cancel = page.get_by_test_id("add-cancel")
    expect(cancel).to_have_attribute("aria-disabled", "true")
    expect(cancel).to_have_attribute("tabindex", "-1")
    assert page.evaluate(focusable) == [], page.evaluate(focusable)
    for route in held:
        route.fulfill(response=route.fetch())
    page.unroute("**/api/items")
    expect(page.get_by_test_id("add-sheet")).to_be_hidden()
    settled(page)


def more_menu_dismissal(page, host):
    """The More menu closed as fast as it opens leaves no menu, backdrop or stale focus, and still leads to the alert."""
    row(page, "git.example.test", "maya@example.test").click()
    more = page.get_by_test_id("detail-more")
    for _ in range(3):
        more.click()
        page.keyboard.press("Escape")
    settled(page)
    expect(more).to_be_focused()
    expect(more).to_have_attribute("aria-expanded", "false")
    # Open and close in the same task, before Framework7's transition starts.
    page.evaluate("""() => { const more = document.getElementById('detail-more');
        more.click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        more.click(); }""")
    expect(page.get_by_test_id("more-menu")).to_be_visible()
    expect(page.get_by_test_id("more-copy")).to_be_focused()
    page.keyboard.press("ArrowDown")
    expect(page.get_by_test_id("more-delete")).to_be_focused()
    page.keyboard.press("Enter")
    alert = page.get_by_test_id("delete-alert")
    expect(alert).to_be_visible()
    expect(page.get_by_test_id("delete-cancel")).to_be_focused()
    page.keyboard.press("Escape")
    expect(alert).to_be_hidden()
    settled(page)
    expect(more).to_be_focused()
    no_reveal_or_delete(host)


def alert_dismissal(page, host):
    """The delete alert dismissed while it is still opening deletes nothing and returns focus to Delete Item."""
    row(page, "git.example.test", "maya@example.test").click()
    page.get_by_test_id("delete-item").click()
    page.keyboard.press("Escape")
    settled(page)
    expect(page.get_by_test_id("delete-item")).to_be_focused()
    expect(page.get_by_test_id("detail-title")).to_have_text("git.example.test")
    no_reveal_or_delete(host)


def sheet_dismissal(page, host):
    """The sheet and its discard question, opened and dismissed as fast as they open, settle with the draft kept."""
    add = page.get_by_test_id("add-item")
    sheet = page.get_by_test_id("add-sheet")
    discard = page.get_by_test_id("discard-sheet")
    # Open and cancel at once, three times; then it still opens on its first field.
    for _ in range(3):
        add.click()
        page.get_by_test_id("add-cancel").click()
    settled(page)
    expect(sheet).to_be_hidden()
    expect(add).to_be_focused()
    add.click()
    expect(page.get_by_test_id("add-service")).to_be_focused()
    page.get_by_test_id("add-password").fill("fake-draft-0002")
    # Framework7's iOS Popover shows itself a frame after it opens. Asked, answered and asked again inside that frame,
    # the question is up; asked and answered inside it, the question is gone.
    page.evaluate(ESCAPES_IN_ONE_FRAME, 3)
    expect(discard).to_be_visible()
    expect(page.get_by_test_id("discard-changes")).to_be_visible()
    page.get_by_test_id("keep-editing").click()
    expect(discard).to_be_hidden()
    page.evaluate(ESCAPES_IN_ONE_FRAME, 2)
    page.wait_for_timeout(100)
    expect(discard).to_be_hidden()
    assert page.evaluate("() => document.querySelectorAll('.kc-discard.modal-in').length") == 0
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")
    expect(discard).to_be_hidden()
    expect(page.get_by_test_id("add-password")).to_have_value("fake-draft-0002")
    page.keyboard.press("Escape")
    page.get_by_test_id("discard-changes").click()
    settled(page)
    expect(sheet).to_be_hidden()
    expect(add).to_be_focused()


def discard_across_breakpoint(page, host):
    """Turning the device across 700 while the question is up swaps its surface and keeps the question and the draft."""
    add = page.get_by_test_id("add-item")
    discard = page.get_by_test_id("discard-sheet")
    add.click()
    expect(page.get_by_test_id("add-service")).to_be_focused()
    page.get_by_test_id("add-password").fill("fake-draft-0003")
    page.keyboard.press("Escape")
    expect(page.get_by_test_id("discard-changes")).to_be_focused()
    size = page.viewport_size
    across = size["width"] - 400 if size["width"] >= 700 else size["width"] + 400
    for width in (across, size["width"]):
        page.set_viewport_size({"width": width, "height": size["height"]})
        expect(discard).to_be_visible()
        expect(page.get_by_test_id("discard-changes")).to_be_focused()
    page.get_by_test_id("keep-editing").click()
    expect(discard).to_be_hidden()
    expect(page.get_by_test_id("add-password")).to_have_value("fake-draft-0003")
    page.get_by_test_id("add-cancel").click()
    page.get_by_test_id("discard-changes").click()
    settled(page)
    expect(page.get_by_test_id("add-sheet")).to_be_hidden()


def responsive(page, host):
    """The card's layouts at each target size: panes, targets, scrolling and state across a resize."""
    width, height = page.viewport_size["width"], page.viewport_size["height"]
    library, items, detail = (page.get_by_test_id(name) for name in ("library-pane", "items-pane", "detail-pane"))
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # Each pane's large title fits its pane.
    clipped = page.evaluate("""() => [...document.querySelectorAll('.title-large-text > :is(h1, h2)')]
        .filter(title => title.offsetParent && title.scrollWidth > title.clientWidth).map(title => title.textContent)""")
    assert not clipped, clipped
    target_size(page.get_by_test_id("add-item"))
    target_size(row(page, "assets.example.test", "maya@example.test"))
    if width >= 900:
        expect(library).to_be_visible()
        expect(page.get_by_test_id("library-open")).to_have_count(0)
        boxes = [pane.bounding_box() for pane in (library, items, detail)]
        # The card's dividers at 196 and 517 of 1032, scaled to the window.
        assert abs(boxes[1]["x"] - width * 196 / 1032) <= 2 and abs(boxes[2]["x"] - width * 517 / 1032) <= 2, boxes
    else:
        expect(library).to_be_hidden()
        target_size(page.get_by_test_id("library-open"))
    # The last row scrolls into reach under the bar.
    last = row(page, "vault.example.test", "maya@example.test")
    last.scroll_into_view_if_needed()
    bar = items.locator(".navbar").bounding_box()
    box = last.bounding_box()
    assert box["y"] >= bar["y"] + 44 - 1 and box["y"] + box["height"] <= height + 1, (box, bar)
    # The large title collapses into a small one between the bar's buttons, never over them.
    page.wait_for_function(TITLE_CLEAR_OF_BUTTONS, arg=items.element_handle(), timeout=2000)
    last.click()
    expect(page.get_by_test_id("detail-title")).to_have_text("vault.example.test")
    if width < 700:
        expect(items).to_be_hidden()
        target_size(page.get_by_test_id("detail-back"))
    # The selection survives turning the device.
    page.set_viewport_size({"width": height, "height": width})
    expect(page.get_by_test_id("detail-title")).to_have_text("vault.example.test")
    page.set_viewport_size({"width": width, "height": height})
    expect(page.get_by_test_id("detail-title")).to_have_text("vault.example.test")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # The sheet's last field stays reachable on a short screen, as when a software keyboard takes half of it.
    if width >= 700 or page.get_by_test_id("detail-back").is_visible():
        if width < 700:
            page.get_by_test_id("detail-back").click()
        page.get_by_test_id("add-item").click()
        password = page.get_by_test_id("add-password")
        expect(page.get_by_test_id("add-service")).to_be_focused()
        page.set_viewport_size({"width": width, "height": min(height, 300)})
        password.focus()
        box = password.bounding_box()
        assert box and 0 <= box["y"] and box["y"] + box["height"] <= min(height, 300), box
        page.set_viewport_size({"width": width, "height": height})
        page.get_by_test_id("add-cancel").click()
        settled(page)
