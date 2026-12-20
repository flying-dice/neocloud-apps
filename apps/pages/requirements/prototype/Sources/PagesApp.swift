// Pages prototype: publish folders of this machine as sites, in plain iOS 18 SwiftUI, laid out as iOS 18 Settings
// (decisions/003): grouped pages of white rows on the grey ground, switches that act at once, values in grey, and a
// red action last. On iPad, three columns as iPadOS Notes (STYLE-GUIDE rule 19): places, the sites, the open site.
//
// Launch arguments set the starting state, as the web app's fixtures do:
//   -site <id>   open a site            -place <all|on|off|missing|log|settings>   show a place's page
//   -setting <port|docker>   with -place settings, that value's page   -draft <text>   what is typed on it
//   -another     on the Docker page, Another Machine chosen
//   -new         New Site               -edit (with -site)   Edit Site    -discard (with -edit)   ask to discard
//   -error <port|folder|hostname|clash>  New Site refused    -remove (with -site)   ask to remove
//   -search <text>   search the sites   -empty   no sites    -alloff   every site off
//   -stopped     the server isn't running   -restarting   it keeps restarting   -rebuilding   it is being rebuilt
//   -dockerdown  Docker doesn't answer  -remote   another machine's Docker   -stale   a refresh failed
//   -failed      Pages didn't load      -unavailable   this node can't host sites   -logfailed   the log couldn't be read
//   -hold        a change, once made, is held mid-rebuild (the site turning on or off stays so)
//   -turn <id>   turn that site on or off, as its switch does (with -hold, it stays turning on or off)
//   -swipe <id> <leading|trailing>   that site's row with its swipe actions open (SwipeCapture.swift)
//   -expanded    iPad: the site fills the window (the places are reached by a tap: Pages, or Show Sidebar on iPad)
//   -selftest    check the stories' rules, print PASS/FAIL, exit
import SwiftUI

@main
struct PagesApp: App {
    @State private var store = Store()

    // Every screen's bar is the house bar (packages/shell/STYLE-GUIDE.md rule 1): one fixed colour, the same at the top of
    // the content as when it scrolls under, the small title (.inline everywhere) and the screen's actions in it. Its
    // hairline shows only once content scrolls under it (rule 2).
    init() {
        if CommandLine.arguments.contains("-selftest") { exit(SelfTest.run() ? 0 : 1) }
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
    }

    var body: some Scene {
        WindowGroup { RootView().environment(store) }
    }
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    // iPad, as iPadOS Notes: at rest the places are hidden and the sites sit beside the open site; the list's sidebar
    // button shows the places, and the site's expand button hides the list so the site fills the window.
    @State private var columns = NavigationSplitViewVisibility.doubleColumn
    // iPhone: one stack, opening on All Sites with the places one step back, as Assistants opens on its list.
    @State private var compactColumn = NavigationSplitViewColumn.content

    private var wide: Bool { windowSize == .regular }

