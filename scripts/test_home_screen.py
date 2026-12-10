"""Check the Home Screen resources reachable from the launcher HTML."""
from html.parser import HTMLParser
import json
from pathlib import Path
import struct
import unittest
from urllib.parse import urljoin


PUBLIC = Path(__file__).resolve().parents[1] / "app" / "public"
BASE = "https://example.test/apps/apps/"


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = {}

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "link":
            self.links[values.get("rel")] = values


class HomeScreen(unittest.TestCase):
    def asset(self, url):
        self.assertTrue(url.startswith(BASE), url)
        return (PUBLIC / url.removeprefix(BASE)).read_bytes()

    def assert_png(self, url, size):
        data = self.asset(url)
        self.assertEqual(data[:8], b"\x89PNG\r\n\x1a\n")
        self.assertEqual(data[12:16], b"IHDR")
        self.assertEqual(struct.unpack(">II", data[16:24]), (size, size))
        self.assertEqual(data[25], 2, "expected opaque RGB artwork")

    def test_launcher_icons(self):
        links = Links()
        links.feed((PUBLIC / "index.html").read_text(encoding="utf-8"))
        touch = links.links["apple-touch-icon"]
        self.assertEqual(touch["sizes"], "180x180")
        self.assert_png(urljoin(BASE, touch["href"]), 180)
        manifest_url = urljoin(BASE, links.links["manifest"]["href"])
        manifest = json.loads(self.asset(manifest_url))
        self.assertEqual(manifest["name"], "Apps")
        self.assertEqual(manifest["display"], "standalone")
        for key in ("start_url", "scope"):
            self.assertEqual(urljoin(manifest_url, manifest[key]), BASE)
        icons = {icon["sizes"]: icon for icon in manifest["icons"]}
        for size in (192, 512):
            icon = icons[f"{size}x{size}"]
            self.assertEqual(icon["type"], "image/png")
            self.assert_png(urljoin(manifest_url, icon["src"]), size)


if __name__ == "__main__":
    unittest.main()
