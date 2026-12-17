"""Exercise the starter's built page in a real browser against a fixture of its API (tests/browser/README.md)."""

import argparse
import json
from mimetypes import guess_type
from pathlib import Path
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ORIGIN = "https://starter.example.test"
MOUNT = "/apps/" + json.loads((ROOT / "app" / "neocloud.json").read_text(encoding="utf-8"))["app"]
URL = ORIGIN + MOUNT + "/"
# Harmless fixture items, as app/main.luau's sample items are shaped.
ITEMS = [
    {"id": f"item-{n}", "title": f"Sample item {n}", "summary": f"Summary of sample item {n}.",
     "file": f"src/sample-{n}.js", "detail": f"Details of sample item {n}."}
    for n in range(1, 5)
]
MANY = [{**ITEMS[0], "id": f"row-{n}", "title": f"Row {n:02}"} for n in range(1, 41)]
# The review sizes: iPhone portrait and landscape, iPad portrait at two sizes, and a desktop window.
PHONE, PHONE_LANDSCAPE = (402, 874), (874, 402)
TABLETS, DESKTOP = [(834, 1210), (1032, 1376)], (1280, 900)
# An iPhone's status area: the top safe-area inset a direct visit reserves.
STATUS_INSET = 62


class Fixture:
    """Serve the built page at the mount and answer its API. Record page errors and any request that leaves the fixture
    origin, and abort it."""

    def __init__(self, page, public, items=ITEMS):
        self.public = public
        self.items = items
        self.status = 200
        self.errors = []
        self.external = []
        self.requests = []
        # With hold set, item reads wait in held until release() answers them.
        self.hold = False
        self.held = []
        page.route("**/*", self.serve)
        page.on("pageerror", lambda error: self.errors.append(str(error)))
        page.on("console", lambda message: message.type == "error" and self.errors.append(message.text))

    def serve(self, route):
        url = urlsplit(route.request.url)
        if f"{url.scheme}://{url.netloc}" != ORIGIN:
            self.external.append(route.request.url)
            route.abort()
            return
        self.requests.append(url.path)
        if url.path == f"{MOUNT}/api/items" and self.hold:
            self.held.append(route)
        elif url.path == f"{MOUNT}/api/items":
            route.fulfill(status=self.status, json=self.items if self.status == 200 else {"error": "fixture"})
        elif url.path == f"{MOUNT}/api/health":
            route.fulfill(json={"status": "ok"})
        elif url.path in (MOUNT, MOUNT + "/"):
            route.fulfill(path=self.public / "index.html", content_type="text/html")
        elif url.path.startswith(MOUNT + "/") and (self.public / url.path.removeprefix(MOUNT + "/")).is_file():
            file = self.public / url.path.removeprefix(MOUNT + "/")
            route.fulfill(path=file, content_type=guess_type(file.name)[0] or "application/octet-stream")
        else:
            route.fulfill(status=404, body="not found")

    def release(self):
        """Answer the held item reads with the current status."""
        self.hold = False
        for route in self.held:
            self.serve(route)
        self.held = []

    def assert_clean(self):
        assert not self.errors, self.errors
        assert not self.external, self.external


def open_page(browser, public, size, *, scheme="light", touch=False, items=ITEMS, status=200, path="", hold=False):
    context = browser.new_context(viewport={"width": size[0], "height": size[1]}, color_scheme=scheme,
                                  has_touch=touch, is_mobile=False)
    page = context.new_page()
    fixture = Fixture(page, public, items)
    fixture.status = status
    fixture.hold = hold
    page.goto(URL + path)
    return context, page, fixture


def rows(page):
    return page.get_by_test_id("item-row")


def row(page, item_id):
    return page.locator(f'a[data-testid="item-row"][data-item="{item_id}"]')


def detail(page):
    """The item page in front: Framework7 keeps a leaving page in the DOM through its transition."""
    return page.locator('[data-testid="item-page"].page-current')


def assert_list_bar(page, top):
    """The Items bar starts at top: one 54-point toolbar, the large title below it, then the rows."""
    heading = page.get_by_test_id("items-title")
    bar = heading.evaluate("title => title.closest('.navbar').getBoundingClientRect().height")
    assert bar == top + 54, (top, bar)
    box = heading.bounding_box()
    assert box["x"] == 16 and abs(box["y"] - (top + 60)) <= 2, (top, box)
    first = rows(page).first.bounding_box()
    assert first["height"] >= 62 and first["y"] >= top + 106, (top, first)


