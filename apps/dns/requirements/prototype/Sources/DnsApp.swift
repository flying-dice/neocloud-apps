// DNS prototype: the names a home network's DNS server answers for, and the server itself, in plain iOS 18 SwiftUI.
// Nearest iOS 18 app: Settings (a service's page with its switch, its status and its settings, each setting on a page
// of its own), with the names as a list of items beside their detail, as iPadOS Notes lays out places, list and item.
// On iPad, Names is three columns as Notes; the log and the settings are two columns as Settings (decision 005).
//
// Launch arguments set the starting state, so the baselines and the spec reach each one without taps:
//   -places          the DNS page (iPhone: back from Names; iPad: the places column shown)
//   -name <id>       open a name                 -open log|port|upstream|docker   open that page
//   -new             New Name                    -draft <name>   New Name with this name typed (and left)
//   -discard         ask to discard the draft    -delete         ask to delete the open name
//   -search <text>   search the names            -empty          no names       -failed   the names didn't load
//   -state off|turningOn|turningOff|remaking|notRunning|olderSettings|restarting|docker|unavailable   the server's state
//   -removed         the open name is removed elsewhere (by an agent or another window) once it is on screen
//   -portDraft <text>   the Port page with this typed           -selftest   check the model's rules and exit
import SwiftUI

@main
struct DnsApp: App {
    @State private var store = Store()
    @State private var nav = Navigation()

    // Every screen's bar is the house bar (packages/shell/STYLE-GUIDE.md): one fixed colour, the same at the top of the
    // content as when it scrolls under, with the small title (each view sets .inline) and the screen's actions in it.
    // Its hairline shows only once content scrolls under it; at the top the bar ends cleanly. No large titles. Search
    // sits on the page under the bar (PageSearchBar), not in the bar's drawer.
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
                .environment(nav)
                .onAppear(perform: applyLaunchArguments)
        }
    }

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
        if args.contains("-empty") { store.records = [] }
        if args.contains("-failed") { store.loadFailed = true }
        if let text = value("-search") { store.query = text }
        switch value("-state") {
        case "off": store.state = .off; store.hasContainer = false
        case "turningOn": store.state = .turningOn
        case "turningOff": store.state = .turningOff
        case "remaking": store.state = .remaking
        case "notRunning": store.state = .trouble(.notRunning, reason: "Port 53 is already taken on this machine.")
        case "olderSettings": store.state = .trouble(.olderSettings, reason: nil)
        case "restarting": store.state = .trouble(.restarting, reason: nil)
        case "docker": store.state = .dockerUnreachable; store.settings.docker = "tcp://192.168.1.5:2375"
        case "unavailable": store.state = .unavailable
        default: break
        }
        // After the window is up: a stack pushes, and a split view shows its columns, only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if args.contains("-places") { nav.showPlaces() }
            if let id = value("-name").flatMap(Int.init) { nav.open(.name(id)) }
            if let page = value("-open").flatMap(Page.init(rawValue:)) { nav.open(.page(page)) }
            if let text = value("-portDraft") { nav.portDraft = text }
            if args.contains("-new") || value("-draft") != nil {
                nav.draft = NameDraft(name: value("-draft") ?? "", touched: value("-draft") != nil ? [.name] : [])
                nav.adding = true
            }
        }
        // Questions only once what they ask about is on screen (a pushed detail, a sheet).
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) {
            if args.contains("-discard") { nav.askDiscard = true }
            if args.contains("-delete") { nav.askDelete = true }
            if args.contains("-removed"), case .name(let id) = nav.open { store.removeElsewhere(id) }
        }
    }
}

/// The pages the DNS page opens besides Names.
enum Page: String, Hashable { case log, port, upstream, docker }

/// What the rightmost panel (iPad), or the top of the stack (iPhone), shows.
enum Open: Hashable { case name(Int), page(Page) }

enum Field: Hashable { case name, address }

/// New Name's typing, kept while the sheet is up. `touched`: the fields the person has left or pressed Return in,
/// whose problems may now show (never while typing, story 004).
struct NameDraft: Equatable {
    var name = ""
    var address = ""
    var subdomains = false
    var touched: Set<Field> = []
    /// A refusal from the store (a repeat, the 501st); cleared by the next change.
    var refusal: String? = nil
    var isEmpty: Bool { name.trimmingCharacters(in: .whitespaces).isEmpty && address.trimmingCharacters(in: .whitespaces).isEmpty && !subdomains }
    var problem: String? {
        refusal ?? (touched.contains(.name) ? Rules.nameProblem(name) : nil) ?? (touched.contains(.address) ? Rules.addressProblem(address) : nil)
    }
    var canAdd: Bool {
        !name.trimmingCharacters(in: .whitespaces).isEmpty && !address.trimmingCharacters(in: .whitespaces).isEmpty
            && Rules.nameProblem(name) == nil && Rules.addressProblem(address) == nil && refusal == nil
    }
}

