#!/usr/bin/env python3
"""Build a versioned NeoCloud app archive from a release tag."""

import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
from tempfile import TemporaryDirectory


ICONS = tuple(f"icons/apps-{size}.png" for size in (180, 192, 512))
ROOT = Path(__file__).resolve().parents[1]
# The Vite build's clean staging directory (vite.config.js). For apps it replaces app/public/, which keeps the Home
# Screen artwork at its Git paths beside the retired kit bundle that never ships (README: Building the UI).
BUILD = ROOT / "build" / "public"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("app", choices=("apps", "notes", "calculator"))
    parser.add_argument("tag")
    parser.add_argument("output", type=Path)
    parser.add_argument("--source-commit", help="commit containing the published Home Screen icons")
    parser.add_argument("--neoc", type=Path, help="NeoC alpha.2 builder for a Linux x64 sealed package")
    args = parser.parse_args()

    number = r"(?:0|[1-9][0-9]*)"
    prerelease = r"(?:-[0-9A-Za-z-]+(?:[.][0-9A-Za-z-]+)*)?"
    if re.fullmatch(rf"v{number}[.]{number}[.]{number}{prerelease}", args.tag) is None:
        parser.error("expected a version tag such as v1.2.3 or v1.2.3-rc.1")

    source = ROOT / "app"
    public = BUILD if args.app == "apps" else source / "public"
    manifest = json.loads((source / "neocloud.json").read_text(encoding="utf-8"))
    entry_name = manifest.get("entry", "main.luau")
    entry = (source / entry_name).resolve()
    if not entry.is_relative_to(source) or not entry.is_file():
        parser.error("the app entry must be a file under app/")
    if not (public / "index.html").is_file():
        parser.error(f"the app is missing {public.relative_to(ROOT).as_posix()}/index.html")

    if args.app == "apps":
        try:
            check_built_public(public)
        except ValueError as error:
            parser.error(f"{error}; run bun install --ignore-scripts and bun run build")

    version = args.tag[1:]
    manifest["version"] = version
    args.output.mkdir(parents=True, exist_ok=True)
    output = args.output.resolve()
    with TemporaryDirectory() as scratch:
        app = Path(scratch) / "app"
        shutil.copytree(source, app, ignore=lambda directory, _: ["public"] if Path(directory) == source else [])
        shutil.copytree(public, app / "public")
        (app / "neocloud.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        if args.neoc:
            archive = package_sealed(app, args.app, version, entry_name, output, args.neoc.resolve())
        else:
            archive = output / f"{args.app}-{version}.tar.gz"
            prepare_catalog_icons(app, args.source_commit, ROOT)
            with tarfile.open(archive, "w:gz") as release:
                for child in sorted(app.iterdir()):
                    release.add(child, arcname=child.name)
    print(archive)


def check_built_public(public):
    """Ship exactly the Vite build: the page, its one module and stylesheet, the licence notices and the Home Screen
    artwork and manifest. Anything else, such as the retired kit bundle or a stale build file, stops packaging."""
    required = {"index.html", "notices.txt", "manifest.json", *ICONS}
    for kind in ("js", "css"):
        built = sorted(path.name for path in (public / "assets").glob("*." + kind))
        if len(built) != 1:
            raise ValueError(f"expected one built public/assets/*.{kind}")
        required.add("assets/" + built[0])
    for name in sorted(required):
        asset = public / name
        if not asset.is_file() or not asset.stat().st_size:
            raise ValueError(f"the app is missing public/{name}")
    present = {path.relative_to(public).as_posix() for path in public.rglob("*") if not path.is_dir()}
    if unexpected := sorted(present - required):
        raise ValueError(f"public/ holds files the build did not write: {unexpected}")


def package_sealed(app, name, version, entry, output, neoc):
    """Seal the original app assets, including the PNGs, for direct NeoCloud deployment."""
    config = (
        "return {\n"
        f'    package = {{ name = "{name}", version = "{version}" }},\n'
        '    neoc = { runtime = "0.4.0-alpha.2", '
        f'entry = {json.dumps(entry)}, targets = {{ "linux_x64" }} }},\n'
        "}\n"
    )
    (app / "loom.config.luau").write_text(config, encoding="utf-8")
    subprocess.run([neoc, "build", "--project", app, "--target", "linux_x64", "--out", output],
                   check=True, stdout=sys.stderr)

    seal = output / f"{name}-{version}-linux_x64.app.ntar"
    public = {"public/" + path.relative_to(app / "public").as_posix(): path
              for path in (app / "public").rglob("*") if path.is_file()}
    with tarfile.open(seal) as archive:
        packaged = {member.name for member in archive if member.isfile() and member.name.startswith("public/")}
        if packaged != public.keys():
            absent, unexpected = sorted(public.keys() - packaged), sorted(packaged - public.keys())
            raise ValueError(f"sealed browser assets differ: missing {absent}, unexpected {unexpected}")
        for member, path in public.items():
            if archive.extractfile(member).read() != path.read_bytes():
                raise ValueError(f"sealed asset differs from the original: {member}")
    return seal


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
