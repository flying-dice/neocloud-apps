"""Exercise the Apps desktop against a registry and iframe fixture in a real browser."""

import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from mimetypes import guess_type
from pathlib import Path
import re
import sys
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


PUBLIC = Path(__file__).resolve().parents[2] / "build" / "public"   # the Vite build (npm run build)
URL = "https://desktop.example.test/apps/apps/"
# The modelled phone: its viewport (upright), safe-area insets and the Home Screen spacing the layout promises.
PHONE_WIDTH, PHONE_HEIGHT = 390, 844
SAFE_TOP, SAFE_BOTTOM, SAFE_SIDE = 47, 34, 14
HOME_PADDING, SEARCH_GAP, ROW_GAP, PHONE_COLUMNS = 24, 12, 18, 3
REGISTRY = [
    {"key": "notes", "value": {"title": "Notes", "description": "Write ideas", "url": "/apps/notes/", "icon": "square_pencil", "color": "#f7b500"}},
    {"key": "tasks", "value": {"title": "Tasks", "description": "Finish work", "url": "/apps/tasks/", "icon": "unknown"}},
]


def has_classes(*names):
    """Match an element carrying these classes, whatever else it carries (Svelte adds its scoping class)."""
    return re.compile("".join(rf"(?=.*(?:^|\s){re.escape(name)}(?:\s|$))" for name in names))


def search_input(page):
    return page.get_by_test_id("home-search").locator("input")


def glyph(tile):
    """The Framework7 Icons glyph an app tile draws."""
    return tile.locator(".app-icon .f7-icons")


def check_mount(browser, mount, entry):
    requested = set()

    class LauncherHandler(BaseHTTPRequestHandler):
        def do_GET(self):
            path = urlsplit(self.path).path
            requested.add(path)
            if path == f"{mount}/api/apps":
                self.send_content("application/json", json.dumps(REGISTRY).encode())
                return
            if path == entry:
                file = PUBLIC / "index.html"
            elif path.startswith(f"{mount}/"):
                file = PUBLIC / path.removeprefix(f"{mount}/")
            else:
                self.send_error(404)
                return
            if file.is_file():
                self.send_content(guess_type(file)[0] or "application/octet-stream", file.read_bytes())
            else:
                self.send_error(404)

        def send_content(self, content_type, content):
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.end_headers()
            self.wfile.write(content)

        def log_message(self, format, *args):
            pass

    with ThreadingHTTPServer(("127.0.0.1", 0), LauncherHandler) as server:
        page = browser.new_page()
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            origin = f"http://127.0.0.1:{server.server_port}"
            assert_mount(page, origin, mount, entry, requested)
        finally:
            page.close()
            server.shutdown()
            thread.join()


def assert_mount(page, origin, mount, entry, requested):
    opened_url = f"{origin}{entry}?source=bookmark#home"
    page.goto(opened_url)
    expect(glyph(page.get_by_test_id("home-notes"))).to_have_attribute("data-glyph", "square_pencil")
    expect(search_input(page)).to_be_visible()
    expect(search_input(page)).to_have_accessible_name("Search apps")
    expect(page.locator(".status-bar")).to_have_count(0)
    expect(page).to_have_url(opened_url)

    built = [path.relative_to(PUBLIC).as_posix() for path in sorted((PUBLIC / "assets").glob("index-*.*"))]
    assert {Path(path).suffix for path in built} == {".css", ".js"}, built
    required = {f"{mount}/{path}" for path in (*built, "api/apps")}
    assert required <= requested, requested
    for rel, asset in (("manifest", "manifest.json"), ("apple-touch-icon", "icons/apps-180.png"),
                       ("icon", "icons/apps-192.png")):
        link = page.locator(f'link[rel="{rel}"]')
        assert link.evaluate("(link) => link.href") == f"{origin}{mount}/{asset}"
        assert page.evaluate("async (url) => (await fetch(url)).ok", f"{origin}{mount}/{asset}")
    unexpected = {path for path in requested.copy() if path not in (entry, "/favicon.ico") and
                  not path.startswith(f"{mount}/")}
    assert not unexpected, f"Requests outside {mount}: {unexpected}"


