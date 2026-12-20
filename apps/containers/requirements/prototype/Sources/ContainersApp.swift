// Containers prototype: Docker's containers, stacks, images, volumes and networks, and the app's image recipes, in plain
// iOS 18 SwiftUI in the house style (packages/shell/STYLE-GUIDE.md). Modelled on iOS 18 Files: places in grouped rows,
// the place's items in a plain list, an item's card; Connect to Docker is Files' Connect to Server.
//
// Launch arguments set the starting state, as the web app's fixtures do:
//   -places                 the places (iPhone: one step back from All Containers)
//   -place <p>              open a place: all, stack:<name>, images, volumes, networks, recipes
//   -container <id>  -image <id>  -volume <name>  -network <name>  -recipe <id>    open an item
//   -logs  -output          push the container's logs, the recipe's build output
//   -new  -edit  -duplicate  -invalid   the container's settings (new, of the open one, a copy; with problems)
//   -pull  -pulling  -new-volume  -new-network  -new-recipe  -edit-recipe  -connect   the other sheets and states
//   -remove  -failure  -busy [<id>]  -building  -show-values   a confirmation, an alert, work in progress, revealed values
//   -prune  -pruned         a place's prune, asked and done (Images, Volumes); -cancelled-pull  -cancelled-build
//   -gone                   the open container removed outside the app; -discard  a recipe's unsaved changes, closing
//   -bad-gateway            New Network with a valid subnet and a gateway outside it
//   -unreachable  -failed  -empty  -remote   Docker can't be reached; the node didn't answer; Docker holds nothing;
//                           another Docker is in use
//   -limited                the node's Docker lists and inspects containers only (story 025), as today's provider
//   -stack-failure          the web stack stopped, and Docker refusing app-gateway when it starts (story 006)
//   -remove-stack           a stack's removal, asked; -recreate  Edit's "saving recreates", asked
//   -create-failure         New Container refused by Docker ("web" is taken); -duplicate-name  a recipe named as another
//   -selftest               run the model's rules, print PASS/FAIL per criterion and exit
import SwiftUI

@main
struct ContainersApp: App {
    @State private var store = Store()
    @State private var sheet: SheetRoute?

    // Every screen's bar is the house bar (STYLE-GUIDE rule 1): one fixed colour, the same at the top of the content as
    // when it scrolls under, with the small title (each view sets .inline) and the screen's actions in it. Its hairline
    // shows only once content scrolls under it (rule 2). No large titles. Search sits on the page (PageSearchBar).
    init() {
        if ProcessInfo.processInfo.arguments.contains("-selftest") { SelfTest.run() }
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
        WindowGroup {
            RootView(sheet: $sheet)
                .environment(store)
                .onAppear(perform: applyLaunchArguments)
        }
    }

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
        if args.contains("-unreachable") { store.unreachable = Samples.unreachable }
        if args.contains("-empty") { store.containers = [] }
        if args.contains("-failed") { store.failed = true }
        if args.contains("-remote") { store.address = "tcp://build-box.node.internal:2376" }
        if args.contains("-limited") { store.allowed = [] }
        if args.contains("-stack-failure") {
            for i in store.containers.indices where store.containers[i].stack == "web" {
                store.containers[i].state = .stopped; store.containers[i].status = "Exited (0) 10 minutes ago"
            }
            store.refusals["app-gateway"] = Samples.port80InUse
        }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if let p = value("-place") {
                switch p {
                case "images": store.place = .images
                case "volumes": store.place = .volumes
                case "networks": store.place = .networks
                case "recipes": store.place = .recipes
                case let s where s.hasPrefix("stack:"): store.place = .stack(String(s.dropFirst(6)))
                default: store.place = .all
                }
            }
            // iPhone: the places, one step back. iPad: the places column beside the list (RootView).
            if args.contains("-places") && UIDevice.current.userInterfaceIdiom == .phone { store.place = nil }
            if let id = value("-container").flatMap(Int.init) { store.selection = .container(id) }
            if let id = value("-image").flatMap(Int.init) { store.place = .images; store.selection = .image(id) }
            if let name = value("-volume") { store.place = .volumes; store.selection = .volume(name) }
            if let name = value("-network") { store.place = .networks; store.selection = .network(name) }
            if let id = value("-recipe").flatMap(Int.init) {
                store.place = .recipes; store.selection = .recipe(id)
                if args.contains("-building"), let i = store.recipes.firstIndex(where: { $0.id == id }) {
                    store.recipes[i].building = true
                    store.recipes[i].output = Array(store.recipes[i].output.prefix(3))
                }
            }
            // -busy <id> marks a container in the list as changing; -busy alone, the open one.
            if args.contains("-busy"), let id = value("-busy").flatMap(Int.init) ?? value("-container").flatMap(Int.init) { store.busy = [id] }
            if args.contains("-cancelled-build"), let id = value("-recipe").flatMap(Int.init), let i = store.recipes.firstIndex(where: { $0.id == id }) {
                store.recipes[i].cancelled = true
                store.recipes[i].output = Array(store.recipes[i].output.prefix(3)) + ["Cancelled."]
            }
            if args.contains("-pulling") { store.place = .images; store.pulling = ("postgres:17.2", 0.42) }
            if args.contains("-cancelled-pull") { store.place = .images }
            if args.contains("-failure") { store.failure = Failure(title: "Couldn’t Start “object-store”", words: Samples.portInUse) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
                if args.contains("-cancelled-pull") { store.cancelledPull = "postgres:17.2" }
                // The open container is removed outside the app (story 020).
                if args.contains("-gone"), let id = value("-container").flatMap(Int.init) { store.containers.removeAll { $0.id == id } }
                if args.contains("-logs"), let id = value("-container").flatMap(Int.init) { store.path = [.logs(id)] }
                if args.contains("-output"), let id = value("-recipe").flatMap(Int.init) { store.path = [.output(id)] }
                if args.contains("-new") { sheet = .newContainer(nil) }
                if args.contains("-edit"), let id = value("-container").flatMap(Int.init) { sheet = .edit(id) }
                if args.contains("-duplicate"), let id = value("-container").flatMap(Int.init) { sheet = .duplicate(id) }
                if args.contains("-pull") { sheet = .pull }
                if args.contains("-new-volume") { sheet = .newVolume }
                if args.contains("-new-network") { sheet = .newNetwork }
                if args.contains("-new-recipe") { sheet = .recipe(nil) }
                if args.contains("-edit-recipe"), let id = value("-recipe").flatMap(Int.init) { sheet = .recipe(id) }
                if args.contains("-connect") { sheet = .connect }
            }
        }
    }
}

