"""Exercise the Apps desktop against a registry and iframe fixture in a real browser."""

import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from mimetypes import guess_type
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


PUBLIC = Path(__file__).resolve().parents[2] / "app" / "public"
URL = "https://desktop.example.test/apps/apps/"
REGISTRY = [
    {"key": "notes", "value": {"title": "Notes", "description": "Write ideas", "url": "/apps/notes/", "icon": "square_pencil", "color": "#f7b500"}},
    {"key": "tasks", "value": {"title": "Tasks", "description": "Finish work", "url": "/apps/tasks/", "icon": "unknown"}},
]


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
    expect(page.get_by_test_id("home-notes").locator("ui-image-view svg")).to_have_count(1)
    expect(page.get_by_test_id("search-open")).to_be_visible()
    expect(page.locator(".status-bar")).to_have_count(0)
    expect(page).to_have_url(opened_url)

    required = {f"{mount}/{path}" for path in ("desktop.css", "desktop.js", "uikit.js", "api/apps")}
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
    search = page.get_by_role("textbox", name="Search apps")
    expect(notes.locator("ui-image-view svg")).to_have_count(1)
    expect(notes.locator("ui-image-view svg")).to_have_css("color", "rgb(0, 0, 0)")
    expect(tasks.locator('[image="app"] svg')).to_have_count(1)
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
    expect(page.locator("ui-popover")).to_have_attribute("presented", "")
    page.keyboard.press("Escape")
    expect(menu).to_be_focused()

    menu.click()
    page.get_by_role("menuitemradio", name="Split View Left").click()
    expect(window).to_have_css("left", "10px")
    page.reload()
    expect(window.frame_locator("iframe").get_by_role("heading", name="notes")).to_be_visible()
    expect(window).to_have_class("window split front")

    grabber = window.locator(".grabber").bounding_box()
    page.mouse.move(grabber["x"] + 80, grabber["y"] + grabber["height"] / 2)
    page.mouse.down()
    page.mouse.move(5, 40, steps=6)
    expect(page.get_by_test_id("snap-preview")).to_have_class("snap-preview shown")
    expect(page.get_by_test_id("snap-preview")).to_have_css("outline-style", "solid")
    page.mouse.up()
    assert page.evaluate('JSON.parse(localStorage.getItem("neocloud:desktop"))[0].mode') == "top-left"

    home.press("Enter")
    expect(notes).to_be_focused()
    expect(page.get_by_test_id("search-open")).to_be_visible()
    expect(search).to_have_count(0)
    expect(tasks).to_be_visible()

    before = requests["notes"]
    page.set_viewport_size({"width": 390, "height": 844})
    tasks.click()
    task_window = page.get_by_test_id("window-tasks")
    expect(task_window.frame_locator("iframe").get_by_role("heading", name="tasks")).to_be_visible()
    home.click()
    notes.click()
    expect(window).to_be_visible()
    expect(task_window).to_be_hidden()
    expect(window.frame_locator("iframe").get_by_role("heading", name="notes")).to_be_visible()
    assert requests["notes"] == before, "Returning Home should keep the iframe loaded"
    menu.click()
    expect(page.get_by_role("menuitemradio", name="Full Screen")).to_have_attribute("aria-checked", "true")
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


def assert_flat_surface(target):
    styles = target.evaluate("""(element) => {
        const style = getComputedStyle(element);
        const backdrop = style.getPropertyValue("backdrop-filter") || style.getPropertyValue("-webkit-backdrop-filter");
        return [style.backgroundColor, style.backgroundImage, backdrop || "none", style.boxShadow];
    }""")
    assert styles[0].startswith("rgb(") and styles[1:] == ["none", "none", "none"], styles