def run(browser):
    requests = {"notes": 0, "tasks": 0}
    errors = []
    external = []
    page = browser.new_page(viewport={"width": 1200, "height": 840})

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "desktop.example.test" or url.scheme != "https":
            external.append(route.request.url)
            route.abort()
            return
        if url.path == "/apps/apps/api/apps":
            route.fulfill(json=REGISTRY)
            return
        for name in requests:
            if url.path == f"/apps/{name}/":
                requests[name] += 1
                route.fulfill(content_type="text/html", body=f"<h1>{name}</h1>")
                return
        if not url.path.startswith("/apps/apps/"):
            route.fulfill(status=404)
            return
        path = PUBLIC / (url.path.removeprefix("/apps/apps/") or "index.html")
        if path.is_file():
            route.fulfill(path=path, content_type=guess_type(path)[0] or "application/octet-stream")
        else:
            route.fulfill(status=404)

    page.route("**/*", serve)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL)
    notes = page.get_by_test_id("home-notes")
    tasks = page.get_by_test_id("home-tasks")
    search = search_input(page)
    expect(glyph(notes)).to_have_attribute("data-glyph", "square_pencil")
    expect(notes).to_have_text("Notes")  # the glyph is drawn, so the tile's text is its title
    expect(glyph(notes)).to_have_css("color", "rgb(255, 255, 255)")
    expect(glyph(notes)).to_have_css("font-family", re.compile(r'^"?Framework7 Icons"?$'))  # WebKit leaves it unquoted
    expect(glyph(tasks)).to_have_attribute("data-glyph", "app")  # an unknown icon name draws the generic app glyph
    assert page.evaluate("document.fonts.check('32px \"Framework7 Icons\"', 'app')"), "the icon font is loaded"
    page.keyboard.press("Control+k")
    expect(search).to_be_focused()
    search.fill("ideas")
    expect(tasks).to_have_count(0)
    search.press("Enter")

    window = page.get_by_test_id("window-notes")
    menu = window.get_by_role("button", name="Notes: window menu")
    home = page.get_by_test_id("home-bar")
    expect(window.frame_locator("iframe").get_by_role("heading", name="notes")).to_be_visible()
    expect(menu).to_be_focused()
    expect(menu).to_have_attribute("aria-expanded", "false")
    menu.click()
    expect(page.locator(".window-popover.modal-in")).to_be_visible()
    page.keyboard.press("Escape")
    expect(menu).to_be_focused()
    expect(page.get_by_test_id("window-layout-left")).to_have_count(0)

    # Dismiss and reopen immediately. A late opening callback must never run on a destroyed popover.
    for _ in range(3):
        menu.press("Enter")
        expect(page.get_by_role("menu")).to_be_visible()
        page.keyboard.press("Escape")
        expect(menu).to_be_focused()
        expect(page.locator(".window-popover")).to_have_count(0)
    assert not errors, errors

    page.set_viewport_size({"width": 700, "height": 840})
    menu.click()
    expect(page.get_by_test_id("window-layout-left")).to_be_visible()
    page.set_viewport_size({"width": 699, "height": 840})
    expect(menu).to_be_focused()
    expect(page.get_by_test_id("window-layout-left")).to_have_count(0)
    menu.press("Enter")
    expect(page.get_by_role("menuitem", name="Home Screen")).to_be_visible()
    expect(page.get_by_test_id("window-layout-fullscreen")).to_have_count(0)
    expect(page.get_by_test_id("window-layout-left")).to_be_hidden()
    page.set_viewport_size({"width": 1200, "height": 840})
    expect(menu).to_be_focused()
    expect(page.get_by_test_id("window-layout-fullscreen")).to_have_count(0)

    # A new window floats: it is saved as one and its menu checks Window.
    assert page.evaluate('JSON.parse(localStorage.getItem("neocloud:desktop"))[0].mode') == "float"
    menu.press("Enter")
    expect(page.get_by_test_id("window-layout-float")).to_have_attribute("aria-checked", "true")
    page.get_by_role("menuitemradio", name="Split View Left").click()
    expect(window).to_have_css("left", "10px")
    page.set_viewport_size({"width": 700, "height": 840})
    expect(window).to_have_css("width", "335px")
    menu.click()
    expect(page.get_by_test_id("window-layout-left")).to_have_attribute("aria-checked", "true")
    page.set_viewport_size({"width": 699, "height": 840})
    expect(page.get_by_test_id("window-layout-left")).to_have_count(0)
    expect(window).to_have_css("width", "699px")   # edge to edge below 700
    page.set_viewport_size({"width": 1200, "height": 840})
    expect(window).to_have_css("width", "585px")
    page.reload()
    expect(window.frame_locator("iframe").get_by_role("heading", name="notes")).to_be_visible()
    expect(window).to_have_class(has_classes("window", "split", "front"))

    grabber = window.locator(".grabber").bounding_box()
    page.mouse.move(grabber["x"] + 80, grabber["y"] + grabber["height"] / 2)
    page.mouse.down()
    page.mouse.move(5, 40, steps=6)
    expect(page.get_by_test_id("snap-preview")).to_have_class(has_classes("snap-preview", "shown"))
    page.mouse.up()
    assert page.evaluate('JSON.parse(localStorage.getItem("neocloud:desktop"))[0].mode') == "top-left"

    home.press("Enter")
    expect(notes).to_be_focused()
    expect(search).to_be_visible()
    expect(search).to_have_value("")
    expect(tasks).to_be_visible()

    before = requests["notes"]
    page.set_viewport_size({"width": PHONE_WIDTH, "height": PHONE_HEIGHT})
    tasks.click()
    task_window = page.get_by_test_id("window-tasks")
    expect(task_window.frame_locator("iframe").get_by_role("heading", name="tasks")).to_be_visible()
    expect(home).to_be_hidden()
    task_window.locator(".window-menu").click()
    page.get_by_role("menuitem", name="Home Screen").click()
    notes.click()
    expect(window).to_be_visible()
    expect(task_window).to_be_hidden()
    expect(window.frame_locator("iframe").get_by_role("heading", name="notes")).to_be_visible()
    assert requests["notes"] == before, "Returning Home should keep the iframe loaded"
    menu.click()
    expect(page.get_by_role("menuitemradio")).to_have_count(0)
    page.get_by_role("menuitem", name="Home Screen").click()
    expect(notes).to_be_focused()
    notes.click()
    expect(window).to_be_visible()
    assert requests["notes"] == before
    menu.click()
    expect(page.get_by_role("menuitemradio", name="Split View Left")).to_have_count(0)
    with page.expect_event("framenavigated", predicate=lambda frame: frame.url.endswith("/apps/notes/")):
        page.get_by_role("menuitem", name="Reload").click()
    expect(window.frame_locator("iframe").get_by_role("heading", name="notes")).to_be_visible()
    assert requests["notes"] == before + 1, "Reload should navigate the iframe"
    menu.click()
    page.get_by_role("menuitem", name="Close").click()
    expect(window).to_have_count(0)
    expect(task_window).to_be_visible()
    assert not errors, errors
    assert not external, external


