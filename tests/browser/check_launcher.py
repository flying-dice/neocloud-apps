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
    expect(page.get_by_test_id("status-bar")).to_have_css("display", "flex")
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
    expect(notes.locator("ui-image-view svg")).to_have_css("color", "rgb(255, 255, 255)")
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
    page.mouse.up()
    assert page.evaluate('JSON.parse(localStorage.getItem("neocloud:desktop"))[0].mode') == "top-left"

    home.click()
    search.focus()
    search.press("Escape")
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


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = getattr(playwright, args.browser).launch()
        for mount in ("/apps/apps", "/apps/apps@revision"):
            for entry in (mount, f"{mount}/"):
                check_mount(browser, mount, entry)
        check_mount(browser, "", "/")
        run(browser)
        print(f"Apps launcher passed in {args.browser}")