    var body: some View {
        @Bindable var store = store
        NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            PlacesView()
        } content: {
            // iPhone: Log and Settings push from the places, in place of the list. iPad: the list stays, showing the
            // last place of sites, and Log and Settings open in the item column beside it, as iOS 18 Settings opens a
            // sidebar page in its detail column (STYLE-GUIDE rule 19).
            switch store.place ?? .all {
            case .log where !wide: LogView()
            case .settings where !wide: SettingsView()
            case let place: SiteListView(place: place.isFilter ? place : store.listPlace, wide: wide)
            }
        } detail: {
            NavigationStack {
                if wide, store.place == .log {
                    LogView(wide: true)
                } else if wide, store.place == .settings {
                    SettingsView(wide: true)
                } else if let site = store.site(store.selection) {
                    SiteView(siteID: site.id, wide: windowSize == .regular)
                } else {
                    ContentUnavailableView("No Site Open", systemImage: "globe",
                                           description: Text(store.sites.isEmpty ? "Sites you add appear here." : "Choose a site from the list."))
                        .toolbar {
                            // iPad: Add Site top right of the rightmost panel, open site or not (STYLE-GUIDE rule 20).
                            if windowSize == .regular {
                                ToolbarItem(placement: .primaryAction) { AddSiteButton() }
                            }
                        }
                }
            }
            .environment(\.expansion, Expansion(expanded: columns == .detailOnly,
                toggle: { withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly } }))
        }
        .navigationSplitViewStyle(.balanced)
        .onChange(of: store.selection) { _, id in
            compactColumn = id == nil ? .content : .detail
            // iPad: opening a site from the list beside Log or Settings puts the site in the item column.
            if wide, id != nil, !(store.place?.isFilter ?? true) { store.place = store.listPlace }
        }
        .onChange(of: store.place) { _, place in
            if place != nil { compactColumn = .content }
            // iPad: Log and Settings take the item column, so no site stays highlighted in the list.
            if wide, let place, !place.isFilter { store.selection = nil }
        }
        .sheet(item: $store.sheet) { form in SiteFormView(form: form) }
        .onAppear(perform: applyLaunchArguments)
    }

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
        if args.contains("-empty") { store.sites = []; store.container = .absent; store.log = [] }
        if args.contains("-alloff") { for i in store.sites.indices { store.sites[i].enabled = false }; store.container = .absent; store.log = [] }
        if args.contains("-stopped") { store.container = .stopped }
        if args.contains("-restarting") { store.container = .restarting; store.serverProblem = "Port 8081 is already in use on this machine." }
        if args.contains("-rebuilding") { store.rebuilding = true }
        if args.contains("-hold") { store.rebuildDelay = nil }
        if args.contains("-dockerdown") { store.dockerDown = true; store.current = false }
        if args.contains("-remote") { store.docker = .remote("tcp://192.168.1.20:2375") }
        if args.contains("-stale") { store.stale = true }
        if args.contains("-failed") { store.load = .failed }
        if args.contains("-unavailable") { store.load = .unavailable; store.sites = []; store.container = .absent; store.log = [] }
        if args.contains("-logfailed") { store.logFailed = true }
        if let text = value("-search") { store.query = text }
        if let raw = value("-place"), let place = Place(rawValue: raw) { store.place = place }
        if args.contains("-expanded") { columns = .detailOnly }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if let id = value("-site").flatMap(Int.init) { store.selection = id }
            if args.contains("-new") { store.openAdd() }
            if let kind = value("-error") {
                var form = SiteForm()
                switch kind {
                case "folder":
                    form.input = Input(name: "Notes", folder: "/Users/me/Sites/notes", port: "8095")
                    form.refusal = Issue(field: .folder, message: "The folder is not there."); form.refusedFolder = form.input.folder
                case "hostname": form.input = Input(name: "Notes", folder: "/Users/me/Sites/notes", hostnames: "notes_home")
                case "clash": form.input = Input(name: "Notes", folder: "/Users/me/Sites/notes", port: "8081")
                default: form.input = Input(name: "Notes", folder: "/Users/me/Sites/notes", port: "80a")
                }
                store.sheet = form
            }
            if args.contains("-edit"), let site = store.site(store.selection) {
                store.openEdit(site)
                if args.contains("-discard") { store.sheet?.input.name += " and Journal" }
            }
            // XCUITest's tap on a Toggle row lands on its label, which doesn't flip it: the switch is flipped here.
            if let id = value("-turn").flatMap(Int.init), let site = store.site(id) { store.setEnabled(id, !site.enabled) }
            if let page = value("-setting").flatMap(SettingPage.init(rawValue:)) {
                store.openSetting(page)
                if args.contains("-another") { store.dockerChoice = .another }
                if let text = value("-draft") { if page == .port { store.draftPort = text } else { store.dockerDraft = text } }
            }
            if args.contains("-remove") { store.removing = store.site(store.selection) }
            if let id = value("-swipe").flatMap(Int.init) {
                let shown = store.visible(in: store.place ?? .all)
                if let item = shown.firstIndex(where: { $0.id == id }) {
                    let side = args.drop(while: { $0 != "-swipe" }).dropFirst(2).first
                    SwipeCapture.open(item: item, count: shown.count, leading: side != "trailing")
                }
            }
        }
    }
}

/// Add Site: + in the bar. Unavailable while a change is made, with 100 sites, or when the node can't host sites.
struct AddSiteButton: View {
    @Environment(Store.self) private var store
    var body: some View {
        Button { store.openAdd() } label: { Image(systemName: "plus") }
            .accessibilityLabel("Add Site")
            .disabled(!store.canAdd)
    }
}

/// The open site's expand button (iPad): whether the site fills the window, and how to toggle it.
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

extension Color {
    /// Red for words that refuse or warn, dark enough to read on the grouped ground: #D70015 in light (4.8:1 on
    /// #F2F2F7, where the system red is 3.2:1) and #FF6961 in dark (7.4:1 on black). Measured from the values.
    static let warningText = Color(uiColor: UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0xFF / 255, green: 0x69 / 255, blue: 0x61 / 255, alpha: 1)
        : UIColor(red: 0xD7 / 255, green: 0x00 / 255, blue: 0x15 / 255, alpha: 1) })
}