def check_phone(browser, appearance, screenshots):
    extra_apps = [
        ("Agents", "shield_check", "#4f6ce9"), ("Calculator", "plus_slash_minus", "#ff9500"),
        ("Containers", "cube_box", "#3c7bf0"), ("DNS", "globe", "#326ce5"),
        ("Keychain", "lock_shield", "#ad7af3"), ("Notebooks", "book_closed", "#ff618f"),
        ("Pages", "square_pencil", "#ef7e3c"), ("Processes", "speedometer", "#ff6360"),
        ("Projects", "square_grid_2x2", "#7659e9"), ("Services", "gear_alt", "#1b9aac"),
        ("Skills", "checkmark_seal", "#a32dc1"), ("Telemetry", "chart_bar_alt_fill", "#26a269"),
        ("Terminal", "terminal", "#26262d"),
    ]
    registry = REGISTRY + [
        {"key": title.lower(), "value": {"title": title, "icon": icon, "color": color, "url": "/apps/notes/"}}
        for title, icon, color in extra_apps
    ]
    page = browser.new_page(viewport={"width": PHONE_WIDTH, "height": PHONE_HEIGHT}, is_mobile=True, has_touch=True,
                            color_scheme=appearance)
    # Model a keyboard resizing the visual viewport while leaving the layout viewport unchanged.
    page.add_init_script("""
        const viewport = Object.assign(new EventTarget(), {height: innerHeight, offsetTop: 0, scale: 1});
        Object.defineProperty(window, 'visualViewport', {value: viewport});
    """)

    held = []   # the first registry request waits, to check what the Home Screen shows before it answers

    def serve(route):
        relative = urlsplit(route.request.url).path.removeprefix("/apps/apps/")
        if relative == "api/apps" and not held:
            held.append(route)
        elif relative == "api/apps":
            route.fulfill(json=registry)
        elif relative == "/apps/notes/":
            route.fulfill(content_type="text/html", body="<h1>Notes</h1>")
        else:
            path = PUBLIC / (relative or "index.html")
            if path.is_file():
                route.fulfill(path=path, content_type=guess_type(path)[0] or "application/octet-stream")
            else:
                route.fulfill(status=404)

    page.route("**/*", serve)
    page.goto(URL)
    # Before the registry answers, no search field sits alone on the wallpaper; it appears with the icons.
    expect(page.locator(".search-entry")).to_be_hidden()
    page.wait_for_timeout(300)
    expect(page.locator(".search-entry")).to_be_hidden()
    held[0].fulfill(json=registry)
    expect(page.locator(".search-entry")).to_be_visible()
    page.add_style_tag(content=f":root {{ --safe-top: {SAFE_TOP}px; --safe-bottom: {SAFE_BOTTOM}px; "
                               f"--safe-left: {SAFE_SIDE}px; --safe-right: {SAFE_SIDE}px; }}")
    page.evaluate("visualViewport.height = innerHeight")
    grid_items = page.locator("[data-app]")
    expect(grid_items).to_have_count(len(registry))
    expect(page.locator(".status-bar")).to_have_count(0)
    assert grid_items.first.bounding_box()["y"] >= SAFE_TOP
    search = search_input(page)
    field = search
    clear = page.get_by_test_id("search-clear")

    def capture(state):
        if screenshots:
            page.screenshot(path=screenshots / f"{browser.browser_type.name}-{appearance}-{state}.png",
                            animations="disabled")

    def box(target):
        result = target.bounding_box()
        assert result["width"] >= 44 and result["height"] >= 44, result
        return result

    field_box = box(field)
    expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).to_have_attribute("content", "black-translucent")
    assert abs(field_box["y"] + field_box["height"] - (PHONE_HEIGHT - SAFE_BOTTOM - SEARCH_GAP)) <= 1, "Search sits above the bottom safe area"
    assert abs(grid_items.first.bounding_box()["y"] - (SAFE_TOP + HOME_PADDING)) <= 1, "rows start at the top"
    assert abs(field_box["x"] + field_box["width"] / 2 - PHONE_WIDTH / 2) <= 1
    last = grid_items.last.bounding_box()
    assert field_box["y"] - (last["y"] + last["height"]) >= SEARCH_GAP
    rows = [grid_items.nth(i).bounding_box() for i in range(0, len(registry), PHONE_COLUMNS)]
    for previous, current in zip(rows, rows[1:]):
        assert abs(current["y"] - previous["y"] - previous["height"] - ROW_GAP) <= 1, "rows are one gap apart"
    expect(search).to_have_count(1)
    expect(clear).to_be_hidden()
    expect(field).to_have_css("border-radius", "22px")
    expect(field).to_have_css("box-shadow", "none")
    styles = field.evaluate("""(field) => {
        const style = getComputedStyle(field);
        return [style.backgroundColor, style.backgroundImage, style.borderTopStyle];
    }""")
    assert styles[0].startswith("rgb(") and styles[1:] == ["none", "solid"], styles
    expect(page.get_by_test_id("home-search").locator(".searchbar-icon")).to_be_visible()
    capture("home")
    page.set_viewport_size({"width": 375, "height": 812})
    assert grid_items.nth(2).bounding_box()["y"] == grid_items.first.bounding_box()["y"]
    grid_items.first.focus()
    page.keyboard.press("ArrowDown")
    expect(grid_items.nth(3)).to_be_focused()
    page.set_viewport_size({"width": PHONE_WIDTH, "height": PHONE_HEIGHT})
    field.tap(position={"x": 20, "y": 22})
    expect(search).to_be_focused()
    expect(search).to_have_attribute("placeholder", "Search apps")
    capture("search")
    search.fill("NOTES")
    expect(grid_items).to_have_count(1)
    expect(page.get_by_test_id("home-notes")).to_be_visible()
    assert abs(grid_items.first.bounding_box()["y"] - rows[0]["y"]) <= 1
    capture("match")
    search.fill("no matching app")
    expect(page.get_by_role("status")).to_contain_text("No apps match")
    filtered_box = box(field)
    assert all(abs(filtered_box[edge] - field_box[edge]) <= 1 for edge in field_box)
    capture("empty")
    box(clear)
    # macOS WebKit uses Option-Tab to include buttons in keyboard navigation.
    search.press("Alt+Tab" if sys.platform == "darwin" and browser.browser_type.name == "webkit" else "Tab")
    expect(clear).to_be_focused()
    clear.press("Enter")
    expect(grid_items).to_have_count(len(registry))
    expect(search).to_be_focused()
    expect(search).to_have_value("")
    search.fill("Notes")
    clear.tap()
    expect(search).to_have_value("")
    expect(search).to_be_focused()
    # An input toolbar can pan the viewport up by its entire height. Both safe edges must follow it.
    toolbar = 68
    page.evaluate(f"visualViewport.height = {PHONE_HEIGHT - toolbar}; visualViewport.offsetTop = {toolbar}; "
                  "visualViewport.dispatchEvent(new Event('scroll'))")
    assert abs(grid_items.first.bounding_box()["y"] - (toolbar + SAFE_TOP + HOME_PADDING)) <= 1, "rows follow the pan"
    toolbar_box = box(field)
    assert abs(toolbar_box["y"] + toolbar_box["height"] - (PHONE_HEIGHT - SEARCH_GAP)) <= 1, toolbar_box
    keyboard_top = 490
    page.evaluate(f"visualViewport.offsetTop = 0; visualViewport.height = {keyboard_top}; "
                  "visualViewport.dispatchEvent(new Event('resize'))")
    reduced_field_box = box(field)
    assert abs(reduced_field_box["y"] + reduced_field_box["height"] - (keyboard_top - SEARCH_GAP)) <= 1, reduced_field_box
    scroller = page.get_by_test_id("home-results")
    scroller.evaluate("(element) => element.scrollTop = element.scrollHeight")
    assert scroller.evaluate("(element) => element.scrollTop") > 0
    last = grid_items.last.bounding_box()
    assert last["y"] + last["height"] <= reduced_field_box["y"]
    capture("reduced-viewport")
    page.evaluate("visualViewport.height = innerHeight; visualViewport.dispatchEvent(new Event('resize'))")
    search.evaluate("(element) => element.blur()")
    page.keyboard.press("Meta+k")
    expect(search).to_be_focused()
    search.fill("ideas")
    result = page.get_by_test_id("home-notes")
    result.focus()
    result.press("Escape")
    expect(search).to_be_focused()
    expect(grid_items).to_have_count(len(registry))
    expect(search).to_have_value("")

    expect(page.get_by_test_id("desktop-stage")).to_have_css("overflow", "clip")
    page.get_by_test_id("home-notes").click()
    window = page.get_by_test_id("window-notes")
    expect(window.frame_locator("iframe").get_by_role("heading", name="Notes")).to_be_visible()
    window_box = window.bounding_box()
    expect(page.get_by_test_id("home-bar")).to_be_hidden()
    viewport = page.viewport_size
    assert window_box["x"] == 0 and window_box["y"] == 0, window_box
    assert window_box["width"] == viewport["width"] and window_box["height"] == viewport["height"], window_box
    frame_box = window.locator("iframe").bounding_box()
    assert frame_box["y"] >= SAFE_TOP and frame_box["y"] + frame_box["height"] == viewport["height"], frame_box
    assert page.evaluate("document.elementFromPoint(innerWidth / 2, innerHeight - 20).tagName") == "IFRAME"
    # The status bar (theme colour) and the window around the app take the colour at the top of the app.
    theme = page.locator('meta[name="theme-color"]')
    # a transparent app keeps the window's own white, or black in the dark appearance
    expect(theme).to_have_attribute("content", "rgb(0, 0, 0)" if appearance == "dark" else "rgb(255, 255, 255)")
    window.frame_locator("iframe").locator("body").evaluate("(body) => { body.style.background = 'rgb(242, 242, 247)'; }")
    window.locator(".window-menu").tap()
    page.get_by_role("menuitem", name="Home Screen").tap()
    # the Home Screen's status bar is the wallpaper's, and so is the page behind it
    expect(theme).to_have_attribute("content", "rgb(42, 31, 92)")
    expect(page.locator("html")).not_to_have_class("app-front")
    page.get_by_test_id("home-notes").click()
    expect(theme).to_have_attribute("content", "rgb(242, 242, 247)")
    expect(window.locator(".grabber")).to_have_css("background-color", "rgb(242, 242, 247)")
    expect(window).to_have_css("background-color", "rgb(242, 242, 247)")
    # the page behind the app, which iOS also paints the status bar from, is the app's colour too
    expect(page.locator("body")).to_have_css("background-color", "rgb(242, 242, 247)")
    expect(page.locator("html")).to_have_css("background-color", "rgb(242, 242, 247)")
    # reopened with the app in front, the launcher starts the status bar in its colour before the first paint
    page.add_init_script("""document.addEventListener('DOMContentLoaded', () => {
        window.initialStatus = [document.querySelector('meta[name=theme-color]').content,
                                getComputedStyle(document.body).backgroundColor]; });""")
    page.reload()
    assert page.evaluate("window.initialStatus") == ["rgb(242, 242, 247)", "rgb(242, 242, 247)"], page.evaluate("window.initialStatus")
    window = page.get_by_test_id("window-notes")
    expect(window).to_be_visible()
    window.frame_locator("iframe").locator("body").evaluate("(body) => { body.style.background = 'rgb(242, 242, 247)'; }")
    # Navigating in the app (a white reading pane after a grey list) brings the frame and status bar along.
    window.frame_locator("iframe").locator("body").evaluate("(body) => { body.style.background = 'rgb(255, 255, 255)'; }")
    window.frame_locator("iframe").locator("h1").click()
    expect(theme).to_have_attribute("content", "rgb(255, 255, 255)")
    expect(window.locator(".grabber")).to_have_css("background-color", "rgb(255, 255, 255)")
    capture("window")
    menu = window.locator(".window-menu")
    box(menu)
    expect(menu).to_have_css("color", "rgb(17, 17, 17)")
    window.frame_locator("iframe").locator("body").evaluate("(body) => body.style.background = '#192430'")
    window.frame_locator("iframe").locator("h1").click()
    expect(menu).to_have_css("color", "rgb(255, 255, 255)")
    # A light surface in a wide-gamut colour space still gets dark ink.
    window.frame_locator("iframe").locator("body").evaluate("(body) => body.style.background = 'oklch(0.97 0.01 250)'")
    window.frame_locator("iframe").locator("h1").click()
    expect(page.locator("html")).to_have_attribute("data-light-surface", "")
    expect(menu).to_have_css("color", "rgb(17, 17, 17)")

    page.set_viewport_size({"width": 834, "height": 1194})
    stage_box = page.get_by_test_id("desktop-stage").bounding_box()
    for app in ("agents", "calculator", "containers"):
        page.get_by_test_id("home-bar").tap()
        page.get_by_test_id(f"home-{app}").tap()
        opened = page.get_by_test_id(f"window-{app}")
        expect(opened.frame_locator("iframe").get_by_role("heading", name="Notes")).to_be_visible()
        bounds = opened.bounding_box()
        assert stage_box["x"] <= bounds["x"] <= stage_box["x"] + stage_box["width"] - bounds["width"], (app, bounds)
        assert stage_box["y"] <= bounds["y"] <= stage_box["y"] + stage_box["height"] - bounds["height"], (app, bounds)

    page.close()


