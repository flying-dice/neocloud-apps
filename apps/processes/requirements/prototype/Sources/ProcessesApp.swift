// Processes prototype: the programs running on a NeoCloud node and how busy the machine is, in plain iOS 18 SwiftUI, in
// the house style (packages/shell/STYLE-GUIDE.md). Nearest iOS 18 app: Settings › General › iPhone Storage (a list of
// apps by size, each opening a page of facts with its two removal actions, each explained under it), laid out on iPad
// as iPadOS Notes (three columns, rule 19). Decisions: requirements/decisions/.
//
// Launch arguments set the starting state, as the web app's ?scenario= does:
//   -place machine        open This Machine          -process <pid>     open a program        -part <part>  open a part
//   -sort cpu|memory|pid|name    -interval 1|2|5|0   -search <text>     a search typed in
//   -loading   before the first reading      -firstReading   one reading so far (no CPU or rates yet)
//   -failed    the last reading failed       -unreachable    no reading ever succeeded     -empty   no programs
//   -confirm terminate|force   the question asked    -asked   Terminate was sent      -stopped   Force Terminate was sent
//   -released  the node let go of the choice         -forceOnly   the system can only stop at once
//   -reveal    open the program with its endings scrolled into view (implied by -confirm, -asked, -stopped, -released)
//   -selftest  check the model's rules, print PASS/FAIL and exit
import SwiftUI

@main
struct ProcessesApp: App {
    @State private var store = Store()

    // Every screen's bar is the house bar: one fixed colour, the same at the top of the content as when it scrolls
    // under, with a small title (.inline everywhere) and the screen's actions in it. Its hairline shows only once
    // content scrolls under it. No large titles. Search sits on the page under the bar (PageSearchBar).
    init() {
        if ProcessInfo.processInfo.arguments.contains("-selftest") { exit(SelfTest.run() ? 0 : 1) }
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
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(store)
                .onAppear(perform: applyLaunchArguments)
        }
    }

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
        // The state that is there from the start.
        if let sort = value("-sort").flatMap(SortKey.init(rawValue:)) { store.sort = sort }
        if let interval = value("-interval").flatMap(Int.init).flatMap(Interval.init(rawValue:)) { store.interval = interval }
        if let text = value("-search") { store.query = text }
        if args.contains("-forceOnly") { store.machine.endings = [.force] }
        if args.contains("-loading") { store.processes = []; store.phase = .loading }
        if args.contains("-unreachable") { store.processes = []; store.phase = .unreachable }
        if args.contains("-empty") { store.processes = [] }
        if args.contains("-failed") { store.stale = true }
        if ["-confirm", "-asked", "-stopped", "-released", "-reveal"].contains(where: args.contains) { store.revealEndings = true }
        if args.contains("-firstReading") {
            for index in store.processes.indices { store.processes[index].cpu = nil }
            store.machine.cores = nil; store.machine.received = nil; store.machine.sent = nil
        }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if value("-place") == "machine" { store.place = .machine }
            if let part = value("-part").flatMap(Part.init(rawValue:)) { store.place = .machine; store.part = part }
            if let pid = value("-process").flatMap(Int.init), let proc = store.proc(pid: pid) {
                store.selection = proc.id
                if args.contains("-released") { store.released.insert(proc.id) }
                if args.contains("-asked") { store.end(proc, .terminate) }
                if args.contains("-stopped") { store.end(proc, .force) }
                if let ending = value("-confirm").flatMap(Ending.init(rawValue:)) {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { store.confirming = ending }
                }
            }
        }
    }
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    // iPad, as iPadOS Notes (rule 19): places, the list, the open item. At rest the places are hidden and the list sits
    // beside the item; the list's sidebar button shows the places, the item's expand button hides the list.
    @State private var columns = NavigationSplitViewVisibility.doubleColumn
    // iPhone: one stack that opens on the programs, the places one step back (story 014).
    @State private var compactColumn = NavigationSplitViewColumn.content

    var body: some View {
        NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            PlacesView()
        } content: {
            switch store.place ?? .processes {
            case .processes: ProcessListView()
            case .machine: MachineView()
            }
        } detail: {
            NavigationStack { DetailView() }
                .environment(\.expansion, Expansion(expanded: columns == .detailOnly,
                    toggle: { withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly } }))
        }
        .navigationSplitViewStyle(.balanced)
        // The list's own column reports a compact width beside the item, so the window's width is passed down: rows
        // show a chevron only where choosing one pushes a page (iPhone).
        .environment(\.wide, windowSize == .regular)
        .onChange(of: store.selection) { _, selection in compactColumn = selection == nil ? .content : .detail }
        .onChange(of: store.part) { _, part in compactColumn = part == nil ? .content : .detail }
        .onChange(of: store.place) { _, place in if place != nil { compactColumn = .content } }
    }
}

/// The detail column: the open program, the open part, or what to choose.
struct DetailView: View {
    @Environment(Store.self) private var store

    var body: some View {
        Group {
            switch store.place ?? .processes {
            case .processes:
                if let proc = store.proc(store.selection) {
                    ProcessDetailView(proc: proc)
                } else {
                    ContentUnavailableView("No Process Selected", systemImage: "list.bullet",
                                           description: Text("Choose a process to see its details and end it."))
                }
            case .machine:
                if let part = store.part {
                    PartDetailView(part: part)
                } else {
                    ContentUnavailableView("No Part Selected", systemImage: "server.rack",
                                           description: Text("Choose a part of the machine to see its detail."))
                }
            }
        }
        // The expand button takes the leading place in the item's bar; the system's own sidebar button stays on the list.
        .toolbar(removing: .sidebarToggle)
    }
}

private struct WideKey: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    /// The window shows the list beside the item (iPad).
    var wide: Bool {
        get { self[WideKey.self] }
        set { self[WideKey.self] = newValue }
    }
}

/// The item's expand button (iPad): whether the item fills the window, and how to toggle it.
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

/// The expand button, at the leading edge of the item's bar on iPad (rule 19).
struct ExpandButton: ToolbarContent {
    let expansion: Expansion
    var body: some ToolbarContent {
        ToolbarItem(placement: .topBarLeading) {
            if let toggle = expansion.toggle {
                Button(action: toggle) {
                    Image(systemName: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                }
                .accessibilityLabel(expansion.expanded ? "Exit Full Screen" : "Full Screen")
            }
        }
    }
}

extension UIColor {
    /// The house bar's one fixed colour, no material: #F9F9F9 in light, #1C1C1E in dark (rule 1).
    static let solidBar = UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x1C / 255, green: 0x1C / 255, blue: 0x1E / 255, alpha: 1)
        : UIColor(red: 0xF9 / 255, green: 0xF9 / 255, blue: 0xF9 / 255, alpha: 1) }
}
