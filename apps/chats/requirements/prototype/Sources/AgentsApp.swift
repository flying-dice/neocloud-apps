// Chats prototype: conversations with agents in plain iOS 18 SwiftUI. Agents themselves are managed in a separate
// Contacts-style Agents app; here they are only chosen to start a chat.
// System components and styles only: NavigationSplitView, List, Form, sheets, alerts and menus, the system blue tint.
//
// Launch arguments set the starting state, as the web app's ?scenario= does:
//   -chat <id>   open a chat        -compose   New Chat        -agent <id>   New Chat addressed to an agent
//   -filter <id> open a filter (archived, deleted…)   -failed   the chats didn't load
//   -attach      the open chat has two attachments    -error    the last send failed
import SwiftUI

@main
struct AgentsApp: App {
    @State private var store = Store()
    @State private var sheet: SheetRoute?

    // Every screen's bar is the house bar (packages/shell/STYLE-GUIDE.md): one fixed colour, the same at the top of the
    // content as when it scrolls under, with the small title (the list views set .inline) and the screen's actions in it.
    // Its hairline shows only once content scrolls under it; at the top the bar ends cleanly. No large titles. Search
    // sits on the page under the bar (PageSearchBar), not in the bar's drawer.
    init() {
        // One fixed colour, no material: #F9F9F9 in light, #1C1C1E in dark.
        let solid = UIColor.solidBar
        let bar = UINavigationBarAppearance()
        bar.configureWithOpaqueBackground()
        bar.backgroundColor = solid
        // At the top of the content the bar ends cleanly: its material, but no hairline (the line shows once content
        // scrolls under it).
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
            RootView(sheet: $sheet)
                .environment(store)
                .onAppear(perform: applyLaunchArguments)
        }
    }

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> Int? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? Int(args[$0 + 1]) : nil } }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if let id = value("-chat") { store.selection = .chat(id) }
            if let id = value("-agent") { sheet = .compose(id) }
            if args.contains("-compose") { sheet = .compose(nil) }
            if let i = args.firstIndex(of: "-filter"), i + 1 < args.count, let filter = Filter(rawValue: args[i + 1]) { store.filter = filter }
            if args.contains("-failed") { store.failed = true }
            if args.contains("-error") { store.error = "The assistant didn’t answer. Check that its container is running, then try again." }
            if args.contains("-attach"), let id = value("-chat") { store.attachments[.chat(id)] = ["screenshot.png", "src/"] }
        }
    }
}

enum SheetRoute: Identifiable, Hashable {
    /// New Chat, addressed to an agent already when one is given.
    case compose(Int?)
    var id: String { "\(self)" }
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    @Binding var sheet: SheetRoute?
    // iPad, as iPadOS Notes: three columns (Filters, the Chats list, the conversation). At rest Filters is hidden and
    // the list sits beside the conversation; the list's sidebar button shows Filters, and the conversation's expand
    // button hides the list so the conversation fills the window (stories/001-hide-the-chat-list.md).
    @State private var columns = NavigationSplitViewVisibility.doubleColumn
    // On iPhone the split view is one stack: choosing a row (or a launch argument) shows the detail column.
    @State private var compactColumn = NavigationSplitViewColumn.content

    var body: some View {
        @Bindable var store = store
        NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            FiltersView()
                // While Filters is out the column's own button stands in for the system's, which is removed there so
                // landscape's tiled layout can't show two.
                .toolbar(removing: columns == .all ? .sidebarToggle : nil)
                .toolbar { if columns == .all { HideSidebarItem(columns: $columns) } }
        } content: {
            SidebarView(sheet: $sheet, wide: windowSize == .regular)
        } detail: {
            NavigationStack {
                DetailView(sheet: $sheet)
            }
            .environment(\.expansion, Expansion(expanded: columns == .detailOnly,
                toggle: { withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly } }))
        }
        .modifier(ColumnsStyle(filtersShown: columns == .all))
        .onChange(of: store.selection) { _, selection in compactColumn = selection == nil ? .content : .detail }
        .onChange(of: store.filter) { _, filter in if filter != nil { compactColumn = .content } }
        .sheet(item: $sheet) { route in
            if case .compose(let agent) = route { NewChatView(recipient: agent, sheet: $sheet) }
        }
    }
}

/// At rest the list sits beside the conversation (balanced: tiled). With Filters out, the system's own layout: all three
/// tiled where they fit; otherwise (portrait, and landscape on the smaller iPads) Filters pushes the list and the
/// conversation aside and dims the conversation, which keeps its width (UIKit's displace), instead of squeezing it until
/// its bar items overlap. Tapping the dimmed conversation puts Filters away. As DNS's places.
struct ColumnsStyle: ViewModifier {
    let filtersShown: Bool
    func body(content: Content) -> some View {
        if filtersShown { content.navigationSplitViewStyle(.automatic) } else { content.navigationSplitViewStyle(.balanced) }
    }
}

/// The sidebar button while Filters is out (rule 19): at the leading edge of Filters' bar. SwiftUI's displace layout
/// draws no button there in portrait, so the column carries its own, with the system's name, identifier and frame, and
/// Notes' shortcut (Control-Command-S).
struct HideSidebarItem: ToolbarContent {
    @Binding var columns: NavigationSplitViewVisibility
    var body: some ToolbarContent {
        ToolbarItem(placement: .topBarLeading) {
            // The system button's own box (52.5 × 44 at 5 points in), so the web's sidebar button is checked against
            // the same frame in either column.
            Button { withAnimation { columns = .doubleColumn } } label: {
                Image(systemName: "sidebar.left").offset(x: 4).frame(width: 44.5, height: 36)
            }
                .offset(x: -11)
                .accessibilityLabel("Hide Sidebar")
                .accessibilityIdentifier("ToggleSidebar")
                .keyboardShortcut("s", modifiers: [.command, .control])
        }
    }
}

/// The conversation's expand button (iPad): whether the conversation fills the window, and how to toggle it.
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
    /// The house bar's one fixed colour, no material: #F9F9F9 in light, #1C1C1E in dark (STYLE-GUIDE rule 1). Every bar
    /// uses it, the system's and the conversation's own header alike.
    static let solidBar = UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x1C / 255, green: 0x1C / 255, blue: 0x1E / 255, alpha: 1)
        : UIColor(red: 0xF9 / 255, green: 0xF9 / 255, blue: 0xF9 / 255, alpha: 1) }
}