def serve_fixture(page, loads):
    """Serve the built launcher, the fixture registry and its Notes and Tasks apps, counting the Notes loads."""

    def serve(route):
        path = urlsplit(route.request.url).path
        if path == "/apps/apps/api/apps":
            route.fulfill(json=REGISTRY)
        elif path == "/apps/notes/":
            loads["notes"] += 1
            route.fulfill(content_type="text/html", body="<h1>Notes</h1>")
        elif path == "/apps/tasks/":
            route.fulfill(content_type="text/html", body="<h1>Tasks</h1>")
        else:
            file = PUBLIC / (path.removeprefix("/apps/apps/") or "index.html")
            if file.is_file():
                route.fulfill(path=file, content_type=guess_type(file)[0] or "application/octet-stream")
            else:
                route.fulfill(status=404)

    page.route("**/*", serve)


def check_rapid_menus(browser):
    """Choosing from window menus in quick succession, with Close and reopening, raises no page error (!7 note 20000)."""
    page = browser.new_page(viewport={"width": 1200, "height": 840})
    serve_fixture(page, {"notes": 0})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL)
    window = page.get_by_test_id("window-notes")
    menu = window.locator(".window-menu")
    # From the ••• button: choose the first layout or the next, close and reopen with Escape and Enter, Reload, or Close,
    # each pressed straight after the last, with a pause between keys of 0 to 105 ms that changes each round.
    choices = (["Enter"], ["ArrowRight", "Enter"], ["Escape"], ["Escape", "Enter", "Escape"], ["ArrowUp", "ArrowUp", "Enter"],
               ["ArrowUp", "Enter"])
    for pause in range(0, 12 * 15, 15):
        for keys in choices:
            if not window.count():
                page.get_by_test_id("home-notes").click()
                expect(window).to_be_visible()
            menu.focus()
            for key in ["Enter", *keys]:
                page.keyboard.press(key)
                page.wait_for_timeout(pause % 120)
    expect(page.locator(".window-popover")).to_have_count(0)
    assert not errors, errors
    page.close()


