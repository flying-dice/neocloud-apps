#!/usr/bin/env python3
"""Package the runtime files of an app into a NeoCloud release asset."""

import argparse
import io
import json
from pathlib import Path
import re
import tarfile

APP_NAME = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?")
NUMBER = r"(?:0|[1-9][0-9]*)"
PRERELEASE = r"(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?"
VERSION_TAG = re.compile(rf"v{NUMBER}\.{NUMBER}\.{NUMBER}{PRERELEASE}")


def bundle_files(source: Path):
    """Select Luau modules and public assets. Leave local and hidden files out."""
    for path in sorted(source.rglob("*")):
        relative = path.relative_to(source)
        if any(part.startswith(".") for part in relative.parts):
            continue
        if path.is_symlink():
            raise ValueError(f"symlinks are unsupported in app packages: {relative}")
        if path.is_file() and (relative.parts[0] == "public" or path.suffix in {".lua", ".luau"}):
            yield relative.as_posix(), path


def has_browser_ui(root: Path) -> bool:
    """An app with a browser UI declares a `build` script in package.json, which writes its page to app/public/. An app
    without package.json, or without that script, ships only its Luau and any files it keeps in app/public/ itself."""
    package_json = root / "package.json"
    return package_json.is_file() and "build" in json.loads(package_json.read_text(encoding="utf-8")).get("scripts", {})


def check_built_page(source: Path):
    """A browser UI ships its Vite build (bun run build writes app/public/): the page, its notices, and the one module
    and stylesheet the page loads."""
    public = source / "public"
    required = ["index.html", "notices.txt"]
    for kind in ("js", "css"):
        built = sorted(public.glob("assets/*." + kind))
        if len(built) != 1:
            raise ValueError(f"expected one built public/assets/*.{kind}: run bun install and bun run build")
        required.append(built[0].relative_to(public).as_posix())
    for name in required:
        if not (public / name).is_file() or not (public / name).stat().st_size:
            raise ValueError(f"the app is missing public/{name}: run bun install and bun run build")
        if name.startswith("assets/") and f"./{name}" not in (public / "index.html").read_text(encoding="utf-8"):
            raise ValueError(f"public/index.html does not load {name}: run bun run build")


def package(source: Path, tag: str, output: Path) -> Path:
    if VERSION_TAG.fullmatch(tag) is None:
        raise ValueError("use a version tag such as v1.2.3 or v1.2.3-rc.1")

    manifest_path = source / "neocloud.json"
    if manifest_path.is_symlink():
        raise ValueError("neocloud.json must be a file inside the app")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    app = manifest.get("app")
    if not isinstance(app, str) or APP_NAME.fullmatch(app) is None:
        raise ValueError("neocloud.json needs an app name with lowercase letters, digits and inner hyphens")

    files = dict(bundle_files(source))
    entry = manifest.get("entry", "main.luau")
    if not isinstance(entry, str) or entry not in files or Path(entry).suffix not in {".lua", ".luau"}:
        raise ValueError("neocloud.json needs an entry pointing to a Luau file inside the app")

    manifest["version"] = version = tag[1:]
    encoded = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    output.mkdir(parents=True, exist_ok=True)
    archive = (output / f"{app}-{version}.tar.gz").resolve()
    with tarfile.open(archive, "w:gz") as release:
        header = tarfile.TarInfo("neocloud.json")
        header.size = len(encoded)
        release.addfile(header, io.BytesIO(encoded))
        for name, path in files.items():
            release.add(path, arcname=name, recursive=False)
    return archive


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tag")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    source = root / "app"
    try:
        if has_browser_ui(root):
            check_built_page(source)
        archive = package(source, args.tag, args.output)
    except (OSError, ValueError, tarfile.TarError) as error:
        parser.error(str(error))
    print(archive)


if __name__ == "__main__":
    main()