def check_phone(browser, appearance, screenshots, *, tablet=False):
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
    width, height = (820, 1180) if tablet else (390, 844)
    page = browser.new_page(viewport={"width": width, "height": height}, is_mobile=True, has_touch=True,
                            color_scheme=appearance)
    # Model a keyboard resizing the visual viewport while leaving the layout viewport unchanged.
    page.add_init_script("""
        const viewport = Object.assign(new EventTarget(), {height: innerHeight, offsetTop: 0, scale: 1});
        Object.defineProperty(window, 'visualViewport', {value: viewport});
    """)

    def serve(route):
        relative = urlsplit(route.request.url).path.removeprefix("/apps/apps/")
        if relative == "api/apps":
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
    page.add_style_tag(content=":root { --safe-top: 47px; --safe-bottom: 34px; --safe-left: 14px; --safe-right: 14px; }")
    page.evaluate("visualViewport.height = innerHeight")
    grid_items = page.locator("[data-app]")
    expect(grid_items).to_have_count(15)
    expect(page.locator(".status-bar")).to_have_count(0)
    assert grid_items.first.bounding_box()["y"] >= 47
    assert_flat_surface(page.locator("#app"))
    for app, glyph in (("notes", "rgb(0, 0, 0)"), ("terminal", "rgb(255, 255, 255)")):
        icon = page.get_by_test_id(f"home-{app}").locator(".app-icon")
        assert_flat_surface(icon)
        expect(icon.locator("svg")).to_have_css("color", glyph)
    trigger = page.get_by_test_id("search-open")
    search = page.get_by_role("textbox", name="Search apps")
    clear = page.get_by_test_id("search-clear")
    cancel = page.get_by_test_id("search-cancel")

    def capture(state):
        if screenshots:
            device = "tablet" if tablet else "phone"
            page.screenshot(path=screenshots / f"{browser.browser_type.name}-{device}-{appearance}-{state}.png",
                            animations="disabled")

    def box(target):
        result = target.bounding_box()
        assert result["width"] >= 44 and result["height"] >= 44, result
        return result

    trigger_box = box(trigger)
    assert trigger_box["y"] + trigger_box["height"] <= height - 34
    assert abs(trigger_box["x"] + trigger_box["width"] / 2 - width / 2) <= 1
    if tablet:
        last_tile = grid_items.last.bounding_box()
        assert 0 < trigger_box["y"] - (last_tile["y"] + last_tile["height"]) <= 48
        assert abs(trigger_box["x"] - grid_items.first.bounding_box()["x"]) <= 1
    assert_flat_surface(trigger)
    expect(search).to_have_count(0)
    capture("home")
    grid_items.first.focus()
    grid_items.first.press("ArrowDown")
    expect(grid_items.nth(5 if tablet else 3)).to_be_focused()
    trigger.tap()
    expect(search).to_be_focused()
    expect(search).to_have_attribute("placeholder", "Search apps")
    field_box = box(page.get_by_test_id("home-search"))
    cancel_box = box(cancel)
    assert field_box["x"] >= 14 and cancel_box["x"] + cancel_box["width"] <= width - 14
    assert_flat_surface(page.get_by_test_id("home-search"))
    assert_flat_surface(cancel)
    expect(page.get_by_test_id("home-search")).to_have_css("border-radius", "6px")
    capture("search")
    search.fill("NOTES")
    expect(grid_items).to_have_count(1)
    expect(page.get_by_test_id("home-notes")).to_be_visible()
    capture("match")
    search.fill("no matching app")
    expect(page.get_by_role("status")).to_contain_text("No apps match")
    assert box(page.get_by_test_id("home-search")) == field_box
    assert box(cancel) == cancel_box
    capture("empty")
    box(clear)
    search.press("Tab")
    expect(clear).to_be_focused()
    clear.press("Enter")
    expect(grid_items).to_have_count(15)
    expect(search).to_be_focused()
    expect(search).to_have_value("")
    search.fill("Notes")
    clear.tap()
    expect(search).to_have_value("")
    expect(search).to_be_focused()
    keyboard_top = 305 if tablet else 490
    page.evaluate("""(top) => {
        visualViewport.height = top;
        visualViewport.dispatchEvent(new Event('resize'));
    }""", keyboard_top)
    field = box(page.get_by_test_id("home-search"))
    assert field["y"] + field["height"] <= keyboard_top, field
    scroller = page.get_by_test_id("home-results")
    scroller.evaluate("(element) => element.scrollTop = element.scrollHeight")
    assert scroller.evaluate("(element) => element.scrollTop") > 0
    last = grid_items.last.bounding_box()
    assert last["y"] + last["height"] <= field["y"]
    capture("reduced-viewport")
    cancel.tap()
    expect(trigger).to_be_focused()
    expect(search).to_have_count(0)
    page.keyboard.press("Meta+k")
    expect(search).to_be_focused()
    search.fill("ideas")
    result = page.get_by_test_id("home-notes")
    result.focus()
    result.press("Escape")
    expect(trigger).to_be_focused()
    expect(grid_items).to_have_count(15)

    expect(page.get_by_test_id("desktop-stage")).to_have_css("overflow", "clip")
    page.get_by_test_id("home-notes").click()
    window = page.get_by_test_id("window-notes")
    expect(window.frame_locator("iframe").get_by_role("heading", name="Notes")).to_be_visible()
    window_box = window.bounding_box()
    home_box = box(page.get_by_test_id("home-bar"))
    assert window_box["y"] >= 47 and (tablet or window_box["y"] < 75), window_box
    assert window_box["x"] >= 14 and window_box["x"] + window_box["width"] <= width - 14
    assert window_box["y"] + window_box["height"] <= home_box["y"]
    assert home_box["y"] + home_box["height"] <= height - 34
    assert_flat_surface(window)
    assert_flat_surface(window.locator(".grabber"))
    capture("window")
    window_menu = window.get_by_role("button", name="Notes: window menu")
    box(window_menu)
    window_menu.tap()
    popover = page.locator("ui-popover")
    expect(popover.locator('[part="popover"]')).to_have_css("filter", "none")
    assert_flat_surface(popover.locator(".desk-menu"))
    capture("menu")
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
        for appearance in ("light", "dark"):
            check_phone(browser, appearance, args.screenshots)
            check_phone(browser, appearance, args.screenshots, tablet=True)
        print(f"Apps launcher passed in {args.browser}")
