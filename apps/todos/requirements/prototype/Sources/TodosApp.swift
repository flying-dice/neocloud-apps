// Todos prototype: a to-do app in plain iOS 18 SwiftUI, designed after iOS 18 Reminders in the NeoCloud house style
// (packages/shell/STYLE-GUIDE.md; requirements/decisions/001-reminders-is-the-nearest-app.md).
// System components and styles only: NavigationSplitView, List, Form, sheets, alerts and menus, the system blue tint.
//
// Launch arguments set the starting state, as the web app's spec steps do:
//   -place <today|scheduled|all|flagged|completed|list id>   open a place (the app opens on Today)
//   -overview      iPhone: the overview of all lists     -query <words>   search the overview
//   -todo <id>     open a todo's details                 -calendar        …with its days of the month shown
//   -adding        a new todo being typed in place       -newtodo         New Todo (from the overview)
//   -newlist       New List     -listinfo <id>   List Info     -deletelist <id>   the question before deleting a list
//   -failed        the todos didn't load                 -refused         a change the node refused
//   -nolists       no lists at all                       -selftest        print each story's rules, PASS or FAIL, and exit
//   -draft <text>  with -adding: what's typed in the new row          -name <text>   with -newlist: the name typed in
//   -titlerefused  with -todo: its title was left blank, so the old one is back and says why
//   -sidebar       iPad: Lists shown beside the list, as the list's sidebar button shows it
import SwiftUI

@main
struct TodosApp: App {
    @State private var store = Store()
    @State private var sheet: SheetRoute?

    // Every screen's bar is the house bar (STYLE-GUIDE rule 1): one fixed colour, the same at the top of the content as
    // when it scrolls under, with a small title. Its hairline shows only once content scrolls under it (rule 2).
    init() {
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
        if CommandLine.arguments.contains("-selftest") {
            let ok = MainActor.assumeIsolated { SelfTest.run() }
            exit(ok ? 0 : 1)
        }
    }

    var body: some Scene {
        WindowGroup {
            RootView(sheet: $sheet)
                .environment(store)
                .onAppear(perform: applyLaunchArguments)
        }
    }

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
        if args.contains("-nolists") { store.loadEmpty() } else { store.loadSample() }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if let place = value("-place") {
                store.place = Int(place).map(Place.list) ?? SmartList(rawValue: place).map(Place.smart) ?? .smart(.today)
            }
            if args.contains("-overview") || value("-query") != nil { store.place = nil }
            if let query = value("-query") { store.query = query }
            if let id = value("-todo").flatMap(Int.init) { store.todoID = id; store.calendarShown = args.contains("-calendar") }
            if let draft = value("-draft") { store.draft = draft }
            if args.contains("-adding") { store.adding = true }
            if args.contains("-titlerefused") { store.titleRefusedShown = true }
            if let name = value("-name") { store.pendingListName = name }
            if args.contains("-newtodo") { sheet = .newTodo }
            if args.contains("-newlist") { sheet = .newList }
            if let id = value("-listinfo").flatMap(Int.init) { sheet = .listInfo(id) }
            if let id = value("-deletelist").flatMap(Int.init) { store.deletingList = id }
            if args.contains("-failed") { store.failed = true }
            if args.contains("-refused") { store.refused = "The node didn’t answer, so “Sort the toolbox” wasn’t completed. Check your connection, then try again." }
        }
    }
}

enum SheetRoute: Identifiable, Hashable {
    case newTodo, newList, listInfo(Int)
    var id: String { "\(self)" }
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    @Environment(\.undoManager) private var undoManager
    @Binding var sheet: SheetRoute?
    // iPad, as iPadOS Notes (rule 19): Lists, the open list, the open todo. At rest Lists is hidden and the list sits
    // beside the todo; the list's sidebar button shows Lists, and the todo's expand button hides the list.
    @State private var columns = NavigationSplitViewVisibility.doubleColumn
    // On iPhone the split view is one stack: Lists › a list › a todo. It opens on Today (decision 003).
    @State private var compactColumn = NavigationSplitViewColumn.content

