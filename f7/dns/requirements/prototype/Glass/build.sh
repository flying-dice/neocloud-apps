#!/bin/zsh
# Builds DnsGlass.app for the iOS 27 simulator with swiftc only (no Xcode project, no dependencies).
# Usage: ./build.sh [outdir]   (default $TMPDIR/dns-glass-build). Arch follows the host (arm64 or x86_64).
set -euo pipefail
here=${0:A:h}
out=${1:-${TMPDIR:-/tmp}/dns-glass-build}
sdk=$(xcrun --sdk iphonesimulator --show-sdk-path)
arch=$(uname -m)
app=$out/DnsGlass.app
rm -rf "$app"; mkdir -p "$app"
xcrun --sdk iphonesimulator swiftc -parse-as-library -swift-version 6 -O \
  -target "$arch-apple-ios27.0-simulator" -sdk "$sdk" \
  -module-name DnsGlass -o "$app/DnsGlass" "$here"/Sources/*.swift
cp "$here/Info.plist" "$app/Info.plist"
codesign --force --sign - "$app" >/dev/null
echo "$app"
