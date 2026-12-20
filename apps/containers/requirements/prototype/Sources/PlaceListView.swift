// The open place's items, as a Files location lists its files: a plain list on the white ground, each item's picture,
// its name over a grey line, and the count at the foot. Search sits on the page under the bar.
import SwiftUI

struct PlaceListView: View {
    @Environment(Store.self) private var store
    @Binding var sheet: SheetRoute?
    /// The window shows the item beside the list (an iPad): the place's + then sits top right of the item's panel
    /// (STYLE-GUIDE rule 20), not here. The list's own column reports a compact width there, so RootView says.
    var wide = false
    @State private var query = ""
    @State private var removing: Int?
    @State private var removingStack: String?
    @State private var pruningImages = false
    @State private var pruningVolumes = false
    /// What a prune removed (stories 013, 015), said at the foot of the list where it happened (rule 18), until the person
    /// leaves the place. The list scrolls the foot into view as it is said, so it is never below the fold or under the
    /// home indicator (decision 009), and VoiceOver reads it.
    @State private var freed: String?

    private func matches(_ texts: String?...) -> Bool {
        query.isEmpty || texts.compactMap { $0 }.contains { $0.localizedCaseInsensitiveContains(query) }
    }

    var body: some View {
        @Bindable var store = store
        let place = store.place ?? .all
        let shared = store.shares(place)
        ScrollViewReader { proxy in
        List(selection: $store.selection) {
            if !store.failed && shared { switch place {
            case .all, .stack: containerRows(place)
            case .images: imageRows
            case .volumes: volumeRows
            case .networks: networkRows
            case .recipes: recipeRows
            } }
        }
        .listStyle(.plain)
        .scrollBounceBehavior(.basedOnSize)
        .onChange(of: freed) { _, note in
            guard let note else { return }
            withAnimation { proxy.scrollTo(Self.foot, anchor: .bottom) }
            AccessibilityNotification.Announcement(note).post()
        }
        }
        .overlay { emptyState(place) }
        // A place this node's Docker doesn't share has nothing to search (story 025).
        .pageSearch($query, shown: shared)
        .navigationTitle(place.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                moreMenu(place)
                // iPhone: the place's primary action is the outermost item of the list's bar (rule 4).
                // A stack has none: nothing can be added to what Compose made. Nor has a place whose adding this node's
                // Docker doesn't share (story 025).
                if !wide && store.canAdd(to: place) { AddButton(place: place, sheet: $sheet) }
            }
        }
        .removeContainerDialog($removing)
        .confirmationDialog("Remove “\(removingStack ?? "")”?", isPresented: Binding(get: { removingStack != nil }, set: { if !$0 { removingStack = nil } }),
                            titleVisibility: .visible) {
            Button("Remove Stack", role: .destructive) { if let s = removingStack { store.removeStack(s) }; removingStack = nil }
        } message: {
            let n = store.containers(in: .stack(removingStack ?? "")).count
            Text("This removes its \(n) containers and its network. Its volumes stay.")
        }
        .confirmationDialog("Remove \(store.dangling.count) dangling images?", isPresented: $pruningImages, titleVisibility: .visible) {
            Button("Remove Dangling Images", role: .destructive) { freed = "Freed \(megabytes(store.pruneImages()))" }
        } message: { Text("They free about \(store.dangling.reduce(0) { $0 + $1.size }) MB. Images with a name or a container stay.") }
        .confirmationDialog("Remove \(store.unusedVolumes.count) unused volumes?", isPresented: $pruningVolumes, titleVisibility: .visible) {
            Button("Remove Unused Volumes", role: .destructive) {
                let n = store.unusedVolumes.count
                store.volumes.removeAll(where: \.users.isEmpty)
                freed = "Removed \(count(n, "volume"))"
            }
        } message: { Text("Their data is deleted: \(store.unusedVolumes.map(\.name).joined(separator: ", ")).") }
        .onChange(of: store.place) { _, _ in freed = nil; store.cancelledPull = nil }
        .onAppear(perform: applyLaunchArguments)
    }

    private static let foot = "foot"

    // MARK: Containers

    @ViewBuilder private func containerRows(_ place: Place) -> some View {
        let all = store.containers(in: place)
        let shown = all.filter { matches($0.name, $0.image) }
        ForEach(shown) { container in
            ContainerRow(container: container, busy: store.busy.contains(container.id), chevron: !wide)
                .tag(Selection.container(container.id))
                .accessibilityIdentifier("container-\(container.id)")
                // One step, nothing asked (story 005, decision 004): a full swipe from the leading edge starts or stops.
                // What this node's Docker doesn't share isn't offered (story 025): no swipe, no hold menu, as iOS 18 Files
                // leaves New Folder out of a place that can't hold one. The card says why.
                .swipeActions(edge: .leading, allowsFullSwipe: true) {
                    if store.can(.control) {
                        Button { store.toggle(container.id) } label: {
                            Label(container.state.isUp ? "Stop" : "Start", systemImage: container.state.isUp ? "square.fill" : "play.fill")
                        }
                        .tint(container.state.isUp ? .gray : .green)
                    }
                }
                .swipeActions(edge: .trailing) {
                    if store.can(.change) {
                        Button(role: .destructive) { removing = container.id } label: { Label("Remove", systemImage: "trash") }
                    }
                }
                .contextMenu { ContainerMenu(container: container, sheet: $sheet, removing: $removing) }
        }
        if !shown.isEmpty && query.isEmpty {
            footer("\(all.count) containers, \(all.filter { $0.state == .running }.count) running")
        }
    }

    // MARK: Images, volumes, networks, recipes

    @ViewBuilder private var imageRows: some View {
        if let pull = store.pulling {
            // The pull in progress, first (story 012), with Cancel (story 023).
            HStack(spacing: 12) {
                PlaceTile(symbol: Place.images.symbol, tint: .imageTile)
                VStack(alignment: .leading, spacing: 6) {
                    Text("Pulling \(pull.reference)").lineLimit(1)
                    ProgressView(value: pull.progress).accessibilityLabel("Pull progress")
                }
                Text("\(Int(pull.progress * 100))%").font(.subheadline).foregroundStyle(.secondary).monospacedDigit()
                Button { store.cancelledPull = pull.reference; store.pulling = nil } label: { Image(systemName: "xmark.circle.fill").font(.title3).foregroundStyle(.secondary) }
                    .buttonStyle(.borderless).accessibilityLabel("Cancel Pull")
            }
            .padding(.vertical, 4)
            .selectionDisabled()
        }
        if let cancelled = store.cancelledPull, store.pulling == nil {
            // A cancelled pull says so where it was (story 023, rule 18); what Docker already held stays.
            ItemRow(symbol: Place.images.symbol, tint: .danglingTile, title: cancelled, dim: true, detail: "Pull cancelled", chevron: false)
                .selectionDisabled()
        }
        let shown = store.images.filter { matches($0.reference, $0.digest) }
        ForEach(shown) { image in
            ItemRow(symbol: Place.images.symbol, tint: image.reference == nil ? .danglingTile : .imageTile,
                    title: image.reference ?? "Dangling image", dim: image.reference == nil,
                    detail: "\(megabytes(image.size)) · \(image.age) · \(uses(image.users.count))", chevron: !wide)
                .tag(Selection.image(image.id))
        }
        if !shown.isEmpty && query.isEmpty {
            footer("\(store.images.count) images, \(megabytes(store.images.reduce(0) { $0 + $1.size }))", note: freed)
        }
    }

    @ViewBuilder private var volumeRows: some View {
        let shown = store.volumes.filter { matches($0.name) }
        ForEach(shown) { volume in
            ItemRow(symbol: Place.volumes.symbol, tint: .volumeTile, title: volume.name,
                    detail: "\(volume.driver) · \(volume.created) · \(uses(volume.users.count))", chevron: !wide)
                .tag(Selection.volume(volume.name))
        }
        if !shown.isEmpty && query.isEmpty { footer("\(store.volumes.count) volumes", note: freed) }
    }

    @ViewBuilder private var networkRows: some View {
        let shown = store.networks.filter { matches($0.name, $0.subnet) }
        ForEach(shown) { network in
            ItemRow(symbol: Place.networks.symbol, tint: .networkTile, title: network.name,
                    detail: ([network.driver, network.subnet].filter { !$0.isEmpty } + [count(network.containers.count, "container")]).joined(separator: " · "),
                    chevron: !wide)
                .tag(Selection.network(network.name))
        }
        if !shown.isEmpty && query.isEmpty { footer("\(store.networks.count) networks") }
    }

    @ViewBuilder private var recipeRows: some View {
        let shown = store.recipes.filter { matches($0.name) }.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
        ForEach(shown) { recipe in
            ItemRow(symbol: Place.recipes.symbol, tint: .recipeTile, title: recipe.name, detail: recipe.summary, busy: recipe.building,
                    chevron: !wide)
                .tag(Selection.recipe(recipe.id))
        }
        if !shown.isEmpty && query.isEmpty { footer("\(store.recipes.count) recipes") }
    }

    // MARK: The bar, the foot, the empty states

    /// The place's ⋯ menu (rule 4): a stack's actions, or removing what's unused.
    @ViewBuilder private func moreMenu(_ place: Place) -> some View {
        switch place {
        case .stack(let name) where store.can(.control) || store.can(.change):
            Menu {
                if store.can(.control) {
                    Button { store.startStack(name) } label: { Label("Start Stack", systemImage: "play.fill") }
                    Button { store.stopStack(name) } label: { Label("Stop Stack", systemImage: "square.fill") }
                    Button { for c in store.containers(in: place) { store.restart(c.id) } } label: { Label("Restart Stack", systemImage: "arrow.clockwise") }
                }
                if store.can(.change) {
                    Divider()
                    Button(role: .destructive) { removingStack = name } label: { Label("Remove Stack…", systemImage: "trash") }
                }
            } label: { Label("More", systemImage: "ellipsis.circle") }
        case .images where store.can(.images):
            Menu {
                Button(role: .destructive) { pruningImages = true } label: { Label("Remove Dangling Images…", systemImage: "trash") }
                    .disabled(store.dangling.isEmpty)
            } label: { Label("More", systemImage: "ellipsis.circle") }
        case .volumes where store.can(.volumes):
            Menu {
                Button(role: .destructive) { pruningVolumes = true } label: { Label("Remove Unused Volumes…", systemImage: "trash") }
                    .disabled(store.unusedVolumes.isEmpty)
            } label: { Label("More", systemImage: "ellipsis.circle") }
        default: EmptyView()
        }
    }

    /// The count at the foot of the list, as Files' "12 items", and under it what a prune just removed.
    private func footer(_ text: String, note: String? = nil) -> some View {
        VStack(spacing: 2) {
            Text(text)
            if let note { Text(note) }
        }
        .font(.footnote).foregroundStyle(.secondary).frame(maxWidth: .infinity)
        .listRowSeparator(.hidden).selectionDisabled().padding(.vertical, 6)
        .accessibilityElement(children: .combine)
        .id(Self.foot)
    }

    /// -prune asks to remove the place's unused things; -pruned shows the list after they went.
    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        if args.contains("-remove-stack") {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { if case .stack(let name) = store.place { removingStack = name } }
        }
        guard args.contains("-prune") || args.contains("-pruned") else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) {
            let images = store.place == .images
            if args.contains("-prune") { if images { pruningImages = true } else { pruningVolumes = true } }
            else if images { freed = "Freed \(megabytes(store.pruneImages()))" }
            else {
                let n = store.unusedVolumes.count
                store.volumes.removeAll(where: \.users.isEmpty)
                freed = "Removed \(count(n, "volume"))"
            }
        }
    }

    @ViewBuilder private func emptyState(_ place: Place) -> some View {
        if store.failed {
            // The node didn't answer (story 025): not the same as Docker being unreachable, nor as an empty Docker.
            ContentUnavailableView {
                Label("Containers Didn’t Load", systemImage: "exclamationmark.triangle")
            } description: {
                Text("The node didn’t answer. Check your connection, then try again.")
            } actions: {
                Button("Try Again") { store.failed = false }.buttonStyle(.bordered)
            }
        } else if !store.shares(place) {
            // A place this node's Docker doesn't share says so where the person looks for it, rather than reading as
            // empty or failing (story 025): told apart from "No Images" and from "Didn’t Load".
            ContentUnavailableView {
                Label("\(place.title) Aren’t Shared", systemImage: place.symbol)
            } description: {
                Text("This node’s Docker doesn’t share its \(place.title.lowercased()) with Containers. The node’s operator decides what it shares.")
            }
        } else {
            emptyPlace(place)
        }
    }

    @ViewBuilder private func emptyPlace(_ place: Place) -> some View {
        let empty: Bool = {
            switch place {
            case .all, .stack: store.containers(in: place).filter { matches($0.name, $0.image) }.isEmpty
            case .images: store.images.filter { matches($0.reference, $0.digest) }.isEmpty && store.pulling == nil
            case .volumes: store.volumes.filter { matches($0.name) }.isEmpty
            case .networks: store.networks.filter { matches($0.name, $0.subnet) }.isEmpty
            case .recipes: store.recipes.filter { matches($0.name) }.isEmpty
            }
        }()
        if empty {
            if !query.isEmpty {
                ContentUnavailableView.search(text: query)
            } else if place == .all {
                // No containers: say so, and offer to make one (story 001).
                ContentUnavailableView {
                    Label("No Containers", systemImage: Place.all.symbol)
                } description: {
                    Text("Containers you create, or start with Compose, appear here.")
                } actions: {
                    if store.can(.change) { Button("New Container") { sheet = .newContainer(nil) }.buttonStyle(.bordered) }
                }
            } else {
                ContentUnavailableView("No \(place.title)", systemImage: place.symbol)
            }
        }
    }

    private func uses(_ n: Int) -> String { n == 0 ? "Unused" : count(n, "container") }
}

