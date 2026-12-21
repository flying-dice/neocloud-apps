// Projects prototype: a project's issues by status and its pages, in plain iOS 18 SwiftUI, laid out as Reminders
// (decisions/001-nearest-app-is-reminders.md) in the house style (packages/shell/STYLE-GUIDE.md).
// System components only: NavigationSplitView, List, Form, Picker, sheets, alerts, confirmation dialogs and menus, the
// system blue tint.
//
// Launch arguments open each state directly, as the spec (spec/screens.json) and the baselines need:
//   -project <KEY>   open a project's issues          -columns   its issues side by side, as a board
//   -pages           the project's pages               -issue <KEY-N>   open an issue
//   -page <KEY/ID>   open a page                       -edit   editing it   -dirty   with a change typed
//   -stale           an agent changed it meanwhile     -gone   it was deleted meanwhile
//   -new-page        a new page, ready to write        -adding   a new issue's title being typed
//   -new-project     New Project                       -delete-project   asking to delete the open project
//   -search <text>   search the projects               -sidebar   iPad: the projects column shown too
//   -name <text> -key <text>   New Project's fields, typed     -loading   the projects still loading
//   -empty   no projects     -failed   the projects didn't load     -error   a move failed
//   -selftest        check every story's rules, print PASS or FAIL for each, and exit
import SwiftUI

@main
struct ProjectsApp: App {
    @State private var model: AppModel
    @State private var columns: NavigationSplitViewVisibility
    @State private var compactColumn: NavigationSplitViewColumn

    init() {
        // The prototype's clock stops at launch, so every sample time reads the same in every capture; the web is given
        // the same clock (the spec's launchedAt).
        let launch = Date()
        Store.clock = { launch }
        if ProcessInfo.processInfo.arguments.contains("-selftest") { exit(SelfTest.run() ? 0 : 1) }

        // The house bar (STYLE-GUIDE rules 1 and 2): one fixed colour, no material, the same at the top of the content
        // as when it scrolls under; its hairline shows only once content scrolls under it. Titles are small (.inline).
        let bar = UINavigationBarAppearance()
        bar.configureWithOpaqueBackground()
        bar.backgroundColor = .solidBar
        let edge = UINavigationBarAppearance()
        edge.configureWithOpaqueBackground()
        edge.backgroundColor = .solidBar
        edge.shadowColor = .clear
        UINavigationBar.appearance().standardAppearance = bar
        UINavigationBar.appearance().scrollEdgeAppearance = edge
        UINavigationBar.appearance().compactAppearance = bar
        UINavigationBar.appearance().compactScrollEdgeAppearance = edge

        let (model, columns, compact) = Self.launchState()
        _model = State(initialValue: model)
        _columns = State(initialValue: columns)
        _compactColumn = State(initialValue: compact)
    }

    var body: some Scene {
        WindowGroup {
            RootView(columns: $columns, compactColumn: $compactColumn)
                .environment(model)
        }
    }

    /// The state the launch arguments ask for.
    private static func launchState() -> (AppModel, NavigationSplitViewVisibility, NavigationSplitViewColumn) {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
        let model = AppModel(store: args.contains("-empty") ? Store() : sampleStore())
        var compact = NavigationSplitViewColumn.sidebar
        if let key = value("-project") { model.open(project: key); compact = .content }
        if args.contains("-columns") { model.setView(.columns) }
        if args.contains("-pages") { model.show(.pages); compact = .content }
        if let key = value("-issue"), let (p, _) = model.store.find(issue: key) {
            model.open(project: model.store.projects[p].key)
            model.item = .issue(key.uppercased())
            compact = .detail
        }
        if let ref = value("-page"), let slash = ref.firstIndex(of: "/"), let id = Int(ref[ref.index(after: slash)...]) {
            let key = String(ref[..<slash])
            model.open(project: key)
            model.show(.pages)
            model.item = .page(key, id)
            compact = .detail
            if args.contains("-edit") || args.contains("-dirty") || args.contains("-stale") || args.contains("-gone") { model.edit(page: id) }
            if args.contains("-dirty") { model.draft?.title = "Design Principles" }
            if args.contains("-stale") || args.contains("-gone") { model.draft?.body += "\n\nOne more line, typed just now." }
            if args.contains("-stale") { model.draft?.changedElsewhere = true }
            if args.contains("-gone") { model.draft?.deletedElsewhere = true }
        }
        if args.contains("-new-page") { model.show(.pages); model.newPage(); compact = .detail }
        if args.contains("-adding") { model.adding = true; compact = .content }
        if args.contains("-new-project") { model.newProject = true }
        if args.contains("-delete-project") { model.confirmDelete = model.project; compact = .content }
        if let text = value("-search") { model.query = text }
        if args.contains("-failed") { model.failed = true }
        if args.contains("-loading") { model.loading = true; compact = .sidebar }
        if args.contains("-error") {
            model.failure = Failure(title: "Couldn’t Move WEB-4", message: "The node didn’t answer. Check your connection, then try again.")
        }
        // At rest on iPad the projects column is hidden and the list sits beside the item (STYLE-GUIDE rule 19); the
        // spec shows it with the list's Show Sidebar, as a person does.
        return (model, args.contains("-sidebar") ? .all : .doubleColumn, compact)
    }
}