def assert_item_bar(page, top):
    """The item's 54-point toolbar starts at top, with the 44-point back target leading and the title centred."""
    back = detail(page).get_by_role("link", name="Items")
    bar = back.evaluate("link => link.closest('.navbar').getBoundingClientRect().height")
    assert bar == top + 54, (top, bar)
    box = back.bounding_box()
    assert box["x"] == 16 and box["y"] == top and box["height"] == box["width"] == 44, (top, box)
    title = page.get_by_test_id("item-title").bounding_box()
    assert abs(title["y"] + title["height"] / 2 - (top + 22)) <= 1, (top, title)
    assert abs(title["x"] + title["width"] / 2 - PHONE[0] / 2) <= 1, title


def settle(page):
    """Wait for Framework7's page transition to end."""
    page.wait_for_function("() => !document.querySelector('.router-transition, .page-transitioning')")


def focused(page):
    return page.evaluate("""() => {
      const el = document.activeElement;
      return el ? (el.dataset.item || el.dataset.testid || el.className || el.tagName) : null;
    }""")


def check_phone(browser, public):
    """Portrait phone: the bars below the status inset on a direct visit and at the top in the launcher's frame, the
    list, an item sliding over it, its title focused, and back by the link and by the browser."""
    context, page, fixture = open_page(browser, public, PHONE, touch=True)
    expect(rows(page)).to_have_count(len(ITEMS))
    expect(page.get_by_test_id("detail-placeholder")).to_be_hidden()
    expect(page.get_by_role("heading", name="Items", level=1)).to_be_visible()
    # An iPhone's 62-point status area. On a direct visit the page reserves it, once, above its bars.
    page.add_style_tag(content=f":root {{ --f7-safe-area-top: {STATUS_INSET}px; }}")
    assert_list_bar(page, top=STATUS_INSET)
    rows(page).nth(0).tap()
    settle(page)
    expect(detail(page)).to_have_attribute("data-item", "item-1")
    assert_item_bar(page, top=STATUS_INSET)
    detail(page).get_by_role("link", name="Items").tap()
    settle(page)
    expect(page.locator('[data-testid="item-page"]')).to_have_count(0)
    # In the Apps launcher the parent owns the status area. WebKit can still report the full device inset to the child,
    # so the frame drops it.
    page.locator("html").evaluate("root => root.dataset.ncFrame = 'phone'")
    assert_list_bar(page, top=0)
    # Rows lead to their page: a chevron, no selection.
    assert page.locator(".list.menu-list").count() == 0
    rows(page).nth(1).tap()
    settle(page)
    expect(detail(page)).to_have_attribute("data-item", "item-2")
    expect(page.get_by_test_id("item-title")).to_have_text("Sample item 2")
    expect(page.get_by_test_id("item-title")).to_be_focused()
    assert page.url.endswith("#!/items/item-2/"), page.url
    back = detail(page).get_by_role("link", name="Items")
    expect(back).to_be_visible()
    assert_item_bar(page, top=0)
    back.tap()
    settle(page)
    expect(page.locator('[data-testid="item-page"]')).to_have_count(0)
    expect(row(page, "item-2")).to_be_focused()
    # The browser's Back closes the item too.
    row(page, "item-3").tap()
    settle(page)
    expect(detail(page)).to_have_attribute("data-item", "item-3")
    page.go_back()
    settle(page)
    expect(page.locator('[data-testid="item-page"]')).to_have_count(0)
    expect(rows(page)).to_have_count(len(ITEMS))
    fixture.assert_clean()
    context.close()


def check_keyboard(browser, public):
    """Tab reaches every row and the back link; Enter opens and goes back; focus lands where the reader left off."""
    context, page, fixture = open_page(browser, public, PHONE)
    expect(rows(page)).to_have_count(len(ITEMS))
    # Safari leaves links and buttons without a tabindex out of the Tab order.
    missing = page.evaluate("""() => [...document.querySelectorAll('a[href], button, input[type="checkbox"]')]
      .filter(el => !el.disabled && !el.hasAttribute('tabindex')).map(el => el.outerHTML.slice(0, 80))""")
    assert not missing, missing
    page.keyboard.press("Tab")
    expect(row(page, "item-1")).to_be_focused()
    page.keyboard.press("Tab")
    expect(row(page, "item-2")).to_be_focused()
    page.keyboard.press("Enter")
    settle(page)
    expect(page.get_by_test_id("item-title")).to_be_focused()
    page.keyboard.press("Shift+Tab")
    expect(detail(page).locator(".navbar .back")).to_be_focused()
    page.keyboard.press("Enter")
    settle(page)
    expect(row(page, "item-2")).to_be_focused()
    # Nothing on the list is a dead stop: every Tab moves to a row, then out of the page.
    stops = []
    for _ in range(len(ITEMS)):
        page.keyboard.press("Tab")
        stops.append(focused(page))
    assert stops[:2] == ["item-3", "item-4"], stops
    fixture.assert_clean()
    context.close()


