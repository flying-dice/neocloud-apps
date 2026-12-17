"""The release carries the built window: the Vite bundle with Framework7, its icon font, the notices and the CSP.

Run `npm run build` first; the build writes app/public.
"""

import base64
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
    def test_release_contains_framework7_icons_notices_and_policy(self):
        with tempfile.TemporaryDirectory() as output:
            with tarfile.open(package(APP, "v0.0.0-test", Path(output))) as archive:
                names = archive.getnames()
                scripts = [name for name in names if re.fullmatch(r"public/assets/[^/]+\.js", name)]
                styles = [name for name in names if re.fullmatch(r"public/assets/[^/]+\.css", name)]
                self.assertEqual((len(scripts), len(styles)), (1, 1), names)
                html = archive.extractfile("public/index.html").read().decode()
                js = archive.extractfile(scripts[0]).read()
                css = archive.extractfile(styles[0]).read()
                notices = archive.extractfile("public/notices.txt").read().decode()
                self.assertEqual(js, (APP / scripts[0]).read_bytes())
                # The source-deployment path accepts 8 MiB of UTF-8 modules and public files.
                files = [f for f in archive.getmembers() if f.isfile()]
                self.assertLessEqual(sum(f.size for f in files), 8 * 1024 * 1024)
                for member in files:
                    archive.extractfile(member).read().decode("utf-8")

        # The existing policy: only the bundle and the window's own hashed loader run, everything else is same-origin.
        policy = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)">', html).group(1)
        self.assertRegex(policy, r"default-src 'self'; script-src 'self' 'sha256-[A-Za-z0-9+/=]+' 'sha256-[A-Za-z0-9+/=]+';")
        for directive in ("img-src 'self' data:", "font-src 'self' data:", "form-action 'none'", "object-src 'none'", "base-uri 'none'"):
            self.assertIn(directive, policy)
        self.assertNotRegex(html, r'(?:src|href)="(?:https?:)?//')

        # Framework7's iOS theme and the modules Agents uses, and the product's own classes
        for selector in (b".ios", b".navbar", b".list", b".popup", b".dialog", b".card", b".message-bubble", b".preloader",
                         b".skeleton-text", b".ag-workspace", b".ag-tile"):
            self.assertIn(selector, css)
        for retired in (b"uikit-lit", b"ui-window", b"ui-image-view", b"--ui-", b"Geist", b"phosphor"):
            self.assertNotIn(retired, js + css, retired)
        self.assertNotIn(b"eval(", js)
        # The Framework7 Icons font ships once, as its woff2, inlined into the stylesheet.
        fonts = [base64.b64decode(data, validate=True)
                 for data in re.findall(rb"data:font/woff2;base64,([A-Za-z0-9+/=]+)", css)]
        self.assertEqual(len(fonts), 1)
        self.assertEqual(fonts[0], (ROOT / "node_modules/framework7-icons/fonts/Framework7Icons-Regular.woff2").read_bytes())

        # Every package whose code ships, each copy with its own version and licence: dom7's nested ssr-window too.
        listed = re.findall(r"^(\S+) (\d+\.\d+\.\d+) \((\w[\w.-]*)\)$", notices, re.M)
        for package_name, version in (("framework7", "9.4.0"), ("framework7-svelte", "9.4.0"), ("framework7-icons", "5.0.5"),
                                      ("svelte", "5.59.2"), ("dom7", "4.0.6"), ("ssr-window", "4.0.2"), ("ssr-window", "5.0.1")):
            self.assertIn((package_name, version, "MIT"), listed)
        copies = installed_copies(ROOT)
        for package_name, version, licence in listed:
            self.assertEqual(copies.get((package_name, version)), licence, (package_name, version))
        self.assertGreaterEqual(notices.count("Permission is hereby granted"), len(listed))


if __name__ == "__main__":
    unittest.main()