struct RootView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.horizontalSizeClass) private var windowSize
    @Binding var columns: NavigationSplitViewVisibility
    @Binding var compactColumn: NavigationSplitViewColumn
    /// The iPad's columns while a project's board is shown: the projects (hidden at rest) and the board.
    @State private var boardColumns = NavigationSplitViewVisibility.detailOnly

    /// On iPad, a project's issues as a board take the window beside the projects: the list and item columns become one,
    /// and an issue opens over the board, as on a phone (decision 008).
    private var board: Bool {
        windowSize == .regular && model.showsProject && model.segment == .issues && model.current?.view == .columns
    }

    var body: some View {
        Group {
            if board { boardSplit } else { split }
        }
        .sheet(isPresented: Bindable(model).newProject) { NewProjectView(openProject: openProject) }
        // One alert for deleting a project, presented by the window, whichever column asked: a column the split view
        // hides can't present it (on iPad the hidden projects column swallowed it).
        .deleteProjectAlert()
        .alert(model.failure?.title ?? "", isPresented: Binding(get: { model.failure != nil }, set: { if !$0 { model.failure = nil } }),
               presenting: model.failure) { _ in
            Button("OK") { model.failure = nil }
        } message: { failure in Text(failure.message) }
    }

    // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): the projects, a project's issues or pages, and the open issue or
    // page. At rest the projects are hidden and the list sits beside the item; the list's sidebar button shows them, and
    // the item's expand button hides the list. On iPhone the three are one stack: Projects › a project › an item.
    private var split: some View {
        @Bindable var model = model
        return NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            // Choosing a project (or a search result) shows it: on iPhone it is pushed; on iPad the projects column makes
            // way for the list and the item, as iPadOS Notes' folders do.
            ProjectsView(wide: windowSize == .regular, openProject: openProject)
        } content: {
            ProjectView(wide: windowSize == .regular)
        } detail: {
            NavigationStack(path: $model.path) {
                DetailView(wide: windowSize == .regular)
                    .navigationDestination(for: Item.self) { item in ItemView(item: item, wide: windowSize == .regular) }
            }
            .environment(\.expansion, Expansion(expanded: columns == .detailOnly,
                toggle: { withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly } }))
        }
        .navigationSplitViewStyle(.balanced)
        .onChange(of: model.item) { _, item in
            model.path = []
            if windowSize == .compact { compactColumn = item == nil ? .content : .detail }
        }
    }

    // iPad with the board: two columns, the projects (hidden at rest, shown by the board's sidebar button) and the board,
    // whose bar is the project's, ⋯ then add (rules 4 and 20: it is the rightmost panel). An issue is pushed over the
    // board and Back returns to it where it was (story 004).
    private var boardSplit: some View {
        NavigationSplitView(columnVisibility: $boardColumns) {
            ProjectsView(wide: true, openProject: openProject)
        } detail: {
            NavigationStack(path: Binding(get: { model.item.map { [$0] } ?? [] }, set: { model.item = $0.last })) {
                ProjectView(wide: false)
                    .navigationDestination(for: Item.self) { item in ItemView(item: item, wide: false) }
            }
        }
        .navigationSplitViewStyle(.balanced)
    }

    private func openProject() {
        if windowSize == .compact { compactColumn = .content } else { withAnimation { columns = .doubleColumn; boardColumns = .detailOnly } }
    }
}

/// The item's expand button (iPad): whether the item fills the window, and how to toggle it.
struct Expansion {
    var expanded = false
    var toggle: (() -> Void)?
}
private struct ExpansionKey: EnvironmentKey { static let defaultValue = Expansion() }
extension EnvironmentValues {
    var expansion: Expansion {
        get { self[ExpansionKey.self] }
        set { self[ExpansionKey.self] = newValue }
    }
}

extension UIColor {
    /// The house bar's one fixed colour, no material: #F9F9F9 in light, #1C1C1E in dark (STYLE-GUIDE rule 1).
    static let solidBar = UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x1C / 255, green: 0x1C / 255, blue: 0x1E / 255, alpha: 1)
        : UIColor(red: 0xF9 / 255, green: 0xF9 / 255, blue: 0xF9 / 255, alpha: 1) }
}

/// A project's colour, from the fixed rotation (story 002).
extension Project {
    var tint: Color { [Color.blue, .purple, .orange, .green, .pink, .teal, .indigo, .red][colour % 8] }
}
