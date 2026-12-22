#!/usr/bin/env bash
# Build and launch the Apps Liquid Glass proposal in a simulator, or run its model checks.
#   ./run.sh "iPhone 17" [launch arguments…]
#   ./run.sh "iPad mini (A20 Pro)" -reset -open notes,tasks -layout notes:left,tasks:right
#   ./run.sh --checks "iPhone 17"
# Needs Xcode 27 (iOS 27.0 or later runtime, the latest installed is used) and XcodeGen.
# Writes only ./build and the generated AppsGlass.xcodeproj, both git-ignored.
set -euo pipefail
cd "$(dirname "$0")"

checks=0
if [[ "${1:-}" == "--checks" ]]; then checks=1; shift; fi
device="${1:?simulator name}"; shift || true
destination="platform=iOS Simulator,name=$device,OS=latest"

xcodegen generate --quiet
if (( checks )); then
  exec xcodebuild test -only-testing:AppsGlassChecks -project AppsGlass.xcodeproj -scheme AppsGlass -destination "$destination" -derivedDataPath build -quiet
fi

xcodebuild build -project AppsGlass.xcodeproj -scheme AppsGlass -destination "$destination" -derivedDataPath build -quiet
xcrun simctl boot "$device" 2>/dev/null || true
xcrun simctl bootstatus "$device" -b
# The Simulator window is optional; set APPS_HEADLESS=1 to skip it.
if [[ "${APPS_HEADLESS:-0}" != "1" ]]; then
  open "$(xcode-select -p)/Applications/Simulator.app" || true
fi
xcrun simctl install "$device" build/Build/Products/Debug-iphonesimulator/AppsGlass.app
xcrun simctl launch --terminate-running-process "$device" com.flyingdice.apps.glass4 "$@"
