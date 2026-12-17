"""Serve the extracted Services assets at NeoCloud's app mount."""

from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import re
from threading import Lock, Thread
from urllib.parse import unquote, urlsplit

MOUNT = "/apps/services"


@contextmanager
def serve(public_dir, api):
    class Handler(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            return super().translate_path(path.removeprefix(MOUNT))

        def log_message(self, *_):
            pass

        def dispatch(self):
            path = urlsplit(self.path).path
            if self.command == "GET" and path in (MOUNT, f"{MOUNT}/"):
                # The installed app serves both forms directly.
                self.path = f"{MOUNT}/index.html"
                return super().do_GET()
            if path.startswith(f"{MOUNT}/api/"):
                length = int(self.headers.get("Content-Length") or 0)
                body = json.loads(self.rfile.read(length)) if length else None
                status, result = api.reply(self.command, path.removeprefix(MOUNT), self.headers.get("Authorization"), body)
                body = json.dumps(result).encode("utf-8")
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                try:
                    self.wfile.write(body)
                except (BrokenPipeError, ConnectionResetError):
                    pass
                return
            if self.command == "GET" and path.startswith(f"{MOUNT}/"):
                return super().do_GET()
            self.send_error(404)

        do_GET = do_POST = do_PUT = do_PATCH = do_DELETE = dispatch

    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=public_dir)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}{MOUNT}"
        finally:
            server.shutdown()
            thread.join()


MANAGER_REASON = "The systemd manager has not booted."


def unit(name, description, *, active, sub, enabled, pid=0):
    return {
        "unit": name, "ok": True, "description": description, "load": "loaded",
        "active": active, "sub": sub, "enabled": enabled, "main_pid": pid,
    }


RUNNING = unit("svc2.service", "Background indexing", active="active", sub="running", enabled="enabled", pid=247)
STARTING = unit("svc10.service", "Boot monitor", active="activating", sub="start-pre", enabled="static")
STOPPED = unit("idle.service", "", active="inactive", sub="dead", enabled="disabled")
FAILED = unit("failed.service", "Scheduled reporting", active="failed", sub="failed", enabled="enabled")
UNREADABLE = {"unit": "gone.service", "ok": False, "load": "not-found", "error": "the unit is not-found"}


def managed(name, description, *, active, sub, enabled, detail, policy, program, arguments, user, symbol, pid=0):
    """A reading from a provider that can also start, stop and configure services (the approved design's data)."""
    return dict(unit(name, description, active=active, sub=sub, enabled=enabled, pid=pid), detail=detail,
                restart_policy=policy, program=program, arguments=arguments, working_directory="/srv/atlas",
                environment=[], user=user, defined_in=f"{name}.service", symbol=symbol)


# The approved Services card: six services, three running, one failed, five starting automatically.
DESIGN_SERVICES = (
    managed("archive-sync", "Copies nightly backups to cold storage.", active="inactive", sub="dead", enabled="enabled",
            detail="Last finished at 02:02", policy="never", program="/opt/atlas/archive-sync", arguments=["--nightly"], user="backup", symbol="archivebox"),
    managed("atlas-gateway", "Routes traffic to workspace apps.", active="active", sub="running", enabled="enabled", pid=812,
            detail="Active for 6 hours", policy="always", program="/opt/atlas/gateway", arguments=["--port", "8443"], user="workspace", symbol="point.3.connected.trianglepath.dotted"),
    managed("disk-watch", "Checks storage health and free space.", active="active", sub="running", enabled="enabled", pid=233,
            detail="Active for 2 days", policy="on-failure", program="/opt/atlas/disk-watch", arguments=[], user="root", symbol="externaldrive"),
    managed("index-worker", "Refreshes the workspace search index.", active="failed", sub="failed", enabled="enabled",
            detail="Exited with code 1 at 09:34", policy="on-failure", program="/opt/atlas/index-worker",
            arguments=["--every", "60"], user="workspace", symbol="magnifyingglass"),
    managed("mail-queue", "Delivers outbound notifications.", active="active", sub="running", enabled="enabled", pid=901,
            detail="Active for 6 hours", policy="on-failure", program="/opt/atlas/mail-queue", arguments=[], user="mail", symbol="envelope"),
    managed("preview-server", "Serves local previews on request.", active="inactive", sub="dead", enabled="manual",
            detail="Stopped at 08:12", policy="never", program="/opt/atlas/preview", arguments=["--local"], user="workspace", symbol="macwindow"),
)
ACTIONS = {
    "start": dict(active="active", sub="running", main_pid=4242, detail="Active for a few seconds"),
    "stop": dict(active="inactive", sub="dead", main_pid=0, detail="Stopped just now"),
    "restart": dict(active="active", sub="running", main_pid=4243, detail="Restarted just now"),
}


class ScopedServices:
    """Device-independent fixture for the qualified Services app API."""

    def __init__(self, *, rows=None, capabilities=()):
        self.lock = Lock()
        self.rows = [dict(row) for row in rows] if rows else [STARTING, UNREADABLE, RUNNING, STOPPED, FAILED]
        self.capabilities = list(capabilities)
        self.available = True
        self.requests = []

    def configure(self, *, available=True, rows=None):
        with self.lock:
            self.available = available
            if rows is not None:
                self.rows = list(rows)

    def reply(self, method, path, authorization, body=None):
        with self.lock:
            self.requests.append((method, path, authorization))
            if (method, path) == ("GET", "/api/health"):
                return 200, {"status": "ok"}
            if self.capabilities and method in ("POST", "PATCH"):
                return self.change(method, path, body)
            if method != "GET":
                return 404, {"error": "Not found."}

            match = re.fullmatch(r"/api/services/([^/]+)", path)
            service = None
            if match:
                name = unquote(match[1])
                service = next((row for row in self.rows if row["unit"] == name), None)
                if service is None:
                    return 403, {"error": "service-not-approved"}
            elif path != "/api/services":
                return 404, {"error": "Not found."}

            if not self.available:
                return 503, {
                    "status": "unavailable", "code": "service-provider-unavailable",
                    "provider_error": "service-manager-unavailable", "error": MANAGER_REASON,
                }
            if service is not None:
                return 200, service
            manager = {"kind": "systemd", "available": True, "reason": None}
            if self.capabilities:
                manager["capabilities"] = self.capabilities
            return 200, {
                "manager": manager,
                "services": self.rows,
                "failed": sum(not row["ok"] for row in self.rows),
            }

    def change(self, method, path, body):
        """The fixture provider's service changes: start, stop and restart, and the editable settings."""
        match = re.fullmatch(r"/api/services/([^/]+)(?:/(start|stop|restart))?", path)
        row = match and next((row for row in self.rows if row["unit"] == unquote(match[1])), None)
        if row is None:
            return 404, {"error": "Not found."}
        if method == "POST" and match[2] and "control" in self.capabilities:
            row.update(ACTIONS[match[2]])
            return 200, row
        settings = {"enabled", "restart_policy", "description"}
        if method == "PATCH" and not match[2] and "configure" in self.capabilities and isinstance(body, dict) \
                and body and set(body) <= settings:
            row.update(body)
            return 200, row
        return 422, {"error": "The service manager did not accept that change."}