func count(_ n: Int, _ noun: String) -> String { "\(n) \(noun)\(n == 1 ? "" : "s")" }
func megabytes(_ mb: Int) -> String { mb >= 1000 ? String(format: "%.1f GB", Double(mb) / 1000) : "\(mb) MB" }

extension Recipe {
    var summary: String {
        if building { return "Building…" }
        if cancelled { return "Build cancelled" }
        switch last {
        case .never: return "Not built yet"
        case .succeeded(let when): return "Built \(when)"
        case .failed(let when, _): return "Build failed \(when.lowercased())"
        }
    }
}

/// The place's primary action (rules 4 and 20): New Container, Pull Image, New Volume, New Network or New Recipe.
struct AddButton: View {
    let place: Place
    @Binding var sheet: SheetRoute?
    var body: some View {
        Button {
            switch place {
            case .all: sheet = .newContainer(nil)
            case .stack: break
            case .images: sheet = .pull
            case .volumes: sheet = .newVolume
            case .networks: sheet = .newNetwork
            case .recipes: sheet = .recipe(nil)
            }
        } label: { Label(place.add, systemImage: "plus") }
    }
}

/// A container in the list (rule 11): its state's picture, its name over the image and Docker's words for how long.
struct ContainerRow: View {
    let container: Container
    var busy = false
    var chevron = true
    var body: some View {
        HStack(spacing: 12) {
            StateTile(state: container.state, busy: busy)
            VStack(alignment: .leading, spacing: 2) {
                Text(container.name).lineLimit(1).truncationMode(.middle)
                Text(busy ? (container.state.isUp ? "Stopping…" : "Starting…") : "\(container.image) · \(container.status)")
                    .font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer(minLength: 0)
            if chevron { Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary) }
        }
        .padding(.vertical, 2)
        .alignmentGuide(.listRowSeparatorLeading) { _ in 42 }
        .accessibilityElement(children: .combine)
    }
}

