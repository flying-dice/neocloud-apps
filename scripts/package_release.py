#!/usr/bin/env python3
"""Build a versioned NeoCloud app archive from a release tag."""

import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess
import tarfile
from tempfile import TemporaryDirectory


ICONS = tuple(f"icons/apps-{size}.png" for size in (180, 192, 512))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("app", choices=("apps", "notes", "calculator"))
    parser.add_argument("tag")
    parser.add_argument("output", type=Path)
    parser.add_argument("--source-commit", help="commit containing the published Home Screen icons")
    args = parser.parse_args()

    number = r"(?:0|[1-9][0-9]*)"
    prerelease = r"(?:-[0-9A-Za-z-]+(?:[.][0-9A-Za-z-]+)*)?"
    if re.fullmatch(rf"v{number}[.]{number}[.]{number}{prerelease}", args.tag) is None:
        parser.error("expected a version tag such as v1.2.3 or v1.2.3-rc.1")

    source = Path(__file__).resolve().parents[1] / "app"
    manifest = json.loads((source / "neocloud.json").read_text(encoding="utf-8"))
    entry = (source / manifest.get("entry", "main.luau")).resolve()
    if not entry.is_relative_to(source) or not entry.is_file():
        parser.error("the app entry must be a file under app/")
    if not (source / "public" / "index.html").is_file():
        parser.error("the app is missing public/index.html")

    if args.app == "apps":
        for name in ("desktop.css", "desktop.js", "uikit.js", "uikit-notices.txt"):
            asset = source / "public" / name
            if not asset.is_file() or not asset.stat().st_size:
                parser.error(f"the app is missing public/{name}; run npm ci --ignore-scripts and npm run build")

    version = args.tag[1:]
    manifest["version"] = version
    args.output.mkdir(parents=True, exist_ok=True)
    archive = (args.output / f"{args.app}-{version}.tar.gz").resolve()
    with TemporaryDirectory() as scratch:
        app = Path(scratch) / "app"
        shutil.copytree(source, app)
        (app / "neocloud.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        page = app / "public" / "index.html"
        html = page.read_text(encoding="utf-8")
        if "v0.0.0-dev" in html:
            page.write_text(html.replace("v0.0.0-dev", args.tag), encoding="utf-8")
        prepare_catalog_icons(app, args.source_commit, source.parent)
        with tarfile.open(archive, "w:gz") as release:
            for child in sorted(app.iterdir()):
                release.add(child, arcname=child.name)
    print(archive)


def prepare_catalog_icons(staged_app, commit, repository):
    """The alpha.2 catalog imports UTF-8 files. Point it at the same PNGs in the release commit."""
    public = staged_app / "public"
    if not any((public / icon).is_file() for icon in ICONS):
        return
    if commit is None:
        commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=repository, text=True).strip()
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("Expected the full Git commit containing the icons")
    raw = f"https://raw.githubusercontent.com/flying-dice/neocloud-apps/{commit}/app/public/"
    for icon in ICONS:
        (public / icon).unlink()
    for name in ("index.html", "manifest.json"):
        document = public / name
        content = document.read_text(encoding="utf-8")
        for icon in ICONS:
            content = content.replace(f"./{icon}", raw + icon)
        document.write_text(content, encoding="utf-8")


if __name__ == "__main__":
    main()