/// Where the person is: shared by the iPhone's stack and the iPad's columns, so one launch argument opens either.
@Observable
final class Navigation {
    /// iPhone: the stack above the DNS page. It opens on Names, with the DNS page one step back.
    var path: [Route] = [.names]
    /// iPad: what the rightmost panel shows, and whether the places column is out.
    var open: Open? = nil
    var placesShown = false
    var expanded = false
    var adding = false
    var draft = NameDraft()
    var askDiscard = false
    var askDelete = false
    var portDraft: String? = nil

    enum Route: Hashable { case names, name(Int), page(Page) }

    func showPlaces() { path = []; placesShown = true }

    /// Names chosen in the DNS page: on iPad, back to the three columns with the places put away.
    func showNames() {
        path = [.names]
        if case .page = open { open = nil }
        placesShown = false
    }

    func open(_ target: Open) {
        open = target
        switch target {
        case .name(let id): path = [.names, .name(id)]
        case .page(let page): path = [.page(page)]
        }
        // As iPadOS Notes in portrait: choosing a name puts the places column away. A page opens beside the DNS page
        // instead, as Settings (PadRoot), so the places stay.
        if case .name = target { placesShown = false }
    }

    /// A name chosen from the list (or another address of the open one): replaces what the panel shows.
    func choose(_ id: Int) {
        open = .name(id)
        if case .name = path.last { path[path.count - 1] = .name(id) } else { path = [.names, .name(id)] }
    }

    /// The open thing is gone, or done with: back to the list (iPhone) or the empty panel (iPad).
    func close() {
        open = nil
        if let last = path.last, last != .names { path.removeLast() }
    }

    /// A setting saved: on iPhone back to the DNS page, where its row shows the new value (decision 003). On iPad the
    /// DNS page is already beside it, so the page stays open and the row changes there.
    func saved() {
        if case .page = path.last { path.removeLast() }
    }
}

struct RootView: View {
    @Environment(\.horizontalSizeClass) private var width

    var body: some View {
        // As iPadOS Notes: three columns where the window is wide enough (STYLE-GUIDE rule 19), one stack where it isn't.
        if width == .compact { PhoneRoot() } else { PadRoot() }
    }
}

/// iPhone: one stack. It opens on Names; the DNS page (the server and its settings) is one step back.
struct PhoneRoot: View {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav

    var body: some View {
        @Bindable var nav = nav
        NavigationStack(path: $nav.path) {
            ServerView(wide: false)
                .navigationDestination(for: Navigation.Route.self) { route in
                    switch route {
                    case .names: NamesView(wide: false)
                    case .name(let id): NameDetailView(id: id)
                    case .page(let page): PageView(page: page)
                    }
                }
        }
        .newNameSheet()
    }
}

/// iPad. Names: three columns as iPadOS Notes (STYLE-GUIDE rule 19): the DNS page (hidden at rest), Names, and the open
/// name. At rest the sidebar button is the split view's own, at the leading edge of Names' bar; while the places are out
/// it is at the leading edge of the DNS column's bar (HideSidebarItem). In portrait the places push the list and the
/// name aside (the name keeps its width), as UIKit's displace does, rather than squeezing it.
/// The log or a setting: two columns as iPadOS Settings: the DNS page with that row highlighted beside the page, since
/// neither is one of Names' items (decision 005). Choosing Names in the DNS page brings the three columns back.
struct PadRoot: View {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav

