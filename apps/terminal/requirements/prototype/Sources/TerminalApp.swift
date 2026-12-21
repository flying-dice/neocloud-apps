// Terminal prototype: shell sessions on the host, in plain iOS 18 SwiftUI, laid out as iOS 18 Messages lays out
// conversations (decisions/001): the sessions a window holds, and the open one, whose output fills the page.
// System components and styles only: NavigationSplitView, List, Form, sheets, alerts and menus, the system blue tint.
//
// Launch arguments set the starting state, as the web app's ?scenario= does:
//   (none)        the window's three sample sessions, the first open      -session <id>   open that session
//   -none         no sessions at all (every one ended)
//   -list         the sessions list, none open        -fresh   a newly opened Terminal: one new session, nothing else
//   -state <s>    the open session's state: starting, away, exited, signal, timedout, failed, refused
//   -typing       the open session has the keyboard   -info    Session Info   -paste   a 3-line paste waits to be confirmed
//   -scrolled     the open session is scrolled back   -expanded   (iPad) the session fills the window
//   -deep         session 1's shell is in a deep folder, so its title is cut in the middle (decisions/008)
//   -selftest     run the model's rules (Model.swift), print PASS/FAIL per story criterion, and exit
import SwiftUI

@main
struct TerminalApp: App {
    @State private var store = Store()
    @State private var launch = Launch()

    // Every screen's bar is the house bar (packages/shell/STYLE-GUIDE.md): one fixed colour, the same at the top of the
    // content as when it scrolls under, with the small title (every view sets .inline) and the screen's actions in it.
    // Its hairline shows only once content scrolls under it; at the top the bar ends cleanly. No large titles.
    init() {
        if CommandLine.arguments.contains("-selftest") { exit(SelfTest.run() ? 0 : 1) }
        let solid = UIColor.solidBar
        let bar = UINavigationBarAppearance()
        bar.configureWithOpaqueBackground()
        bar.backgroundColor = solid
        let edge = UINavigationBarAppearance()
        edge.configureWithOpaqueBackground()
        edge.backgroundColor = solid
        edge.shadowColor = .clear
        UINavigationBar.appearance().standardAppearance = bar
        UINavigationBar.appearance().scrollEdgeAppearance = edge
        UINavigationBar.appearance().compactAppearance = bar
        UINavigationBar.appearance().compactScrollEdgeAppearance = edge
        // No overscroll (rule 15): content stops at its ends.
        UIScrollView.appearance().bounces = false
    }

    var body: some Scene {
        WindowGroup {
            RootView(launch: $launch)
                .environment(store)
                .onAppear(perform: applyLaunchArguments)
        }
    }

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
        if args.contains("-none") {
            // Every session ended: nothing to open (story 019).
        } else if args.contains("-fresh") {
            store.holdStarting = value("-state") == "starting"
            store.newSession()
        } else {
            store.loadSamples()
            if args.contains("-deep") { store.update(1) { $0.shellTitle = Sample.deepTitle } }
            store.selection = 1
        }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if args.contains("-list") { store.selection = nil }
            if let id = value("-session").flatMap(Int.init) { store.selection = id }
            if let state = value("-state"), let id = store.selection {
                let sample: SessionState? = switch state {
                case "starting": .starting
                case "away": .away
                case "exited": .exited(code: 0)
                case "signal": .signalled("SIGHUP")
                case "timedout": .timedOut
                case "failed": .failed(nil)
                // The host refused, and said why in its own words (story 006).
                case "refused": .failed("Open Terminal directly to use a session.")
                default: nil
                }
                if let sample {
                    store.update(id) { session in
                        session.state = sample
                        if case .failed = sample { session.lines = [] }
                        if sample == .starting { session.lines = [] }
                    }
                }
            }
            launch.typing = args.contains("-typing")
            launch.info = args.contains("-info")
            launch.paste = args.contains("-paste")
            launch.scrolled = args.contains("-scrolled")
            launch.expanded = args.contains("-expanded")
        }
    }
}

/// The states a launch argument opens directly, so the baselines and the spec reach them without taps.
struct Launch {
    var typing = false
    var info = false
    var paste = false
    var scrolled = false
    var expanded = false
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    @Binding var launch: Launch
    // iPad (decisions/006): the sessions beside the open session, as Chats at rest; no places column, because Terminal
    // has no places. The session's expand button hides the list so the session fills the window (story 020).
    @State private var columns = NavigationSplitViewVisibility.all
    // On iPhone the split view is one stack: opening a session (or a launch argument) shows the detail column.
    @State private var compactColumn = NavigationSplitViewColumn.detail

    var body: some View {
        NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            SessionListView(wide: windowSize == .regular)
                .navigationSplitViewColumnWidth(min: 280, ideal: 320, max: 360)
                // No sidebar button: with no places column it would only repeat the session's expand button.
                .toolbar(removing: .sidebarToggle)
        } detail: {
            NavigationStack {
                SessionView(launch: $launch)
            }
            .environment(\.expansion, Expansion(expanded: columns == .detailOnly,
                toggle: { withAnimation { columns = columns == .detailOnly ? .all : .detailOnly } }))
        }
        .navigationSplitViewStyle(.balanced)
        .onChange(of: store.selection) { _, selection in compactColumn = selection == nil ? .sidebar : .detail }
        .onChange(of: launch.expanded) { _, expanded in if expanded { columns = .detailOnly } }
        .onAppear { compactColumn = store.selection == nil ? .sidebar : .detail }
    }
}

/// The session's expand button (iPad): whether the session fills the window, and how to toggle it.
struct Expansion {
    var expanded = false
    var toggle: (() -> Void)? = nil
}
private struct ExpansionKey: EnvironmentKey { static let defaultValue = Expansion() }
extension EnvironmentValues {
    var expansion: Expansion {
        get { self[ExpansionKey.self] }
        set { self[ExpansionKey.self] = newValue }
    }
}

extension UIColor {
    /// The house bar's one fixed colour, no material: #F9F9F9 in light, #1C1C1E in dark (STYLE-GUIDE rule 1). The
    /// session's status strip uses it too, so it reads as part of the window's chrome, not the output.
    static let solidBar = UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x1C / 255, green: 0x1C / 255, blue: 0x1E / 255, alpha: 1)
        : UIColor(red: 0xF9 / 255, green: 0xF9 / 255, blue: 0xF9 / 255, alpha: 1) }
}