def check_split(browser, public, size):
    """Tablets, desktops and a phone on its side: the list beside the item, the open row selected, no back link."""
    context, page, fixture = open_page(browser, public, size, touch=size == PHONE_LANDSCAPE)
    expect(rows(page)).to_have_count(len(ITEMS))
    expect(page.get_by_test_id("detail-placeholder")).to_be_visible()
    expect(page.get_by_test_id("detail-placeholder")).to_contain_text("No Item Selected")
    list_box = page.locator(".page-master").bounding_box()
    expected = max(280, size[0] * 320 / 1032)
    assert abs(list_box["width"] - expected) <= 1.5, (size, list_box, expected)
    row(page, "item-1").focus()
    page.keyboard.press("Enter")
    expect(detail(page)).to_have_attribute("data-item", "item-1")
    expect(page.get_by_test_id("detail-placeholder")).to_be_hidden()
    expect(row(page, "item-1")).to_have_attribute("aria-current", "true")
    expect(row(page, "item-1")).to_be_focused()
    expect(detail(page).locator(".navbar .back")).to_have_count(0)
    box = detail(page).bounding_box()
    assert abs(box["x"] - list_box["width"]) <= 1.5 and abs(box["x"] + box["width"] - size[0]) <= 1.5, (box, size)
    # The next row replaces the item: one item page, the selection moves.
    page.keyboard.press("Tab")
    page.keyboard.press("Enter")
    settle(page)
    expect(page.locator('[data-testid="item-page"]')).to_have_count(1)
    expect(detail(page)).to_have_attribute("data-item", "item-2")
    expect(row(page, "item-1")).not_to_have_attribute("aria-current", "true")
    expect(row(page, "item-2")).to_have_attribute("aria-current", "true")
    fixture.assert_clean()
    context.close()


def check_resize(browser, public):
    """Turning a tablet or resizing a window keeps the open item, adding or dropping the back link."""
    context, page, fixture = open_page(browser, public, PHONE)
    row(page, "item-3").click()
    settle(page)
    page.set_viewport_size({"width": 1032, "height": 1376})
    expect(page.locator(".view-master-detail")).to_have_count(1)
    expect(detail(page)).to_have_attribute("data-item", "item-3")
    expect(row(page, "item-3")).to_be_visible()
    expect(row(page, "item-3")).to_have_attribute("aria-current", "true")
    expect(detail(page).locator(".navbar .back")).to_have_count(0)
    page.set_viewport_size({"width": PHONE[0], "height": PHONE[1]})
    expect(page.locator(".view-master-detail")).to_have_count(0)
    expect(detail(page)).to_have_attribute("data-item", "item-3")
    expect(detail(page)).to_be_in_viewport()
    expect(detail(page).locator(".navbar .back")).to_be_visible()
    detail(page).locator(".navbar .back").click()
    settle(page)
    expect(page.locator('[data-testid="item-page"]')).to_have_count(0)
    fixture.assert_clean()
    context.close()


def check_reload_keeps_item(browser, public):
    """The address keeps the open item: a reload, or a link to it, opens it again over (or beside) the list."""
    for size in (PHONE, DESKTOP):
        context, page, fixture = open_page(browser, public, size, path="#!/items/item-4/")
        expect(detail(page)).to_have_attribute("data-item", "item-4")
        expect(page.get_by_test_id("item-title")).to_have_text("Sample item 4")
        expect(page.get_by_test_id("item-page").locator(".navbar .back")).to_have_count(1 if size == PHONE else 0)
        page.reload()
        expect(detail(page)).to_have_attribute("data-item", "item-4")
        fixture.assert_clean()
        context.close()
    context, page, fixture = open_page(browser, public, PHONE, path="#!/items/gone/")
    expect(page.get_by_test_id("item-missing")).to_contain_text("Item Not Found")
    fixture.assert_clean()
    context.close()