    private var expansion: Expansion {
        Expansion(expanded: columns == .detailOnly,
                  toggle: { withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly } },
                  sidebarShown: columns == .all,
                  toggleSidebar: { withAnimation { columns = columns == .all ? .doubleColumn : .all } })
    }

    var body: some View {
        @Bindable var store = store
        NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            ListsView(sheet: $sheet, wide: windowSize == .regular)
                // Rule 19: the sidebar button is the list's own (TodoListView), so the todo's bar has only the expand
                // arrows, which the system's button would otherwise join once the list is hidden.
                .toolbar(removing: .sidebarToggle)
        } content: {
            TodoListView(sheet: $sheet, wide: windowSize == .regular)
                .environment(\.expansion, expansion)
        } detail: {
            NavigationStack {
                TodoDetailView()
            }
            .environment(\.expansion, expansion)
        }
        .navigationSplitViewStyle(.balanced)
        .onAppear {
            if CommandLine.arguments.contains("-sidebar") {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { if windowSize == .regular { columns = .all } }
            }
        }
        .onChange(of: store.todoID) { _, id in
            if id != nil { compactColumn = .detail } else if store.place != nil { compactColumn = .content }
            // The expand arrows go with the todo (rule 19): a todo closed while it filled the window gives the list back.
            if id == nil && columns == .detailOnly { withAnimation { columns = .doubleColumn } }
        }
        .onChange(of: store.place) { _, place in
            compactColumn = place == nil ? .sidebar : (store.todoID != nil ? .detail : .content)
            // The overview asked for on iPad (search, a launch argument): the Lists column shows.
            if place == nil && windowSize == .regular { withAnimation { columns = .all } }
        }
        .environment(\.wideWindow, windowSize == .regular)
        // Adding in place from the todo's bar (iPad) needs the list beside it.
        .onChange(of: store.adding) { _, adding in if adding && columns == .detailOnly { withAnimation { columns = .doubleColumn } } }
        .sheet(item: $sheet) { route in
            switch route {
            case .newTodo: NewTodoView()
            case .newList: ListEditorView(listID: nil)
            case .listInfo(let id): ListEditorView(listID: id)
            }
        }
        // Story 008: asked by the list's name, Cancel first, Delete in red (iOS 18 Reminders' words).
        .alert("Delete list “\(store.deletingList.flatMap { store.list($0)?.name } ?? "")”?",
               isPresented: Binding(get: { store.deletingList != nil }, set: { if !$0 { store.deletingList = nil } })) {
            Button("Cancel", role: .cancel) { store.deletingList = nil }
            Button("Delete", role: .destructive) { if let id = store.deletingList { store.deleteList(id) }; store.deletingList = nil }
        } message: { Text("This will delete all todos in this list.") }
        // Story 009, decision 006: a refused change is told in an alert, never a banner or toast.
        .alert("Change Not Saved", isPresented: Binding(get: { store.refused != nil }, set: { if !$0 { store.refused = nil } })) {
            Button("OK", role: .cancel) { store.refused = nil }
            Button("Try Again") { store.refused = nil }
        } message: { Text(store.refused ?? "") }
        // Story 006, decision 005: Undo Delete with ⌘Z or a shake, as iOS 18; nothing passing on screen.
        .onChange(of: store.deletions) { _, _ in
            undoManager?.registerUndo(withTarget: store) { $0.undoDelete() }
            undoManager?.setActionName("Delete")
        }
    }
}

/// The todo's expand button (iPad): whether the todo fills the window, and how to toggle it.
struct Expansion {
    var expanded = false
    var toggle: (() -> Void)? = nil
    /// The Lists column, shown and hidden by the sidebar button at the leading edge of the list's bar.
    var sidebarShown = false
    var toggleSidebar: (() -> Void)? = nil
}
private struct ExpansionKey: EnvironmentKey { static let defaultValue = Expansion() }
private struct WideWindowKey: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    /// The window shows columns side by side (an iPad, not a narrow window).
    var wideWindow: Bool {
        get { self[WideWindowKey.self] }
        set { self[WideWindowKey.self] = newValue }
    }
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
