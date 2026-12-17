"""Check the Home Screen resources reachable from the launcher HTML."""
from html.parser import HTMLParser
import json
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tarfile
from tempfile import TemporaryDirectory
import unittest
from urllib.parse import urljoin


sys.path.insert(0, str(Path(__file__).resolve().parent))
from package_release import BUILD as BUILT_PUBLIC, ICONS, ROOT, check_built_public  # noqa: E402
# app/public/ keeps the artwork and the retired kit bundle at their Git paths. Only the artwork ships, through the build.
SOURCE_PUBLIC = ROOT / "app" / "public"
ARTWORK = ("manifest.json", *ICONS)
RETIRED = ("uikit.js", "uikit-notices.txt")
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
        return (BUILT_PUBLIC / url.removeprefix(BASE)).read_bytes()

    def assert_png(self, url, size):
        data = self.asset(url)
        self.assertEqual(data[:8], b"\x89PNG\r\n\x1a\n")
        self.assertEqual(data[12:16], b"IHDR")
        self.assertEqual(struct.unpack(">II", data[16:24]), (size, size))
        self.assertEqual(data[25], 2, "expected opaque RGB artwork")

    def test_launcher_icons(self):
        links = Links()
        links.feed((BUILT_PUBLIC / "index.html").read_text(encoding="utf-8"))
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
        commit = "1" * 40
        with TemporaryDirectory() as output:
            subprocess.run([
                sys.executable, str(ROOT / "scripts" / "package_release.py"), "apps",
                "v0.0.0-test", output, "--source-commit", commit,
            ], check=True, capture_output=True)
            with tarfile.open(Path(output) / "apps-0.0.0-test.tar.gz", "r:gz") as archive:
                built = {path.suffix: path.relative_to(BUILT_PUBLIC).as_posix() for path in (BUILT_PUBLIC / "assets").iterdir()}
                self.assertEqual(sorted(built), [".css", ".js"], built)
                stylesheet, module = built[".css"], built[".js"]
                for name in (stylesheet, module, "notices.txt"):
                    self.assertEqual(archive.extractfile(f"public/{name}").read(), (BUILT_PUBLIC / name).read_bytes())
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
                # Only the Vite build ships. The retired kit bundle is in no member, by name or bytes.
                files = {member.name: archive.extractfile(member).read() for member in archive.getmembers() if member.isfile()}
                self.assertEqual({name for name in files if name.startswith("public/")},
                                 {"public/" + name for name in ("index.html", "notices.txt", "manifest.json", stylesheet, module)})
                retired = {name: (SOURCE_PUBLIC / name).read_bytes() for name in RETIRED}
                for name, data in files.items():
                    self.assertNotIn(Path(name).name, retired, name)
                    self.assertNotIn(data, retired.values(), name)

    def test_packaging_ships_only_the_build(self):
        check_built_public(BUILT_PUBLIC)
        for stray in ("uikit.js", "assets/uikit.js"):
            with self.subTest(stray=stray), TemporaryDirectory() as scratch:
                public = Path(scratch) / "public"
                shutil.copytree(BUILT_PUBLIC, public)
                (public / stray).write_bytes((SOURCE_PUBLIC / "uikit.js").read_bytes())
                with self.assertRaisesRegex(ValueError, "did not write|expected one built"):
                    check_built_public(public)

    def test_build_copies_only_the_artwork_and_leaves_the_checkout_clean(self):
        git = lambda *args: subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True, text=True).stdout  # noqa: E731
        self.assertEqual(sorted(git("ls-files", "app/public").split()),
                         sorted(f"app/public/{name}" for name in (*ARTWORK, *RETIRED)))
        self.assertEqual(git("status", "--porcelain", "--untracked-files=all", "--", "app/public", "build"), "")
        git("check-ignore", "--quiet", BUILT_PUBLIC.relative_to(ROOT).as_posix() + "/index.html")
        for name in ARTWORK:
            self.assertEqual((BUILT_PUBLIC / name).read_bytes(), (SOURCE_PUBLIC / name).read_bytes(), name)
        for name in RETIRED:
            self.assertFalse((BUILT_PUBLIC / name).exists(), name)


if __name__ == "__main__":
    unittest.main()
