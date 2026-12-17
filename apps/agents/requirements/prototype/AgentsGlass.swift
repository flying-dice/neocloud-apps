// AgentsGlass: a SwiftUI prototype of Agents, redesigned for Liquid Glass on iOS and iPadOS 27
// (designs/003-liquid-glass.md). It is the proposed successor to the macOS prototype (prototype/Agents.swift, design 001),
// pending approval of design 003 in NEOC-580; the approved baseline still governs. It extends the original engine with permission selection and per-request arming.
//
// Design rules: vanilla Liquid Glass. System colours and text styles only: no custom hues and no blue. The one accent is
// the primary label (the root `.tint`), so selection is the system's grey and a filled button is a label-coloured fill with
// the opposite colour for its text. Toolbars, sheets, popovers, dialogs and lists are the system's own. Glass appears only
// where the system supplies it (bars, the composer, the request tray). Content (the person's bubble, the agent's words, the
// plan, tool calls, file changes) sits plain on the ground; the person's bubble is the system's grey fill. Green and red
// appear only for added and removed lines. The system's secondary label and red and green are below the vault's 4.5:1 text
// rule on white (the self-test reports them), which is the cost of using Apple's colours unchanged.
//
// It is an iOS app, not a macOS one: Liquid Glass is drawn by the system at run time, so ImageRenderer cannot show it,
// and every design image is a simulator screenshot of these files running on iOS 27.
//
// Files (compile all AgentsGlass*.swift together; never include prototype/Agents.swift): this file (header and entry),
// AgentsGlassEngine.swift (model and rules), AgentsGlassViews.swift (colour, layout, sidebar, detail),
// AgentsGlassComposer.swift (composer, answer and Fleet panels), AgentsGlassForms.swift (sheets, form, root),
// AgentsGlassChecks.swift (--selftest).
//
// Build (Xcode 27, iOS 27 simulator SDK):
//   mkdir -p AgentsGlass.app && cp AgentsGlass.Info.plist AgentsGlass.app/Info.plist
//   xcrun -sdk iphonesimulator swiftc -parse-as-library -swift-version 5 -O -target arm64-apple-ios27.0-simulator \
//     AgentsGlass*.swift -o AgentsGlass.app/AgentsGlass && codesign -s - --force AgentsGlass.app
// Run:
//   xcrun simctl install <device> AgentsGlass.app
//   xcrun simctl launch <device> com.flyingdice.agents.glass --keys 'chat:11'
// Check the story criteria without the interface (prints PASS/FAIL, exits 0 or 1):
//   xcrun simctl launch --console-pty <device> com.flyingdice.agents.glass --selftest
//
// `--keys` is a comma-separated script of states, applied in order (as in prototype/Agents.swift):
//   chat:<id> | newchat:<agent id> | col:sidebar|detail (phone) | empty | nochats | loadfail | streaming | permission
//   | permission2 (a second request) | thoughts | earlier | blank-send | dockerdown | orphan | stopped | timeout | fresh
//   | add | form:remote|container|program | fill | form-error | form-picture | edit:<agent id> | edit-dirty | discard
//   | info:<agent id> | delete-chat | delete-container-chat | stop-bg | remove-agent | remove-remote | longcontent | upto:<n>
//   | fleet (story 020's remote-only release; put it first) | detail[:<agent id>] | fleet-draft (a draft the registry
//   refuses) | save | arrival (after chat:<id>: the first typed text brings a request 1.5 s later; brief task 0)
// Fleet review states: fleet | fleet,detail | fleet,info (phone) or fleet,detail,info (iPad) | fleet,add | fleet,form:remote,fleet-draft,save
//   | fleet,form:remote,fleet-draft,save,discard | fleet,edit,edit-dirty,discard | fleet,edit:34 | fleet,remove-remote
//   | fleet,empty | fleet,loadfail. Without `fleet` the full pilot is unchanged.
// Presentation keys (info, discard, delete-*, stop-bg, remove-*) are applied a moment after the rest, once the sheet or
// row they belong to is on screen.
//
// Design images (linked in designs/003-liquid-glass.md) are captured by launching each state and taking a screenshot after it settles:
//   xcrun simctl ui <device> appearance light|dark
//   xcrun simctl launch --terminate-running-process <device> com.flyingdice.agents.glass --keys '<keys>'
//   xcrun simctl io <device> screenshot agents-<device>-<state>-<appearance>.png
// with the status bar set to 9:41 (`xcrun simctl status_bar <device> override --time 9:41 …`). Design 003 lists the states.
//
// All data is invented: no agent is contacted, no token is real, and "Working…" is a state, not a connection.

import SwiftUI
import UIKit

// MARK: - Entry

func argument(_ name: String) -> String? {
    let a = CommandLine.arguments
    guard let i = a.firstIndex(of: name), i + 1 < a.count else { return nil }
    return a[i + 1]
}
let defaultKeys = "chat:11"

@main
struct AgentsGlassApp: App {
    @StateObject var model = Model()
    init() {
        if CommandLine.arguments.contains("--selftest") {
            let ok = MainActor.assumeIsolated { selfTest() }
            print(ok ? "ALL PASS" : "SOME FAILED"); fflush(stdout); exit(ok ? 0 : 1)
        }
    }
    var body: some Scene {
        WindowGroup {
            AgentsRoot()
                .environmentObject(model)
                .task { launch(model, script: argument("--keys") ?? defaultKeys) }
        }
    }
}
