import SwiftUI

@main
struct AgentsApp: App {
    @State private var store = Store()

    // Every screen's bar is iOS 12's: the bar material (translucent, blurring what scrolls under it) with its hairline,
    // the same at the top of the content as when it scrolls under, with the small title in it (the list views set
    // .inline). An installed
    // web app can't put its own bar above iOS 27's fade, so the design keeps clear of it (apps/pwadebug's Findings).
    init() {
        let bar = UINavigationBarAppearance()
        bar.configureWithDefaultBackground()
        UINavigationBar.appearance().standardAppearance = bar
        UINavigationBar.appearance().scrollEdgeAppearance = bar
        UINavigationBar.appearance().compactAppearance = bar
        UINavigationBar.appearance().compactScrollEdgeAppearance = bar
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
