"""The release carries the built window: one Vite bundle with Framework7, the icon font and the notices, under the page's
own Content Security Policy.

Run `npm run build` first; the build writes app/public.
"""

import base64
import hashlib
import json
from pathlib import Path
import re
import tarfile
import tempfile
import unittest

from scripts.package_release import package


def installed_copies(app):
    """Every installed package copy as {(name, version): licence}, read from the packages' own package.json files in the
    workspace's node_modules (Bun's store included), never from a lock file."""
    root = next(d for d in (app, *app.parents)
                if (d / "package.json").is_file() and "workspaces" in json.loads((d / "package.json").read_text()))
    manifests = [*root.glob("node_modules/*/package.json"), *root.glob("node_modules/@*/*/package.json"),
                 *root.glob("node_modules/.bun/*/node_modules/*/package.json"),
                 *root.glob("node_modules/.bun/*/node_modules/@*/*/package.json")]
    copies = {}
    for manifest in manifests:
        data = json.loads(manifest.read_text())
        copies[(data["name"], data["version"])] = data.get("license")
    return copies


ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "app"


@unittest.skipUnless((APP / "public/index.html").exists(), "run `npm run build` to assemble app/public")
class Framework7PackageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        """Packages the release once and reads its page, bundle, stylesheet and notices for every test."""
        with tempfile.TemporaryDirectory() as output:
            with tarfile.open(package(APP, "v0.0.0-test", Path(output))) as archive:
                cls.names = archive.getnames()
                cls.scripts = [name for name in cls.names if re.fullmatch(r"public/assets/[^/]+\.js", name)]
                cls.styles = [name for name in cls.names if re.fullmatch(r"public/assets/[^/]+\.css", name)]
                files = [member for member in archive.getmembers() if member.isfile()]
                cls.contents = {member.name: archive.extractfile(member).read() for member in files}
        cls.html = cls.contents["public/index.html"].decode()
        cls.js = cls.contents[cls.scripts[0]] if cls.scripts else b""
        cls.css = cls.contents[cls.styles[0]] if cls.styles else b""
        cls.notices = cls.contents["public/notices.txt"].decode()

    def test_one_bundle_within_the_source_deployment_limits(self):
        self.assertEqual((len(self.scripts), len(self.styles)), (1, 1), self.names)
        self.assertEqual(self.js, (APP / self.scripts[0]).read_bytes())
        # The source-deployment path accepts 8 MiB of UTF-8 modules and public files.
        self.assertLessEqual(sum(len(data) for data in self.contents.values()), 8 * 1024 * 1024)
        for name, data in self.contents.items():
            with self.subTest(name=name):
                data.decode("utf-8")

    def test_same_origin_under_the_page_policy(self):
        # The window loads its bundle relative to its mount and nothing from elsewhere, under the page's own policy,
        # which allows its two inline scripts by hash and nothing foreign.
        self.assertNotRegex(self.html, r'(?:src|href)="(?:https?:)?//')
        self.assertNotRegex(self.js, rb"https?://(?:cdn|fonts|unpkg|cdnjs)\b")
        self.assertNotIn(b"eval(", self.js)
        self.assertIn('<template id="telemetry-assets">', self.html)
        policy = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)">', self.html).group(1)
        inline = re.findall(r"<script>([\s\S]*?)</script>", self.html)
        self.assertEqual(len(inline), 2)
        hashes = " ".join("'sha256-" + base64.b64encode(hashlib.sha256(code.encode()).digest()).decode() + "'"
                          for code in inline)
        self.assertEqual(policy, f"default-src 'self'; script-src 'self' {hashes}; img-src 'self' data:; "
                         "style-src 'self' 'unsafe-inline'; font-src 'self' data:; form-action 'self'; object-src 'none'; "
                         "base-uri 'none'")

    def test_framework7_styles_replace_the_kit(self):
        # Framework7's iOS theme and the modules Telemetry uses, and the product's own classes
        for selector in (b".ios", b".navbar", b".list", b".menu-list", b".searchbar", b".dialog", b".toast", b".preloader",
                         b".skeleton-text", b".item-input", b".tl-workspace", b".tl-rows", b".tl-steps"):
            self.assertIn(selector, self.css)
        for retired in (b"uikit-lit", b"ui-window", b"ui-image-view", b"--ui-", b"--fleet-", b"Geist", b"JetBrains",
                        b"phosphor"):
            self.assertNotIn(retired, self.js + self.css, retired)

    def test_icon_font_inlined_once(self):
        # The Framework7 Icons font ships once, as its woff2, inlined into the stylesheet.
        fonts = [base64.b64decode(data, validate=True)
                 for data in re.findall(rb"data:font/woff2;base64,([A-Za-z0-9+/=]+)", self.css)]
        self.assertEqual(len(fonts), 1)
        self.assertEqual(fonts[0],
                         (ROOT / "node_modules/framework7-icons/fonts/Framework7Icons-Regular.woff2").read_bytes())

    def test_notices_match_the_installed_packages(self):
        # Every package whose code ships, each copy with its own version and the licence its installed package.json declares:
        # dom7's nested ssr-window 4.0.2 beside the root ssr-window 5.0.1 that Framework7 itself uses.
        listed = re.findall(r"^(\S+) (\d+\.\d+\.\d+) \((\w[\w.-]*)\)$", self.notices, re.M)
        shipped = {(name, version) for name, version, _ in listed}
        for expected in (("framework7", "9.4.0"), ("framework7-svelte", "9.4.0"), ("framework7-icons", "5.0.5"),
                         ("svelte", "5.59.2"), ("dom7", "4.0.6"), ("ssr-window", "4.0.2"), ("ssr-window", "5.0.1")):
            self.assertIn(expected, shipped)
        copies = installed_copies(ROOT)
        for name, version, licence in listed:
            with self.subTest(package=name, version=version):
                self.assertEqual(copies.get((name, version)), licence)


if __name__ == "__main__":
    unittest.main()