def check_scroll_retained(browser, public):
    """A long list scrolls; Back returns to the same place with the row focused."""
    context, page, fixture = open_page(browser, public, PHONE, items=MANY)
    expect(rows(page)).to_have_count(len(MANY))
    target = row(page, "row-35")
    target.scroll_into_view_if_needed()
    scrolled = page.locator(".page-current .page-content").evaluate("el => el.scrollTop")
    assert scrolled > 500, scrolled
    target.click()
    settle(page)
    detail(page).locator(".navbar .back").click()
    settle(page)
    expect(target).to_be_focused()
    expect(target).to_be_in_viewport()
    after = page.locator(".page-current .page-content").evaluate("el => el.scrollTop")
    assert abs(after - scrolled) <= 2, (scrolled, after)
    fixture.assert_clean()
    context.close()


def settled_state(page):
    """After a burst of navigation, the page in front matches the address and no stray page is left: either the list
    alone, or the list and one item in front of it. Return the open item's id, or None."""
    settle(page)
    page.wait_for_timeout(150)
    settle(page)
    items = page.locator('[data-testid="item-page"]')
    fragment = urlsplit(page.url).fragment
    if items.count() == 0:
        assert "items/" not in fragment, page.url
        expect(page.locator(".page-current[data-testid='items-page']")).to_have_count(1)
        return None
    expect(items).to_have_count(1)
    expect(detail(page)).to_be_in_viewport()
    open_id = detail(page).get_attribute("data-item")
    assert fragment == f"!/items/{open_id}/", page.url
    return open_id


def back_to_list(page):
    detail(page).get_by_role("link", name="Items").click()
    assert settled_state(page) is None


def check_rapid(browser, public):
    """Back during the slide, by the back link or the browser, and rows chosen in quick succession, each end in one
    consistent state. Framework7, like iOS, ignores a back link pressed while the page is still sliding in; the browser's
    Back then returns to the list."""
    context, page, fixture = open_page(browser, public, PHONE)
    expect(rows(page)).to_have_count(len(ITEMS))
    for _ in range(3):
        # The back link, pressed as soon as the item's page exists, while it is still sliding in.
        mid = page.evaluate("""() => new Promise(resolve => {
          const link = document.querySelector('a[data-item="item-1"]');
          link.focus();
          link.click();
          const press = () => {
            const back = document.querySelector('[data-testid="item-page"] [data-testid="back"]');
            if (!back) return requestAnimationFrame(press);
            resolve(Boolean(document.querySelector('.router-transition')));
            back.focus();
            back.click();
          };
          press();
        })""")
        assert mid, "the back link was pressed after the slide"
        assert settled_state(page) == "item-1"
        expect(page.get_by_role("link", name="Items")).to_be_focused()
        back_to_list(page)
        expect(row(page, "item-1")).to_be_focused()
        # The browser's Back, as soon as the item is in the address, while it is still sliding in.
        mid = page.evaluate("""() => new Promise(resolve => {
          const link = document.querySelector('a[data-item="item-2"]');
          link.focus();
          link.click();
          const back = () => {
            if (!location.hash.includes('item-2')) return requestAnimationFrame(back);
            resolve(Boolean(document.querySelector('.router-transition')));
            history.back();
          };
          back();
        })""")
        assert mid, "the browser went back after the slide"
        assert settled_state(page) is None
        expect(row(page, "item-2")).to_be_focused()
    expect(rows(page).first).to_be_in_viewport()
    fixture.assert_clean()
    context.close()

    context, page, fixture = open_page(browser, public, DESKTOP)
    expect(rows(page)).to_have_count(len(ITEMS))
    page.evaluate("""() => ['item-1', 'item-2', 'item-3', 'item-4', 'item-2']
      .forEach(id => document.querySelector(`a[data-item="${id}"]`).click())""")
    settle(page)
    open_id = settled_state(page)
    assert open_id, "no item opened"
    expect(page.locator('a[aria-current="true"]')).to_have_count(1)
    expect(row(page, open_id)).to_have_attribute("aria-current", "true")
    fixture.assert_clean()
    context.close()


