import json
from pathlib import Path
import tarfile
from tempfile import TemporaryDirectory
import unittest

from scripts.package_release import check_built_page, package


class ReleasePackageTests(unittest.TestCase):
    def setUp(self):
        scratch = TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)
        self.app = self.root / "app"
        self.app.mkdir()
        self.output = self.root / "out"
        self.manifest = self.app / "neocloud.json"
        self.write_manifest()
        (self.app / "main.luau").write_text("return nil\n")

    def write_manifest(self, **overrides):
        manifest = {"app": "renamed-app", "version": "0.0.0-dev", "apis": ["neocloud:http"], **overrides}
        self.manifest.write_text(json.dumps(manifest))

    def test_release_uses_manifest_identity_and_roots_the_archive(self):
        (self.app / "public").mkdir()
        (self.app / "public/index.html").write_text("<p>Hi</p>")
        (self.app / "public/.private").write_text("hidden")
        (self.app / ".env").write_text("local")
        (self.app / "notes.txt").write_text("author notes")
        release = package(self.app, "v1.2.3-rc.1", self.output)
        self.assertEqual(release.name, "renamed-app-1.2.3-rc.1.tar.gz")
        with tarfile.open(release) as bundle:
            self.assertEqual(set(bundle.getnames()), {"neocloud.json", "main.luau", "public/index.html"})
            manifest = json.load(bundle.extractfile("neocloud.json"))
        self.assertEqual(manifest["version"], "1.2.3-rc.1")
        self.assertEqual(json.loads(self.manifest.read_text())["version"], "0.0.0-dev")

    def test_nested_entry_and_other_modules_are_included(self):
        (self.app / "server").mkdir()
        (self.app / "server/entry.lua").write_text("return nil\n")
        self.write_manifest(entry="server/entry.lua")
        with tarfile.open(package(self.app, "v1.0.0", self.output)) as bundle:
            self.assertIn("server/entry.lua", bundle.getnames())
            self.assertIn("main.luau", bundle.getnames())

    def test_invalid_tag_name_or_entry_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "version tag"):
            package(self.app, "latest", self.output)
        self.write_manifest(app="../outside")
        with self.assertRaisesRegex(ValueError, "app name"):
            package(self.app, "v1.0.0", self.output)
        self.write_manifest(entry="../outside.luau")
        with self.assertRaisesRegex(ValueError, "entry"):
            package(self.app, "v1.0.0", self.output)

    def test_symlink_is_rejected(self):
        try:
            (self.app / "elsewhere.luau").symlink_to(self.root / "elsewhere.luau")
        except OSError as error:  # Windows without Developer Mode cannot make symlinks
            self.skipTest(f"cannot make a symlink here: {error}")
        with self.assertRaisesRegex(ValueError, "symlink"):
            package(self.app, "v1.0.0", self.output)

    def test_built_page_needs_its_module_stylesheet_and_notices(self):
        public = self.app / "public"
        with self.assertRaisesRegex(ValueError, "npm run build"):
            check_built_page(self.app)
        (public / "assets").mkdir(parents=True)
        (public / "assets/index-a1.js").write_text("export {};")
        (public / "assets/index-b2.css").write_text("body{}")
        (public / "index.html").write_text('<script src="./assets/index-a1.js"></script><link href="./assets/index-b2.css">')
        with self.assertRaisesRegex(ValueError, "notices.txt"):
            check_built_page(self.app)
        (public / "notices.txt").write_text("svelte 5.59.2 (MIT)\n")
        check_built_page(self.app)
        (public / "assets/index-c3.js").write_text("export {};")
        with self.assertRaisesRegex(ValueError, "one built public/assets/\\*.js"):
            check_built_page(self.app)
        (public / "assets/index-c3.js").unlink()
        (public / "index.html").write_text('<script src="./assets/index-a1.js"></script>')
        with self.assertRaisesRegex(ValueError, "does not load assets/index-b2.css"):
            check_built_page(self.app)
