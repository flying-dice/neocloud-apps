#!/bin/zsh
# Runs the model checks on the host Mac (Model.swift has no UIKit). Usage: Checks/run.sh
set -euo pipefail
here=${0:A:h}
out="${TMPDIR:-/tmp}/dns-glass-checks"
mkdir -p "$out"
xcrun swiftc -parse-as-library -swift-version 6 -o "$out/model-checks" \
  "$here/../Sources/Model.swift" "$here/ModelChecks.swift"
"$out/model-checks"
