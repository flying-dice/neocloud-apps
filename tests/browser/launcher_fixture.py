"""The launcher's browser fixture: the built page, a registry of fixture apps, and helpers the checks share."""

from collections import Counter
from mimetypes import guess_type
from pathlib import Path
import re
from urllib.parse import urlsplit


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


class Fixture:
    """Serve the built launcher at URL, the registry, and each fixture app as a page with its name as the heading.

    Only Notes opts into the shared iOS toolbar. Tasks keeps its separate bar.
    Counts each app's loads, records page errors, and aborts and records any request that leaves the fixture origin.
    With hold_registry, the first registry request waits until release_registry()."""

    def __init__(self, page, registry=REGISTRY, hold_registry=False):
        self.registry = registry
        self.loads = Counter()
        self.errors = []
        self.external = []
        self.hold_next = hold_registry
        self.held_route = None
        page.route("**/*", self.serve)
        page.on("pageerror", lambda error: self.errors.append(str(error)))

    def serve(self, route):
        url = urlsplit(route.request.url)
        app = re.fullmatch(r"/apps/(\w+)/", url.path)
        if (url.scheme, url.netloc) != ("https", "desktop.example.test"):
            self.external.append(route.request.url)
            route.abort()
        elif url.path == "/apps/apps/api/apps":
            if self.hold_next:
                self.hold_next = False
                self.held_route = route
            else:
                route.fulfill(json=self.registry)
        elif app and app[1] != "apps":
            self.loads[app[1]] += 1
            theme = """<style>
                html { --nc-frame-version: 1 }
                html.ios[data-nc-frame=phone] { --nc-menu: 52px }
                h1 { padding-top: 44px }
                button { position: absolute; top: 0; right: calc(16px + var(--nc-menu)); width: 44px; height: 44px }
            </style><button onclick="this.textContent='Done'">Add</button>""" if app[1] == "notes" else ""
            route.fulfill(content_type="text/html", body=f'<html class="ios">{theme}<h1>{app[1]}</h1></html>')
        elif url.path.startswith("/apps/apps/"):
            file = PUBLIC / (url.path.removeprefix("/apps/apps/") or "index.html")
            if file.is_file():
                route.fulfill(path=file, content_type=guess_type(file)[0] or "application/octet-stream")
            else:
                route.fulfill(status=404)
        else:
            route.fulfill(status=404)

    def release_registry(self):
        """Answer the held registry request. Later requests, after a reload, are answered at once."""
        self.held_route.fulfill(json=self.registry)


def has_classes(*names):
    """Match an element carrying these classes, whatever else it carries (Svelte adds its scoping class)."""
    return re.compile("".join(rf"(?=.*(?:^|\s){re.escape(name)}(?:\s|$))" for name in names))


def search_input(page):
    return page.get_by_test_id("home-search").locator("input")


def glyph(tile):
    """The Framework7 Icons glyph an app tile draws."""
    return tile.locator(".app-icon .f7-icons")