/// The sheets: the container's settings (new, edit, duplicate), Pull Image, New Volume, New Network, a recipe (new or
/// edit), and Connect to Docker.
enum SheetRoute: Identifiable, Hashable {
    case newContainer(String?), edit(Int), duplicate(Int), pull, newVolume, newNetwork, recipe(Int?), connect
    var id: String { "\(self)" }
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    @Binding var sheet: SheetRoute?
    // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): the places, the place's list and the item. At rest the places are
    // hidden and the list sits beside the item; the list's sidebar button shows the places, and the item's expand
    // button hides the list so the item fills the window.
    @State private var columns = NavigationSplitViewVisibility.doubleColumn
    // iPhone: one stack, opening on All Containers with the places one step back (as Files opens in a location).
    @State private var compactColumn = NavigationSplitViewColumn.content

    var body: some View {
        @Bindable var store = store
        Group {
            if let reason = store.unreachable {
                // Docker can't be reached: one page, nothing pretending to work (story 017).
                NavigationStack { UnreachableView(reason: reason, sheet: $sheet) }
            } else {
                NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
                    PlacesView(sheet: $sheet)
                } content: {
                    PlaceListView(sheet: $sheet, wide: windowSize == .regular)
                } detail: {
                    NavigationStack(path: $store.path) {
                        DetailView(sheet: $sheet, wide: windowSize == .regular)
                            .navigationDestination(for: Page.self) { page in
                                switch page {
                                case .logs(let id): LogsView(containerID: id)
                                case .output(let id): BuildOutputView(recipeID: id)
                                }
                            }
                    }
                    .environment(\.expansion, Expansion(expanded: columns == .detailOnly,
                        toggle: { withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly } }))
                }
                .navigationSplitViewStyle(.balanced)
            }
        }
        .onChange(of: store.selection) { _, selection in
            store.path = []
            compactColumn = selection == nil ? .content : .detail
        }
        .onChange(of: store.place) { _, place in
            compactColumn = place == nil ? .sidebar : .content
            if place != nil, windowSize == .regular, columns == .all { columns = .doubleColumn }
        }
        .onAppear {
            if store.place == nil { compactColumn = .sidebar }
            if ProcessInfo.processInfo.arguments.contains("-places") && windowSize == .regular { columns = .all }
        }
        .sheet(item: $sheet) { route in
            switch route {
            case .newContainer(let image): ContainerFormView(mode: .create, original: Container.blank(id: store.nextID, image: image ?? ""))
            case .edit(let id): if let c = store.container(id) { ContainerFormView(mode: .edit, original: c) }
            case .duplicate(let id):
                if let c = store.container(id) { ContainerFormView(mode: .duplicate, original: c.copy(id: store.nextID, taken: store.containers.map(\.name))) }
            case .pull: PullImageView()
            case .newVolume: NewVolumeView()
            case .newNetwork: NewNetworkView()
            case .recipe(let id): RecipeFormView(original: id.flatMap { id in store.recipes.first { $0.id == id } })
            case .connect: ConnectView()
            }
        }
        // A refusal from Docker: what was being done, then Docker's words, with Copy (story 019, decision 003).
        .alert(store.failure?.title ?? "", isPresented: Binding(get: { store.failure != nil && sheet == nil }, set: { if !$0 { store.failure = nil } }),
               presenting: store.failure) { failure in
            Button("Copy") { UIPasteboard.general.string = failure.words }
            Button("OK") {}.keyboardShortcut(.defaultAction)
        } message: { failure in Text(failure.message) }
    }
}

extension Container {
    static func blank(id: Int, image: String) -> Container {
        Container(id: id, name: "", image: image, state: .created, status: "Created", command: "", restart: "no", networks: ["bridge"])
    }
    /// A copy (story 009): a free name, no host ports, not started.
    func copy(id: Int, taken: [String]) -> Container {
        var c = self
        c = Container(id: id, name: Rules.copyName(of: name, taken: taken), image: image, state: .created, status: "Created",
                      stack: nil, command: command, entrypoint: entrypoint, restart: restart, retries: retries,
                      ports: ports.map { var p = $0; p.host = nil; p.address = ""; return p }, mounts: mounts, networks: networks,
                      variables: variables, labels: labels, workdir: workdir, user: user, hostname: hostname)
        return c
    }
}

/// The item's expand button (iPad, rule 19): whether the item fills the window, and how to toggle it.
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