/// An image, volume, network or recipe in its list: the place's picture, the name over a grey line.
struct ItemRow: View {
    let symbol: String
    var tint: Color = .accentColor
    let title: String
    var dim = false
    let detail: String
    var busy = false
    var chevron = true
    var body: some View {
        HStack(spacing: 12) {
            PlaceTile(symbol: symbol, tint: tint)
            VStack(alignment: .leading, spacing: 2) {
                Text(title).lineLimit(1).truncationMode(.middle).foregroundStyle(dim ? .secondary : .primary)
                HStack(spacing: 6) {
                    if busy { ProgressView().controlSize(.mini) }
                    Text(detail).lineLimit(1)
                }
                .font(.subheadline).foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
            if chevron { Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary) }
        }
        .padding(.vertical, 2)
        .alignmentGuide(.listRowSeparatorLeading) { _ in 42 }
        .accessibilityElement(children: .combine)
    }
}

/// A container's touch-and-hold menu (decision 004): Start or Stop, Restart, Duplicate, Remove.
struct ContainerMenu: View {
    @Environment(Store.self) private var store
    let container: Container
    @Binding var sheet: SheetRoute?
    @Binding var removing: Int?
    var body: some View {
        // Only what this node's Docker shares (story 025); with none of it, there is no menu.
        if store.can(.control) {
            Button { store.toggle(container.id) } label: {
                Label(container.state.isUp ? "Stop" : "Start", systemImage: container.state.isUp ? "square.fill" : "play.fill")
            }
            Button { store.restart(container.id) } label: { Label("Restart", systemImage: "arrow.clockwise") }
                .disabled(!container.state.isUp)
        }
        if store.can(.change) {
            Button { sheet = .duplicate(container.id) } label: { Label("Duplicate", systemImage: "plus.square.on.square") }
            Divider()
            Button(role: .destructive) { removing = container.id } label: { Label("Remove…", systemImage: "trash") }
        }
    }
}

extension View {
    /// Removing a container asks, with the choices as its buttons (story 010, decision 005).
    func removeContainerDialog(_ removing: Binding<Int?>) -> some View { modifier(RemoveContainerDialog(removing: removing)) }
}

struct RemoveContainerDialog: ViewModifier {
    @Environment(Store.self) private var store
    @Binding var removing: Int?
    func body(content: Content) -> some View {
        let container = removing.flatMap(store.container)
        content.confirmationDialog("Remove “\(container?.name ?? "")”?", isPresented: Binding(get: { removing != nil }, set: { if !$0 { removing = nil } }),
                                   titleVisibility: .visible, presenting: container) { c in
            let up = c.state.isUp
            Button(up ? "Stop and Remove" : "Remove Container", role: .destructive) { store.remove(c.id) }
            Button(up ? "Stop and Remove with Volumes" : "Remove with Volumes", role: .destructive) { store.remove(c.id) }
        } message: { c in
            Text([c.state.isUp ? "It’s running." : nil,
                  "Its anonymous volumes stay unless you remove them too.",
                  c.stack.map { "Compose makes it again the next time “\($0)” starts." }].compactMap { $0 }.joined(separator: " "))
        }
    }
}
