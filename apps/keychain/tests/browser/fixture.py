"""Serve sealed Keychain assets beneath the installed app mount, and the fixture credential provider."""

from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from threading import Event, Lock, Thread
from urllib.parse import urlsplit

MOUNT = "/apps/keychain"
HEALTH = f"{MOUNT}/api/health"
UNAVAILABLE = {
    "status": "ok",
    "readiness": "partial",
    "credential_access": False,
    "reason": "An operator-installed host credential adapter and owner authorization are required.",
}


@contextmanager
def serve(public_dir, mount=MOUNT, api=None):
    """Serve the public files at the mount. With `api`, its `reply` answers the app's API; otherwise the API is absent."""

    class Handler(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            return super().translate_path(path.removeprefix(mount))

        def log_message(self, *_):
            pass

        def dispatch(self):
            path = urlsplit(self.path).path
            if api is not None and path.startswith(f"{mount}/api/"):
                length = int(self.headers.get("Content-Length") or 0)
                try:
                    body = json.loads(self.rfile.read(length)) if length else None
                except ValueError:
                    body = None
                status, result = api.reply(self.command, path.removeprefix(mount), self.headers.get("Authorization"), body)
                encoded = json.dumps(result).encode("utf-8")
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(encoded)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                try:
                    self.wfile.write(encoded)
                except (BrokenPipeError, ConnectionResetError):
                    pass
                return
            if self.command != "GET":
                return self.send_error(404)
            if path in (mount, f"{mount}/"):
                self.path = f"{mount}/index.html"
                return super().do_GET()
            if path.startswith(f"{mount}/") and not path.startswith(f"{mount}/api/"):
                return super().do_GET()
            self.send_error(404)

        do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = dispatch

    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=public_dir)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}{mount}"
        finally:
            server.shutdown()
            thread.join()


def item(service, account):
    """An item as the window sees it: what the password is for and whose it is, never the password (decision 003)."""
    return {"service": service, "account": account}


# The approved Keychain card: six items, three for each of two accounts. Every password is an obviously fake sample.
DESIGN_ITEMS = (
    item("assets.example.test", "maya@example.test"),
    item("build.example.test", "ops@example.test"),
    item("console.example.test", "ops@example.test"),
    item("git.example.test", "maya@example.test"),
    item("metrics.example.test", "ops@example.test"),
    item("vault.example.test", "maya@example.test"),
)
CAPABILITIES = ("list", "reveal", "add", "delete")
CAPABLE = {"status": "ok", "readiness": "ready", "credential_access": True, "capabilities": list(CAPABILITIES)}


def fake_password(record):
    return f"fake-{record['service'].split('.')[0]}-0002"


class FixtureKeychain:
    """A fixture credential provider that lists, reveals, adds and deletes (NEOC-616 blocks the real one).

    The list never carries a password; only a reveal of one item returns one, and only when the window asks.
    `hold_reveals()` keeps reveal answers waiting until `release()`, to show the asking state and stale answers.
    """

    def __init__(self, items=DESIGN_ITEMS, capabilities=CAPABILITIES):
        self.lock = Lock()
        self.items = [dict(record) for record in items]
        self.secrets = {(record["service"], record["account"]): fake_password(record) for record in self.items}
        # A password the machine's keychain holds without a listed item, for adopting it (story 007).
        self.unlisted = {("wiki.example.test", "maya@example.test"): "fake-wiki-0002"}
        self.capabilities = list(capabilities)
        self.requests = []
        self.gate = Event()
        self.gate.set()

    def hold_reveals(self):
        self.gate.clear()

    def release(self):
        self.gate.set()

    def listing(self):
        return {"items": sorted(self.items, key=lambda record: (record["service"].lower(), record["account"].lower()))}

    def reply(self, method, path, authorization, body=None):
        with self.lock:
            self.requests.append((method, path, authorization))
        if (method, path) == ("GET", "/api/health"):
            return 200, {**CAPABLE, "capabilities": self.capabilities}
        if (method, path) == ("GET", "/api/items"):
            with self.lock:
                return 200, self.listing()
        if method != "POST" or not isinstance(body, dict):
            return 404, {"error": "There is no such operation."}
        service, account = (str(body.get(name, "")).strip() for name in ("service", "account"))
        if path == "/api/items/reveal" and "reveal" in self.capabilities:
            self.gate.wait(10)
            with self.lock:
                secret = self.secrets.get((service, account))
            if secret is None:
                return 404, {"error": "The keychain no longer has this item. Delete it here, then add it again if you still need it."}
            return 200, {"password": secret}
        with self.lock:
            if path == "/api/items" and "add" in self.capabilities:
                return self.add(service, account, body.get("password", ""))
            if path == "/api/items/remove" and "delete" in self.capabilities:
                if (service, account) not in self.secrets:
                    return 404, {"error": "The keychain no longer has this item."}
                self.items = [record for record in self.items if (record["service"], record["account"]) != (service, account)]
                del self.secrets[(service, account)]
                return 200, self.listing()
        return 404, {"error": "There is no such operation."}

    def add(self, service, account, password):
        if not service or not account:
            return 422, {"error": "Say what the password is for and whose it is."}
        if (service, account) in self.secrets:
            return 409, {"error": "This item is here already."}
        held = self.unlisted.pop((service, account), None)
        if held is not None and password:
            self.unlisted[(service, account)] = held
            return 409, {"error": "The keychain already has a password for this service and account. Leave the password empty to list it here."}
        if held is None and not password:
            return 422, {"error": "The keychain has no password for this service and account. Type one to keep it."}
        self.secrets[(service, account)] = held if held is not None else password
        self.items.append(item(service, account))
        return 200, self.listing()