def retry_until_loaded(page, fixture, problem, loaded_title):
    """A failed read: Try Again is disabled, and out of the Tab order, while it reads, and two presses before it is
    disabled start one read. Focus returns to it after another failure, and moves to the page's title once the items
    arrive."""
    expect(problem).to_contain_text("Items Didn’t Load")
    expect(problem).to_contain_text("the server answered 500")
    retry = problem.get_by_role("button", name="Try Again")
    expect(retry).to_have_attribute("tabindex", "0")
    expect(retry).to_be_enabled()
    for status in (500, 200):
        fixture.status = status
        fixture.hold = True
        retry.focus()
        with page.expect_request(f"**{MOUNT}/api/items"):
            if status == 500:
                # Pressed twice in one task, before Svelte disables it: load() must start a single read.
                retry.evaluate("button => { button.click(); button.click(); }")
            else:
                page.keyboard.press("Enter")
        expect(retry).to_be_disabled()
        expect(problem).to_be_visible()
        page.keyboard.press("Shift+Tab")
        page.keyboard.press("Tab")
        expect(retry).not_to_be_focused()
        assert len(fixture.held) == 1, f"{len(fixture.held)} reads for one Try Again"
        fixture.release()
        if status == 500:
            expect(retry).to_be_enabled()
            expect(retry).to_be_focused()
    expect(loaded_title).to_be_focused()
    fixture.errors = [error for error in fixture.errors if "500" not in error]


def check_states(browser, public):
    """Loading, a failed read with Try Again (the list at phone and desktop sizes, and an item opened by its address on a
    phone), and an empty list each say what is happening."""
    context, page, fixture = open_page(browser, public, PHONE, hold=True)
    expect(page.get_by_test_id("items-loading")).to_contain_text("Loading items")
    expect(page.get_by_test_id("items-loading")).to_have_attribute("role", "status")
    fixture.release()
    expect(rows(page)).to_have_count(len(ITEMS))
    expect(page.get_by_test_id("items-loading")).to_have_count(0)
    fixture.assert_clean()
    context.close()

    for size in (PHONE, DESKTOP):
        context, page, fixture = open_page(browser, public, size, status=500)
        expect(page.get_by_test_id("detail-placeholder")).to_be_hidden()
        retry_until_loaded(page, fixture, page.get_by_test_id("items-problem"), page.get_by_test_id("items-title"))
        expect(rows(page)).to_have_count(len(ITEMS))
        fixture.assert_clean()
        context.close()

    # Opened by its address while the items don't load: the item's page says so, with Try Again, not "Item Not Found".
    context, page, fixture = open_page(browser, public, PHONE, status=500, path="#!/items/item-2/")
    problem = detail(page).get_by_test_id("item-problem")
    expect(problem).to_be_visible()
    expect(page.get_by_test_id("item-missing")).to_have_count(0)
    retry_until_loaded(page, fixture, problem, page.get_by_test_id("item-title"))
    expect(page.get_by_test_id("item-title")).to_have_text("Sample item 2")
    expect(detail(page).get_by_test_id("item-summary")).to_be_visible()
    fixture.assert_clean()
    context.close()

    for size in (PHONE, DESKTOP):
        context, page, fixture = open_page(browser, public, size, items=[])
        empty = page.get_by_test_id("items-empty")
        expect(empty).to_contain_text("No Items")
        glyph = empty.locator(".f7-icons")
        expect(glyph).to_have_text("list_bullet")
        page.evaluate("document.fonts.ready")
        # Without the bundled ligature font the glyph renders as the literal list_bullet string.
        assert 0 < glyph.bounding_box()["width"] <= 45
        expect(page.get_by_test_id("detail-placeholder")).to_be_hidden()
        fixture.assert_clean()
        context.close()


