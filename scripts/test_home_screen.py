"""Check the Home Screen resources reachable from the launcher HTML."""
from html.parser import HTMLParser
import json
from pathlib import Path
import struct
import subprocess
import sys
import tarfile
from tempfile import TemporaryDirectory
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


    def test_catalog_archive_keeps_the_local_ui_and_uses_tagged_icons(self):
        root = PUBLIC.parents[1]
        commit = "1" * 40
        with TemporaryDirectory() as output:
            subprocess.run([
                sys.executable, str(root / "scripts" / "package_release.py"), "apps",
                "v0.0.0-test", output, "--source-commit", commit,
            ], check=True, capture_output=True)
            with tarfile.open(Path(output) / "apps-0.0.0-test.tar.gz", "r:gz") as archive:
                built = {path.suffix: path.relative_to(PUBLIC).as_posix() for path in (PUBLIC / "assets").iterdir()}
                self.assertEqual(sorted(built), [".css", ".js"], built)
                stylesheet, module = built[".css"], built[".js"]
                for name in (stylesheet, module, "notices.txt"):
                    self.assertEqual(archive.extractfile(f"public/{name}").read(), (PUBLIC / name).read_bytes())
                page = archive.extractfile("public/index.html").read().decode("utf-8")
                release = json.loads(archive.extractfile("neocloud.json").read())
                self.assertEqual(release["version"], "0.0.0-test")
                # The bundle resolves against the mount: the module imported inline, the stylesheet held in a template.
                self.assertIn(f'<script type="module">import "./{module}";</script>', page)
                self.assertIn(f'<template id="launcher-style"><link rel="stylesheet" crossorigin href="./{stylesheet}">', page)
                self.assertNotIn(' src="./assets/', page)
                manifest = json.loads(archive.extractfile("public/manifest.json").read())
                raw = f"https://raw.githubusercontent.com/flying-dice/neocloud-apps/{commit}/app/public/icons/"
                self.assertIn(raw + "apps-180.png", page)
                self.assertEqual({icon["src"] for icon in manifest["icons"]},
                                 {raw + "apps-192.png", raw + "apps-512.png"})
                self.assertTrue(all(not member.name.endswith(".png") for member in archive.getmembers()))


if __name__ == "__main__":
    unittest.main()
