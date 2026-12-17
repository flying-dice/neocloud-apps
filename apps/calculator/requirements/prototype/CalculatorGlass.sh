#!/usr/bin/env bash
# Build CalculatorGlass.swift for the iOS 27 simulator, install it and launch it.
# Usage: bash CalculatorGlass.sh [launch arguments]       e.g. bash CalculatorGlass.sh --installed --keys '144/12+3='
#        SIMULATOR=<udid or name> bash CalculatorGlass.sh   (default: booted)
#        bash CalculatorGlass.sh --selftest                 exits 0 only if the log has ALL PASS and no "FAIL |" line
#        KEEP_BUILD=1 bash CalculatorGlass.sh ...           keep the temporary build folder (and selftest.log)
# The app is built in a private mktemp folder, which is removed on exit unless KEEP_BUILD=1; the simulator keeps
# its own installed copy.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
sim="${SIMULATOR:-booted}"
id="net.flyingdice.neocloud.calculator.glass"
work="$(mktemp -d "${TMPDIR:-/tmp}/CalculatorGlass.XXXXXX")"
cleanup() { if [[ "${KEEP_BUILD:-}" == 1 ]]; then echo "Build kept in $work"; else rm -rf -- "$work"; fi; }
trap cleanup EXIT
app="$work/CalculatorGlass.app"
mkdir "$app"

xcrun --sdk iphonesimulator swiftc -parse-as-library -swift-version 5 -O \
  -target arm64-apple-ios27.0-simulator -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" \
  "$here/CalculatorGlass.swift" -o "$app/CalculatorGlass"
cp "$here/CalculatorGlass.Info.plist" "$app/Info.plist"
codesign --force --sign - "$app"

xcrun simctl install "$sim" "$app"
xcrun simctl terminate "$sim" "$id" 2>/dev/null || true

if [[ " $* " == *" --selftest "* ]]; then
  log="$work/selftest.log"
  # simctl can exit 0 even when the app fails or never finishes, so the printed verdict decides.
  xcrun simctl launch --console-pty --terminate-running-process "$sim" "$id" "$@" | tee "$log"
  if grep -q "FAIL |" "$log" || ! grep -q "ALL PASS" "$log"; then
    echo "Self-test failed or did not finish (KEEP_BUILD=1 keeps the log)." >&2
    exit 1
  fi
  exit 0
fi
xcrun simctl launch "$sim" "$id" "$@"