def check_long_back_label(browser, public):
    """The shared bar on a 360-point phone: a long labelled Back (as an app's reader shows its parent's title) ends in an
    ellipsis and leaves the title centred and the trailing action in the bar, on a direct visit and in the frame."""
    width = 360
    context, page, fixture = open_page(browser, public, (width, 780), touch=True, path="#!/items/item-2/")
    expect(detail(page)).to_have_attribute("data-item", "item-2")
    for frame in (None, "phone"):
        if frame:
            page.locator("html").evaluate(f"root => root.dataset.ncFrame = '{frame}'")
        bar = detail(page).get_by_role("link", name="Items").evaluate("""(back, frame) => {
          const inner = back.closest('.navbar-inner');
          if (!frame) {
            // The starter's Back is a glyph alone: give it a label, and the bar a trailing action, as an app's would.
            back.classList.remove('icon-only');
            back.append(Object.assign(document.createElement('span'), { textContent: 'A parent page title '.repeat(6) }));
            const right = Object.assign(document.createElement('div'), { className: 'right' });
            right.append(Object.assign(document.createElement('a'), { className: 'link icon-only', textContent: '+' }));
            inner.append(right);
          }
          const box = el => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right }; };
          const label = back.querySelector('span');
          return { back: box(back), title: box(inner.querySelector('.title')), action: box(inner.querySelector('.right .link')),
                   clipped: label.scrollWidth > label.clientWidth };
        }""", frame)
        assert bar["clipped"], (frame, bar)
        assert bar["back"]["right"] <= bar["title"]["left"] + 1, (frame, bar)
        assert bar["title"]["right"] <= bar["action"]["left"] + 1, (frame, bar)
        assert width - 16 - 52 <= bar["action"]["right"] <= width - 16, (frame, bar)
        if not frame:
            assert abs((bar["title"]["left"] + bar["title"]["right"]) / 2 - width / 2) <= 1, bar
    fixture.assert_clean()
    context.close()


def check_mount_and_assets(browser, public):
    """Served at the mount without its trailing slash, the page still resolves its files and API under the mount, and
    reaches nothing outside its origin."""
    context = browser.new_context(viewport={"width": PHONE[0], "height": PHONE[1]})
    page = context.new_page()
    fixture = Fixture(page, public)
    page.goto(ORIGIN + MOUNT)
    expect(rows(page)).to_have_count(len(ITEMS))
    assert f"{MOUNT}/api/items" in fixture.requests, fixture.requests
    outside = [path for path in fixture.requests if path != MOUNT and not path.startswith(MOUNT + "/")]
    assert not outside, outside
    assets = [path for path in fixture.requests if "/assets/" in path]
    assert len(assets) == 2 and all(path.startswith(MOUNT + "/assets/") for path in assets), fixture.requests
    fixture.assert_clean()
    context.close()


def check_appearances(browser, public, screenshots):
    """Light and dark at every review size, with an item open: the theme follows the device, and nothing overflows."""
    for scheme in ("light", "dark"):
        for size in (PHONE, PHONE_LANDSCAPE, *TABLETS, DESKTOP):
            context, page, fixture = open_page(browser, public, size, scheme=scheme, touch=size[0] < 900)
            expect(rows(page)).to_have_count(len(ITEMS))
            assert page.evaluate("document.documentElement.classList.contains('dark')") == (scheme == "dark")
            overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert overflow <= 0, (size, overflow)
            name = f"{size[0]}x{size[1]}-{scheme}"
            if screenshots:
                page.screenshot(path=screenshots / f"{name}-list.png")
            rows(page).nth(0).click()
            settle(page)
            expect(detail(page)).to_be_in_viewport()
            if screenshots:
                page.screenshot(path=screenshots / f"{name}-item.png")
            fixture.assert_clean()
            context.close()


CHECKS = [check_phone, check_keyboard, check_resize, check_reload_keeps_item, check_scroll_retained, check_rapid,
          check_states, check_long_back_label, check_mount_and_assets]
# check_split runs once for each size from which the list and the item share the window.
SPLIT_SIZES = (*TABLETS, DESKTOP, PHONE_LANDSCAPE)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--public-dir", type=Path, default=ROOT / "app" / "public",
                        help="the built page to exercise (default: npm run build's app/public)")
    parser.add_argument("--browser-executable", type=Path, help="a browser build to launch instead of Playwright's own")
    parser.add_argument("--screenshots", type=Path, help="save each review size's screenshots here")
    args = parser.parse_args()
    public = args.public_dir.resolve()
    if not (public / "index.html").is_file():
        parser.error(f"{public} has no index.html: run npm run build")
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        launch = {"executable_path": str(args.browser_executable)} if args.browser_executable else {}
        browser = getattr(playwright, args.browser).launch(**launch)
        ran = 0
        try:
            for check in CHECKS:
                print(f"  {check.__name__}", flush=True)
                check(browser, public)
                ran += 1
            for size in SPLIT_SIZES:
                print(f"  check_split {size[0]}x{size[1]}", flush=True)
                check_split(browser, public, size)
                ran += 1
            print("  check_appearances", flush=True)
            check_appearances(browser, public, args.screenshots)
            ran += 1
        finally:
            browser.close()
    print(f"{args.browser}: the starter passed {ran} checks")


if __name__ == "__main__":
    sys.exit(main())
