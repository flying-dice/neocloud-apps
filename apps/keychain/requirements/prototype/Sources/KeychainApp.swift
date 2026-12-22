// Keychain prototype: the passwords a NeoCloud node keeps, in plain iOS 18 SwiftUI, after iOS 18 Passwords: the accounts
// as places, the items, and an item's page where its password is shown only when asked for.
// System components and styles only: NavigationSplitView, List, Form, sheets, dialogs, the system blue tint.
//
// Launch arguments set the starting state, so the baselines and the spec reach it without taps:
//   -places          the accounts (iPhone: back from the list; iPad: the first column shown)
//   -item <id>       open an item            -account <name>   choose an account        -search <text>   find
//   -shown           its password shown      -asking           the keychain is answering (held)
//   -copied          its password copied     -delete           the delete confirmation   -deleting        delete held
//   -refuse-delete   the keychain refuses the delete
//   -add             New Item                 -draft <service> <account> [password]   typed into New Item
//   -submit          New Item submitted       -adding           New Item held while the keychain answers
//   -discard         New Item's Cancel with something typed
//   -opening  -unavailable  -failed  -empty   the keychain's states (story 014, 010, 001)
//   -mock-clipboard  use only the model’s in-memory clipboard for automated copies
//   -selftest        check the stories' rules and exit
import SwiftUI

@main
struct KeychainApp: App {
    @State private var store = Store()

    // Every screen's bar is the house bar (packages/shell/STYLE-GUIDE.md rule 1): one fixed colour, the same at the top of
    // the content as when it scrolls under, with the small title (each view sets .inline) and the screen's actions in it.
    // Its hairline shows only once content scrolls under it (rule 2). Search sits on the page under the bar (rule 3).
    init() {
        if ProcessInfo.processInfo.arguments.contains("-selftest") { MainActor.assumeIsolated { SelfTest.run() } }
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
            RootView().environment(store)
        }
    }
}

/// Where a launch argument puts the window, read once.
struct Launch {
    static let args = ProcessInfo.processInfo.arguments
    static func value(_ flag: String, _ offset: Int = 1) -> String? {
        args.firstIndex(of: flag).flatMap { args.indices.contains($0 + offset) ? args[$0 + offset] : nil }
    }
    static func has(_ flag: String) -> Bool { args.contains(flag) }
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    @Environment(\.scenePhase) private var scenePhase
    // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): three columns (the accounts, the items, the item). At rest the
    // accounts are hidden and the items sit beside the item; the items' sidebar button shows the accounts, and the item's
    // expand button hides the items so the item fills the window.
    @State private var columns = NavigationSplitViewVisibility.doubleColumn
    // On iPhone the split view is one stack that opens on All Items, with the accounts one step back (as Passwords and
    // Contacts open on their list).
    @State private var compactColumn = NavigationSplitViewColumn.content
    @State private var adding = false

    var body: some View {
        NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            PlacesView()
        } content: {
            ItemListView(adding: $adding, wide: windowSize == .regular)
        } detail: {
            NavigationStack {
                ItemView(adding: $adding)
            }
            .environment(\.expansion, Expansion(expanded: columns == .detailOnly,
                toggle: { withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly } }))
        }
        .navigationSplitViewStyle(.balanced)
        .onChange(of: store.selection) { _, selection in compactColumn = selection == nil ? .content : .detail }
        // Choosing a place shows its list; Back to the places clears the choice, which must not push forward again.
        .onChange(of: store.scope) { _, scope in if scope != nil { compactColumn = store.selection == nil ? .content : .detail } }
        // Story 004 and 005: leaving the app forgets a shown password and takes a copied one off the clipboard.
        .onChange(of: scenePhase) { _, phase in if phase != .active { store.forget() } }
        // The model's clipboard, mirrored to the system's; a password is marked concealed (story 005).
        .onChange(of: store.clipboard?.text) { _, text in
            guard !Launch.has("-mock-clipboard") else { return }
            if let clip = store.clipboard {
                UIPasteboard.general.setItems([[UIPasteboard.typeAutomatic: clip.text]],
                                              options: clip.concealed ? [.localOnly: true, .expirationDate: Date().addingTimeInterval(90)] : [:])
            } else if text == nil, UIPasteboard.general.hasStrings {
                UIPasteboard.general.items = []
            }
        }
        .sheet(isPresented: $adding) { AddItemView() }
        .onAppear(perform: applyLaunchArguments)
    }

    private func applyLaunchArguments() {
        if Launch.has("-opening") { store.open(as: .opening) }
        if Launch.has("-unavailable") { store.open(as: .unavailable("This node has no Secret Service running, so there is nowhere to keep passwords.")) }
        if Launch.has("-failed") { store.open(as: .failed) }
        if Launch.has("-empty") { store.empty() }
        if Launch.has("-asking") || Launch.has("-deleting") || Launch.has("-adding") { store.hold = true }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if let name = Launch.value("-account") { store.scope = .account(name) }
            // The places: on iPhone one step back from the list; on iPad the first column shown.
            // (On iPhone a chosen place pushes its list, so none is chosen while the places show, as after Back.)
            if Launch.has("-places") { if windowSize == .compact { store.scope = nil }; compactColumn = .sidebar; columns = .all }
            if let text = Launch.value("-search") { store.query = text }
            if let id = Launch.value("-item").flatMap(Int.init) { store.selection = id }
            if Launch.has("-refuse-delete"), let id = store.selection { store.refuseDelete = [id] }
            if Launch.has("-shown") || Launch.has("-asking") || Launch.has("-copied") {
                store.delay = 0
                store.show()
                if Launch.has("-copied") { DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { store.copyPassword() } }
            }
            if Launch.has("-deleting") || Launch.has("-refuse-delete") { store.delay = 0; store.delete() }
            if Launch.has("-add") || Launch.has("-draft") || Launch.has("-adding") || Launch.has("-discard") || Launch.has("-submit") {
                if let service = Launch.value("-draft") {
                    store.draft = Draft(service: service, account: Launch.value("-draft", 2) ?? "",
                                        password: Launch.value("-draft", 3).flatMap { $0.hasPrefix("-") ? nil : $0 } ?? "")
                }
                adding = true
            }
        }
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

extension UIColor {
    /// The house bar's one fixed colour, no material: #F9F9F9 in light, #1C1C1E in dark (STYLE-GUIDE rule 1).
    static let solidBar = UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x1C / 255, green: 0x1C / 255, blue: 0x1E / 255, alpha: 1)
        : UIColor(red: 0xF9 / 255, green: 0xF9 / 255, blue: 0xF9 / 255, alpha: 1) }
}
