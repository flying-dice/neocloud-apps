// Services prototype: the machine's background services, in plain iOS 18 SwiftUI, in the NeoCloud house look.
// Nearest iOS 18 app: Settings (a list of things, each opening a grouped page of switches, pop-up choices, read-only
// values and blue action rows, as Contacts' card has them), laid out on iPad as iPadOS Notes (STYLE-GUIDE rule 19).
//
// Launch arguments open each state directly, as the web's spec fixtures do:
//   -filter <all|running|stopped|failed|auto>   -search <text>   -service <name>   -scrolled (the service's page, at its end)
//   -busy (the open service is stopping)   -refused (its last change wasn't allowed)   -readonly (the manager only reports)
//   -removed (the open service was removed elsewhere)   -register (New Service)   -invalid (New Service, filled, with a problem)
//   -touched (New Service with only a name typed)
//   -loading   -failed   -nomanager   -empty   -stale   -nofailures (backup-sync is running)   -selftest (the model's checks, then exit)
import SwiftUI

@main
struct ServicesApp: App {
    @State private var store = Store()
    @State private var registering = false
    @State private var draft = Draft()

    init() {
        if ProcessInfo.processInfo.arguments.contains("-selftest") { SelfTest.run() }
        // The house bar (packages/shell/STYLE-GUIDE.md rules 1 and 2): one fixed colour, no material, the same at the top
        // of the content as when it scrolls under; at the top it ends cleanly, with no hairline. Small titles only.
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
            RootView(registering: $registering, draft: $draft)
                .environment(store)
                .onAppear(perform: applyLaunchArguments)
        }
    }

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
        if args.contains("-readonly") { store.manager.changes = false }
        if args.contains("-loading") { store.phase = .loading }
        if args.contains("-failed") { store.phase = .failed; store.services = [] }
        if args.contains("-nomanager") {
            store.services = []
            store.manager = Manager(available: false, problem: "This machine has no service manager running (systemd isn’t booted), so there are no services to show.", kind: "", changes: false)
        }
        if args.contains("-empty") { store.services = [] }
        if args.contains("-nofailures"), let i = store.services.firstIndex(where: { $0.label == "backup-sync" }) {
            store.services[i].state = .running; store.services[i].detail = "Up 5 hours"
        }
        if args.contains("-stale") { store.staleSince = Calendar.current.date(bySettingHour: 9, minute: 38, second: 0, of: Date()) }
        if let f = value("-filter").flatMap(Filter.init(rawValue:)) { store.filter = f }
        if let q = value("-search") { store.query = q }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if let s = value("-service") { store.choose(s) }
            if args.contains("-busy"), let s = store.selection { store.work[s] = .stopping }
            if args.contains("-refused") { store.refusal = .notAllowed }
            if args.contains("-removed"), let s = store.selection { store.reload(store.services.filter { $0.label != s }) }
            if args.contains("-invalid") {
                draft = Draft(name: "report mailer", program: "/opt/reports/mail", arguments: "--weekly",
                              description: "Mails the weekly usage report", startsAutomatically: true, restart: .onFailure, delay: "5")
            }
            if args.contains("-touched") { draft = Draft(name: "report-mailer") }
            if args.contains("-register") || args.contains("-invalid") || args.contains("-touched") { registering = true }
        }
    }
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    @Binding var registering: Bool
    @Binding var draft: Draft
    // iPad, as iPadOS Notes (rule 19): Filters, the list, the open service. At rest Filters is hidden and the list sits
    // beside the service; the list's sidebar button shows Filters, the service's expand button hides the list.
    @State private var columns = NavigationSplitViewVisibility.doubleColumn
    // iPhone: one stack, Filters › list › service. It opens on the list, with Filters behind its back button.
    @State private var compactColumn = NavigationSplitViewColumn.content

    var body: some View {
        @Bindable var store = store
        NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            FiltersView()
        } content: {
            ServiceListView(add: add, wide: windowSize == .regular)
        } detail: {
            NavigationStack {
                ServiceDetailView(add: add)
            }
            .environment(\.expansion, Expansion(expanded: columns == .detailOnly,
                toggle: { withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly } }))
        }
        .navigationSplitViewStyle(.balanced)
        .onChange(of: store.selection) { _, selection in compactColumn = selection == nil ? .content : .detail }
        .onChange(of: store.filter) { _, _ in compactColumn = store.selection == nil ? .content : compactColumn }
        .sheet(isPresented: $registering) { RegisterView(draft: $draft, isPresented: $registering) }
        // A change that didn't work: an alert, as iOS tells what the person must know (rule 18; decisions/003).
        .alert(store.refusal?.title ?? "", isPresented: Binding(get: { store.refusal != nil && !registering }, set: { if !$0 { store.refusal = nil } })) {
            Button("OK") { store.refusal = nil }
        } message: { Text(store.refusal?.message ?? "") }
    }

    /// New Service: only where the manager registers services.
    private var add: (() -> Void)? {
        store.manager.available && store.manager.changes && store.phase == .ready ? { draft = Draft(); registering = true } : nil
    }
}

/// The open service's expand button (iPad): whether it fills the window, and how to toggle it.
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
    /// The house bar's one fixed colour: #F9F9F9 in light, #1C1C1E in dark (STYLE-GUIDE rule 1).
    static let solidBar = UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x1C / 255, green: 0x1C / 255, blue: 0x1E / 255, alpha: 1)
        : UIColor(red: 0xF9 / 255, green: 0xF9 / 255, blue: 0xF9 / 255, alpha: 1) }
}

extension ServiceState {
    /// The state's colour and symbol, always beside its word. Symbols are ones the kit bundles, so the web can show them.
    var tint: Color {
        switch self {
        case .running: .green
        case .starting, .stopping: .blue
        case .paused: .orange
        case .stopped, .unknown: .gray
        case .failed: .red
        }
    }
    var symbol: String {
        switch self {
        case .running: "play.fill"
        case .starting, .stopping: "arrow.clockwise"
        case .paused: "pause.fill"
        case .stopped: "square.fill"
        case .failed: "exclamationmark.triangle.fill"
        case .unknown: "ellipsis"
        }
    }
}

/// A state as a Settings-style icon: its symbol in white on a rounded square of its colour.
struct StateTile: View {
    let state: ServiceState
    var size: CGFloat = 30
    var body: some View {
        Image(systemName: state.symbol)
            .font(.system(size: size * 0.45, weight: .semibold))
            .foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(state.tint.gradient, in: RoundedRectangle(cornerRadius: size * 0.225, style: .continuous))
            .accessibilityHidden(true)   // the state's word beside it is what's read
    }
}
