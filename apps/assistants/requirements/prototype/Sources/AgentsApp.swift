import SwiftUI

@main
struct AgentsApp: App {
    @State private var store = Store()

    // Every screen's bar is the house bar (packages/shell/STYLE-GUIDE.md): one fixed colour, the same at the top of the
    // content as when it scrolls under, with the small title (the list views set .inline) and the screen's actions in it.
    // Its hairline shows only once content scrolls under it; at the top the bar ends cleanly. No large titles. Search
    // sits on the page under the bar (PageSearchBar), not in the bar's drawer.
    init() {
        // One fixed colour, no material: #F9F9F9 in light, #1C1C1E in dark.
        let solid = UIColor { $0.userInterfaceStyle == .dark
            ? UIColor(red: 0x1C / 255, green: 0x1C / 255, blue: 0x1E / 255, alpha: 1)
            : UIColor(red: 0xF9 / 255, green: 0xF9 / 255, blue: 0xF9 / 255, alpha: 1) }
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
        WindowGroup { RootView().environment(store) }
    }
}

/// Contacts' layout: Lists, then the agents in the chosen list, then an agent's card.
/// On iPhone it opens on All Agents with Lists one step back, as Contacts opens on its list of contacts.
struct RootView: View {
    @Environment(Store.self) private var store
    @State private var column: NavigationSplitViewColumn = .content
    @State private var visibility: NavigationSplitViewVisibility = .all

    var body: some View {
        @Bindable var store = store
        NavigationSplitView(columnVisibility: $visibility, preferredCompactColumn: $column) {
            ListsView()
        } content: {
            AgentListView()
        } detail: {
            if let agent = store.agent(store.selection) {
                AgentCardView(agentID: agent.id)
            } else {
                ContentUnavailableView("No Assistant Selected", systemImage: "person.crop.circle")
            }
        }
        .navigationSplitViewStyle(.balanced)
        // On iPhone: choosing an agent shows its card, choosing a kind shows its agents. Going back clears the choice,
        // which must not push forward again.
        .onChange(of: store.selection) { _, id in column = id == nil ? .content : .detail }
        .onChange(of: store.scope) { _, scope in if scope != nil { column = .content } }
        .onAppear {
          // Launch arguments for captures: -agent <id> opens a card, -lists shows Lists, -new opens New Agent,
          // -edit (with -agent) opens its form, -logs its logs, -failed the list's Try Again.
          // After the window is up: a collapsed split view pushes a selection only once it is on screen.
          DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            let args = ProcessInfo.processInfo.arguments
            if let i = args.firstIndex(of: "-agent"), i + 1 < args.count, let id = Int(args[i + 1]) { store.selection = id }
            if args.contains("-lists") { column = .sidebar }
            if args.contains("-failed") { store.failed = true }
          }
        }
    }
}