def check_orientation(browser):
    """A phone on its side keeps the phone layout, an open app survives turning it, and tablets and desktops keep windows."""
    loads = {"notes": 0}

    def assert_phone_window(page, window, size):
        width, height = size
        box = window.bounding_box()
        assert (box["x"], box["y"], box["width"], box["height"]) == (0, 0, width, height), (size, box)
        expect(page.get_by_test_id("home-bar")).to_be_hidden()
        expect(window.locator(".resize")).to_be_hidden()
        # nothing of the launcher's covers the app's bottom edge
        assert page.evaluate("document.elementFromPoint(innerWidth / 2, innerHeight - 4).tagName") == "IFRAME", size

    landscape, portrait = (PHONE_HEIGHT, PHONE_WIDTH), (PHONE_WIDTH, PHONE_HEIGHT)
    page = browser.new_page(viewport=dict(zip(("width", "height"), landscape)), is_mobile=True, has_touch=True)
    serve_fixture(page, loads)
    page.goto(URL)
    notes = page.get_by_test_id("home-notes")
    notes.tap()
    window = page.get_by_test_id("window-notes")
    expect(window.frame_locator("iframe").get_by_role("heading", name="Notes")).to_be_visible()
    assert_phone_window(page, window, landscape)
    # Home is in the window menu, without layouts, and returns without unloading the app
    window.locator(".window-menu").tap()
    expect(page.get_by_role("menuitemradio")).to_have_count(0)
    page.get_by_role("menuitem", name="Home Screen").tap()
    expect(search_input(page)).to_be_visible()
    notes.tap()
    assert_phone_window(page, window, landscape)
    # turning the phone with the app open keeps it edge to edge and loaded, both ways
    for size in (portrait, landscape, portrait):
        page.set_viewport_size(dict(zip(("width", "height"), size)))
        expect(window).to_have_css("width", f"{size[0]}px")
        expect(window).to_have_css("height", f"{size[1]}px")
        assert_phone_window(page, window, size)
    assert loads["notes"] == 1, "turning the phone must keep the app loaded"
    page.close()

    # Touch tablets, upright and on their side, and a desktop keep floating windows with a resize corner and the Home bar.
    for width, height, touch in ((834, 1210, True), (1210, 834, True), (1032, 1376, True), (1376, 1032, True),
                                 (1280, 900, False)):
        page = browser.new_page(viewport={"width": width, "height": height}, is_mobile=touch, has_touch=touch)
        serve_fixture(page, loads)
        page.goto(URL)
        page.get_by_test_id("home-notes").click()
        window = page.get_by_test_id("window-notes")
        expect(window.frame_locator("iframe").get_by_role("heading", name="Notes")).to_be_visible()
        expect(page.get_by_test_id("home-bar")).to_be_visible()
        expect(window.locator(".resize")).to_be_visible()
        box = window.bounding_box()
        assert box["width"] < width and box["height"] < height, ((width, height), box)
        window.locator(".window-menu").click()
        expect(page.get_by_role("menuitemradio")).to_have_count(4)
        page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    parser.add_argument("--screenshots", type=Path, help="capture the phone states in this directory")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.browser).launch()
        for mount in ("/apps/apps", "/apps/apps@revision"):
            for entry in (mount, f"{mount}/"):
                check_mount(browser, mount, entry)
        check_mount(browser, "", "/")
        run(browser)
        check_rapid_menus(browser)
        check_orientation(browser)
        for appearance in ("light", "dark"):
            check_phone(browser, appearance, args.screenshots)
        print(f"Apps launcher passed in {args.browser}")