    var body: some View {
        Group {
            if case .page(let page) = nav.open {
                NavigationSplitView(columnVisibility: .constant(.all)) {
                    ServerView(wide: true)
                        // As Settings: the sidebar stays; no button hides it.
                        .toolbar(removing: .sidebarToggle)
                } detail: {
                    NavigationStack { PageView(page: page) }
                }
                .navigationSplitViewStyle(.balanced)
            } else {
                @Bindable var nav = nav
                let columns = Binding<NavigationSplitViewVisibility>(
                    get: { nav.expanded ? .detailOnly : nav.placesShown ? .all : .doubleColumn },
                    set: { nav.placesShown = $0 == .all; nav.expanded = $0 == .detailOnly })
                NavigationSplitView(columnVisibility: columns) {
                    ServerView(wide: true)
                        // While the places are out the column's own button stands in for the system's, which is
                        // removed there so landscape's tiled layout can't show two.
                        .toolbar(removing: nav.placesShown ? .sidebarToggle : nil)
                        .toolbar { if nav.placesShown { HideSidebarItem() } }
                } content: {
                    NamesView(wide: true)
                } detail: {
                    NavigationStack { DetailColumn() }
                }
                .modifier(ColumnsStyle(placesShown: nav.placesShown))
            }
        }
        .newNameSheet()
    }
}

/// At rest the list sits beside the name (balanced: tiled). With the places out, the system's own layout: all three
/// tiled in landscape; in portrait the places push the list and the name aside and dim the name, which keeps its width
/// (UIKit's displace, as the kit's nc-split-view-controller does below 1000 points), instead of squeezing it to a
/// sliver. Tapping the dimmed name puts the places away.
struct ColumnsStyle: ViewModifier {
    let placesShown: Bool
    func body(content: Content) -> some View {
        if placesShown { content.navigationSplitViewStyle(.automatic) } else { content.navigationSplitViewStyle(.balanced) }
    }
}

/// The sidebar button while the places are out (rule 19): at the leading edge of the DNS column's bar, as Chats' Filters
/// and the kit's nc-split-view-controller put it in the first visible column's bar. SwiftUI's displace layout draws no
/// button there in portrait, so the column carries its own, with the system's name and identifier and Notes' shortcut
/// (Control-Command-S). Tapping the dimmed panel is a second way.
struct HideSidebarItem: ToolbarContent {
    @Environment(Navigation.self) private var nav
    var body: some ToolbarContent {
        ToolbarItem(placement: .topBarLeading) {
            // The system button's own box (52.5 × 44 at 5 points in, measured beside it on Names' bar at rest), so the
            // web's sidebar button is checked against the same frame in either column.
            Button { withAnimation { nav.placesShown = false } } label: {
                Image(systemName: "sidebar.left").offset(x: 4).frame(width: 44.5, height: 36)
            }
                .offset(x: -11)
                .accessibilityLabel("Hide Sidebar")
                .accessibilityIdentifier("ToggleSidebar")
                .keyboardShortcut("s", modifiers: [.command, .control])
        }
    }
}

/// The rightmost panel of Names: the open name, or nothing open. New Name sits top right of it (rule 20), and the
/// expand button at its leading edge hides the list (rule 19).
struct DetailColumn: View {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav

    var body: some View {
        Group {
            switch nav.open {
            case .name(let id): NameDetailView(id: id)
            default:
                ContentUnavailableView("No Name Selected", systemImage: "globe",
                                       description: Text("Choose a name to see what the server answers for it."))
                    .navigationTitle("")
            }
        }
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button { withAnimation { nav.expanded.toggle() } } label: {
                    Image(systemName: nav.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                }
                .accessibilityLabel(nav.expanded ? "Exit Full Screen" : "Full Screen")
            }
            ToolbarItem(placement: .primaryAction) {
                Button { nav.draft = NameDraft(); nav.adding = true } label: { Image(systemName: "plus") }
                    .accessibilityLabel("New Name")
            }
        }
    }
}

/// One of the DNS page's own pages.
struct PageView: View {
    let page: Page
    var body: some View {
        switch page {
        case .log: LogView()
        case .port: PortView()
        case .upstream: UpstreamView()
        case .docker: DockerView()
        }
    }
}

extension UIColor {
    /// The house bar's one fixed colour, no material: #F9F9F9 in light, #1C1C1E in dark (STYLE-GUIDE rule 1).
    static let solidBar = UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x1C / 255, green: 0x1C / 255, blue: 0x1E / 255, alpha: 1)
        : UIColor(red: 0xF9 / 255, green: 0xF9 / 255, blue: 0xF9 / 255, alpha: 1) }
}

/// A Settings-style icon: a symbol in white on a rounded square of its colour.
struct Tile: View {
    let symbol: String
    let color: Color
    var body: some View {
        Image(systemName: symbol)
            .font(.system(size: 15, weight: .medium))
            .foregroundStyle(.white)
            .frame(width: 29, height: 29)
            .background(color.gradient, in: RoundedRectangle(cornerRadius: 6.5, style: .continuous))
            .accessibilityHidden(true)
    }
}
