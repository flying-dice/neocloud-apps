import SwiftUI

// MARK: - WindowView

extension Color {
    /// Shared semantic control blue: #0066cc light, #409cff dark.
    static let controlBlue = Color(uiColor: UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 64.0 / 255, green: 156.0 / 255, blue: 1, alpha: 1)
            : UIColor(red: 0, green: 102.0 / 255, blue: 204.0 / 255, alpha: 1)
    })
}

/// ≥900 three panes (222 : 352 : 458 of 1032), 700–899 list + inspector, <700 one pane.
/// The recipe editor and the questions hang here so column changes and rotation never drop them.
struct WindowView: View {
    let installed: Bool
    let contrastBoost: Bool
    @Environment(ContainersModel.self) private var model
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        @Bindable var model = model
        GeometryReader { proxy in
            let width = proxy.size.width
            Group {
                if width >= 900 {
                    wide(width)
                } else if model.placesOpen {
                    NavigationStack { Sidebar().windowBar(placesButton: false) }
                } else if width >= 700 {
                    medium
                } else {
                    CompactWindow()
                }
            }
            .onChange(of: width >= 900) { _, wide in if wide { model.placesOpen = false } }
        }
        .environment(\.contrastBoost, contrastBoost)
        .environment(\.installedFrame, installed)
        .tint(.controlBlue)
        .onChange(of: scenePhase) { _, phase in if phase != .active { model.didLeaveForeground() } }
        .sheet(item: $model.draft) { draft in RecipeEditor(session: draft.id) }
        // Presentation (removalAlertShown) is separate from the question's identity (pendingRemoval.token).
        .alert(Text("Remove the recipe “\(model.pendingRemoval?.name ?? "")”?"),
               isPresented: Binding(get: { model.removalAlertShown },
                                    set: { shown in model.removalAlertShown = shown; if !shown { model.removalAlertDismissed() } }),
               presenting: model.pendingRemoval) { removal in
            Button("Cancel", role: .cancel) { model.cancelRemoval(removal.token) }
                .accessibilityIdentifier("recipe-remove-cancel")
            Button("Remove Recipe", role: .destructive) { model.confirmRemoval(removal) }
                .accessibilityIdentifier("recipe-remove-confirm")
        } message: { _ in
            Text("Only the recipe is removed. Images built from it stay in Docker.")
        }
    }

    private func wide(_ width: CGFloat) -> some View {
        HStack(spacing: 0) {
            NavigationStack { Sidebar(docked: true).windowBar(placesButton: false) }
                .frame(width: (width * 222 / 1032).rounded())
            Divider()
            if model.place.isAvailable {
                NavigationStack { PlaceContent(compact: false) }
                    .frame(width: (width * 352 / 1032).rounded())
                Divider()
                NavigationStack { PlaceDetail() }
                    .frame(maxWidth: .infinity)
            } else {
                NavigationStack { UnavailablePlace(place: model.place) }
                    .frame(maxWidth: .infinity)
            }
        }
    }

    private var medium: some View {
        HStack(spacing: 0) {
            if model.place.isAvailable {
                NavigationStack { PlaceContent(compact: false).windowBar(placesButton: true) }
                    .frame(width: 320)
                Divider()
                NavigationStack { PlaceDetail() }
                    .frame(maxWidth: .infinity)
            } else {
                NavigationStack { UnavailablePlace(place: model.place).windowBar(placesButton: true) }
            }
        }
    }
}

// MARK: - The first toolbar: Places and the installed window menu

extension View {
    func windowBar(placesButton: Bool) -> some View {
        modifier(WindowBar(placesButton: placesButton))
    }
}

struct WindowBar: ViewModifier {
    let placesButton: Bool
    @Environment(ContainersModel.self) private var model
    @Environment(\.installedFrame) private var installed

    func body(content: Content) -> some View {
        content.toolbar {
            if placesButton {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Places", systemImage: "sidebar.left") { model.placesOpen = true }
                        .labelStyle(.iconOnly)
                        .accessibilityIdentifier("places-button")
                        .keyboardShortcut("0", modifiers: .command)
                }
            }
            if installed {
                // A normal trailing system item: native hit expansion, and the page keeps its own title.
                // Fixture difference: the real Apps phone frame centres a 56 × 44 control (see 005).
                ToolbarItem(placement: .topBarTrailing) { InstalledWindowMenu() }
            }
        }
    }
}

private struct InstalledFrameKey: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    var installedFrame: Bool {
        get { self[InstalledFrameKey.self] }
        set { self[InstalledFrameKey.self] = newValue }
    }
}

struct InstalledWindowMenu: View {
    @Environment(ContainersModel.self) private var model
    @State private var fixtureNote: String?

    var body: some View {
        Menu {
            Section("NeoCloud window (fixture)") {
                Button("Home Screen", systemImage: "square.grid.2x2") { fixtureNote = "The NeoCloud frame would show the Home Screen." }
                    .accessibilityIdentifier("window-home")
                Button("Reload", systemImage: "arrow.clockwise") { Task { await model.refresh() } }
                    .accessibilityIdentifier("window-reload")
                Button("Close", systemImage: "xmark") { fixtureNote = "The NeoCloud frame would close this window." }
                    .accessibilityIdentifier("window-close")
            }
        } label: {
            Label("Window", systemImage: "ellipsis")
        }
        .labelStyle(.iconOnly)
        .accessibilityLabel("Window")
        .accessibilityIdentifier("window-menu")
        .alert("Window Fixture", isPresented: Binding(get: { fixtureNote != nil }, set: { if !$0 { fixtureNote = nil } })) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(fixtureNote ?? "")
        }
    }
}

// MARK: - Compact (<700): one pane at a time

struct CompactWindow: View {
    @Environment(ContainersModel.self) private var model

    var body: some View {
        let model = model
        NavigationStack {
            PlaceContent(compact: true)
                .windowBar(placesButton: true)
                .navigationDestination(isPresented: Binding(
                    get: { model.place == .containers && (model.selection != nil || model.notice != nil) },
                    set: { if !$0 { model.select(nil); model.notice = nil } })) {
                    Inspector(compact: true).windowBar(placesButton: false)
                }
                .navigationDestination(isPresented: Binding(
                    get: { model.place == .recipes && model.recipeSelection != nil },
                    set: { if !$0 { model.selectRecipe(nil) } })) {
                    RecipeDetail().windowBar(placesButton: false)
                }
        }
    }
}

// MARK: - Places

struct Sidebar: View {
    /// Docked beside the panes (narrow column): counts go under the title and rows use 8 pt insets.
    var docked = false
    @Environment(ContainersModel.self) private var model
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        List {
            Section {
                row(.containers, trailing: model.phase == .loaded ? "\(model.containers.count)" : nil)
            }
            Section {
                ForEach([Place.images, .volumes, .networks]) { row($0, trailing: "Unavailable") }
                row(.recipes, trailing: "\(model.recipes.count)")
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Containers")
        .navigationBarTitleDisplayMode(.inline)
        .safeAreaInset(edge: .bottom, spacing: 0) { DockerScopeFooter() }
    }

    private func row(_ place: Place, trailing: String?) -> some View {
        let current = model.place == place
        return Button { model.choose(place) } label: {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Image(systemName: place.symbol)
                    .foregroundStyle(place.isAvailable ? Color.controlBlue : Color.secondary)
                    .frame(width: 24)
                VStack(alignment: .leading, spacing: 1) {
                    Text(place.title)
                        .foregroundStyle(.primary)
                        .lineLimit(docked && !type.isAccessibilitySize ? 1 : nil)
                        .fixedSize(horizontal: false, vertical: true)
                    if !place.isAvailable {
                        Text("Unavailable").font(.caption).foregroundStyle(.secondary)
                    } else if docked, let trailing {
                        Text(trailing).font(.caption.monospacedDigit()).foregroundStyle(.secondary)
                    }
                }
                Spacer(minLength: 4)
                if !docked, place.isAvailable, let trailing {
                    Text(trailing).font(.footnote.monospacedDigit()).foregroundStyle(.secondary)
                }
                if current {
                    Image(systemName: "checkmark").font(.footnote.weight(.semibold)).foregroundStyle(Color.controlBlue)
                        .accessibilityHidden(true)
                }
            }
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .listRowBackground(SelectionWash(selected: current))
        .listRowInsets(docked ? EdgeInsets(top: 4, leading: 8, bottom: 4, trailing: 8) : nil)
        .accessibilityAddTraits(current ? .isSelected : [])
        .accessibilityIdentifier("place-\(place.rawValue)")
    }
}

struct DockerScopeFooter: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Label("Docker on This Node", systemImage: "desktopcomputer")
                .font(.footnote.weight(.medium))
            Text("Operator scope · read only")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 20).padding(.vertical, 10)
        .background(Color(.systemGroupedBackground))
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("docker-scope")
    }
}

// MARK: - Column routing

struct PlaceContent: View {
    let compact: Bool
    @Environment(ContainersModel.self) private var model
    var body: some View {
        switch model.place {
        case .containers: Inventory(compact: compact)
        case .recipes: RecipeList(compact: compact)
        case let place: UnavailablePlace(place: place)
        }
    }
}

struct PlaceDetail: View {
    @Environment(ContainersModel.self) private var model
    var body: some View {
        switch model.place {
        case .recipes: RecipeDetail()
        default: Inspector(compact: false)
        }
    }
}

struct UnavailablePlace: View {
    let place: Place
    var body: some View {
        ContentUnavailableView {
            Label("\(place.title) Unavailable", systemImage: place.symbol)
                .accessibilityIdentifier("unavailable-\(place.rawValue)")
        } description: {
            Text("This node's Docker provider lists and inspects containers only. \(place.title) can't be read or changed here.")
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemGroupedBackground))
        .navigationTitle(place.title)
        .navigationBarTitleDisplayMode(.inline)
    }
}

// MARK: - Selection and shared glass panel

struct SelectionWash: View {
    let selected: Bool
    @Environment(\.colorScheme) private var scheme
    var body: some View {
        if selected {
            Color.controlBlue.opacity(scheme == .dark ? 0.24 : 0.12)
        } else {
            Color(.secondarySystemGroupedBackground)
        }
    }
}

/// The only glass: one capsule of plain controls floating at the pane's foot. Install it with
/// `.glassPanelBar { … }` so the scroll view gets a hard bottom edge and content never shows
/// through under the field.
struct GlassPanel<Content: View>: View {
    @ViewBuilder let content: Content
    var body: some View {
        HStack(spacing: 2) { content }
            .padding(.horizontal, 6)
            .frame(minHeight: 52)
            .glassEffect(.regular.interactive(), in: .capsule)
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
    }
}

extension View {
    /// Places a bottom bar with scroll-edge protection: a hard edge effect over the grouped canvas.
    func glassPanelBar<Bar: View>(@ViewBuilder _ bar: @escaping () -> Bar) -> some View {
        self
            .scrollEdgeEffectStyle(.hard, for: .bottom)
            .safeAreaBar(edge: .bottom, spacing: 0) { bar() }
    }
}

/// A search field whose prompt keeps label contrast at rest (secondary label, not placeholder grey).
struct PanelSearchField: View {
    let prompt: String
    let text: Binding<String>
    var body: some View {
        TextField(prompt, text: text, prompt: Text(prompt).foregroundStyle(Color(.secondaryLabel)))
    }
}

struct PanelIcon: View {
    let symbol: String
    var body: some View {
        Image(systemName: symbol)
            .font(.body.weight(.medium))
            .frame(minWidth: 44, minHeight: 44)
            .contentShape(.rect)
    }
}

// MARK: - Contrast fixture

private struct ContrastBoostKey: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    var contrastBoost: Bool {
        get { self[ContrastBoostKey.self] }
        set { self[ContrastBoostKey.self] = newValue }
    }
}

// MARK: - InventoryView

/// The scoped inventory on solid grouped ground, with one glass panel at its foot holding
/// search, the state filter and Refresh. The panel appears only when there are rows to search.
struct Inventory: View {
    let compact: Bool
    @Environment(ContainersModel.self) private var model
    @Environment(\.contrastBoost) private var boost

    var body: some View {
        content
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color(.systemGroupedBackground))
            // The sidebar is titled Containers; beside it the list names its place.
            .navigationTitle(compact ? "Containers" : "All Containers")
            .navigationBarTitleDisplayMode(compact ? .large : .inline)
            .refreshable { await model.refresh() }
            .glassPanelBar {
                if model.phase == .loaded && !model.containers.isEmpty { InventoryPanel() }
            }
    }

    @ViewBuilder private var content: some View {
        switch model.phase {
        case .loading:
            List { ForEach(FixtureProvider.seed.prefix(5)) { ContainerRow(container: $0, compact: compact) } }
                .listStyle(.insetGrouped)
                .redacted(reason: .placeholder)
                .allowsHitTesting(false)
                .accessibilityHidden(true)
                .overlay {
                    ProgressView("Reading containers…")
                        .padding()
                        .background(Color(.secondarySystemGroupedBackground), in: .rect(cornerRadius: 12))
                        .accessibilityIdentifier("state-loading")
                }
        case .unavailable:
            StateMessage(id: "state-unavailable", title: "Docker Unavailable", symbol: "bolt.horizontal.circle",
                         message: "This node's Docker provider is missing or refused access. Recipes are still available.",
                         action: "Refresh")
        case .failed(let message):
            StateMessage(id: "state-failed", title: "Couldn't Read Containers", symbol: "exclamationmark.triangle",
                         message: message, action: "Try Again")
        case .loaded where model.containers.isEmpty:
            StateMessage(id: "state-empty", title: "No Containers in Scope", symbol: "shippingbox",
                         message: "The operator's scope on this node has no containers yet.", action: "Refresh")
        case .loaded:
            list
        }
    }

    private var list: some View {
        let model = model
        // Plain button rows with a restrained wash and checkmark, not the system's saturated selection.
        return List {
            Section {
                ForEach(model.filtered) { c in
                    let selected = !compact && model.selection == c.id
                    Button { model.select(c.id) } label: { ContainerRow(container: c, compact: compact, selected: selected) }
                        .buttonStyle(.plain)
                        .listRowBackground(SelectionWash(selected: selected))
                        .accessibilityAddTraits(selected ? .isSelected : [])
                        .accessibilityIdentifier("row-\(c.name)")
                }
            } header: {
                // Side by side when it fits; stacked at accessibility sizes.
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(summary).accessibilityIdentifier("inventory-summary")
                        Spacer(minLength: 8)
                        if compact { Label("This Node", systemImage: "desktopcomputer") }
                    }
                    VStack(alignment: .leading, spacing: 2) {
                        Text(summary).accessibilityIdentifier("inventory-summary")
                        if compact { Label("This Node", systemImage: "desktopcomputer") }
                    }
                }
                .font(.footnote)
                .foregroundStyle(boost ? .primary : .secondary)
                .textCase(nil)
            }
        }
        .listStyle(.insetGrouped)
        .scrollEdgeEffectStyle(.hard, for: .bottom)
        .overlay {
            if model.filtered.isEmpty {
                ContentUnavailableView {
                    Label("No Matching Containers", systemImage: "magnifyingglass")
                        .accessibilityIdentifier("state-no-results")
                } description: {
                    Text("Nothing in this scope matches the search or filter. Clear them to see every container.")
                }
            }
        }
    }

    private var summary: String {
        let shown = model.filtered.count, total = model.containers.count
        let base = "\(total) containers · \(model.runningCount) running"
        return shown == total ? base : "\(shown) of \(total) shown"
    }
}

/// Search, filter and Refresh in one glass capsule. Flat controls, each 44 pt.
struct InventoryPanel: View {
    @Environment(ContainersModel.self) private var model
    @FocusState private var searching: Bool

    var body: some View {
        let model = model
        GlassPanel {
            Button { searching = true } label: { PanelIcon(symbol: "magnifyingglass") }
                .buttonStyle(.plain)
                .foregroundStyle(.secondary)
                .accessibilityHidden(true)
                .keyboardShortcut("f", modifiers: .command)
            PanelSearchField(prompt: "Find a container", text: Binding(get: { model.query }, set: { model.setQuery($0) }))
                .focused($searching)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.search)
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(.rect)                      // the whole 44 pt band activates the field
                .onTapGesture { searching = true }
                .accessibilityIdentifier("search-field")
            if !model.query.isEmpty {
                Button { model.setQuery("") } label: { PanelIcon(symbol: "xmark.circle.fill") }
                    .buttonStyle(.plain)
                    .foregroundStyle(.secondary)
                    .accessibilityLabel("Clear search")
                    .accessibilityIdentifier("search-clear")
            }
            Menu {
                Picker("Show", selection: Binding(get: { model.stateFilter }, set: { model.setFilter($0) })) {
                    Text("All States").tag(RunState?.none)
                    ForEach(RunState.allCases) { Label($0.label, systemImage: $0.symbol).tag(RunState?.some($0)) }
                }
            } label: {
                PanelIcon(symbol: model.stateFilter == nil ? "line.3.horizontal.decrease.circle" : "line.3.horizontal.decrease.circle.fill")
            }
            .accessibilityLabel("Filter by state")
            .accessibilityValue(model.stateFilter?.label ?? "All states")
            .accessibilityIdentifier("filter-menu")
            RefreshButton(id: "refresh-button")
        }
    }
}

struct RefreshButton: View {
    let id: String
    @Environment(ContainersModel.self) private var model
    var body: some View {
        let model = model
        Button { Task { await model.refresh() } } label: {
            ZStack {
                PanelIcon(symbol: "arrow.clockwise").opacity(model.isRefreshing ? 0 : 1)
                if model.isRefreshing { ProgressView() }
            }
        }
        .buttonStyle(.plain)
        .disabled(model.isRefreshing)
        .accessibilityLabel(model.isRefreshing ? "Refreshing" : "Refresh")
        .accessibilityIdentifier(id)
        .keyboardShortcut("r", modifiers: .command)
    }
}

struct ContainerRow: View {
    let container: ContainerSummary
    let compact: Bool
    var selected = false
    @Environment(\.contrastBoost) private var boost
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            if !type.isAccessibilitySize { CubeTile(size: 36) }
            VStack(alignment: .leading, spacing: 3) {
                Text(container.name)
                    .font(.body.weight(.semibold))
                    .lineLimit(type.isAccessibilitySize ? nil : 2)
                    .truncationMode(.middle)
                Text(container.image)
                    .font(.footnote.monospaced())
                    .foregroundStyle(boost ? .primary : .secondary)
                    .lineLimit(type.isAccessibilitySize ? nil : 1)
                    .truncationMode(.middle)
                StateLabel(state: container.state)
            }
            Spacer(minLength: 0)
            if selected {
                Image(systemName: "checkmark")
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(Color.controlBlue)
                    .accessibilityHidden(true)
            }
            if compact {
                Image(systemName: "chevron.forward")
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(.tertiary)
                    .accessibilityHidden(true)
            }
        }
        .padding(.vertical, 4)
        .frame(minHeight: 44)
        .contentShape(.rect)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(container.name), \(container.image), \(container.state.label)")
    }
}

/// State reads as text with a glyph: no fill, border or chevron, so it never looks tappable.
struct StateLabel: View {
    let state: RunState
    @Environment(\.contrastBoost) private var boost
    var body: some View {
        Label(state.label, systemImage: state.symbol)
            .font(.caption.weight(.medium))
            .foregroundStyle(boost ? AnyShapeStyle(.primary) : AnyShapeStyle(tone))
            .labelStyle(.titleAndIcon)
    }
    private var tone: Color {
        switch state {
        case .running: Color(.systemGreen).mix(with: .primary, by: 0.35)
        case .restarting: .controlBlue
        case .paused: Color(.systemOrange).mix(with: .primary, by: 0.35)
        case .exited, .created: .secondary
        }
    }
}

struct CubeTile: View {
    let size: CGFloat
    var body: some View {
        Image(systemName: "shippingbox.fill")
            .font(.system(size: size * 0.45))
            .foregroundStyle(Color.controlBlue)
            .frame(width: size, height: size)
            .background(Color.controlBlue.opacity(0.12), in: .rect(cornerRadius: size * 0.25))
            .accessibilityHidden(true)
    }
}

/// Unavailable, failed and empty states. The recovery button is a large, 44 pt control.
struct StateMessage: View {
    let id: String, title: String, symbol: String, message: String, action: String
    @Environment(ContainersModel.self) private var model
    var body: some View {
        let model = model
        ContentUnavailableView {
            Label(title, systemImage: symbol).accessibilityIdentifier(id)
        } description: {
            Text(message)
        } actions: {
            Button { Task { await model.refresh() } } label: {
                ZStack {
                    Text(action).opacity(model.isRefreshing ? 0 : 1)
                    if model.isRefreshing { ProgressView() }
                }
                .frame(minWidth: 120, minHeight: 44)
            }
            .buttonStyle(.borderedProminent)
            .disabled(model.isRefreshing)
            .accessibilityLabel(model.isRefreshing ? "Refreshing" : action)
            .accessibilityIdentifier("state-refresh")
            .keyboardShortcut("r", modifiers: .command)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

// MARK: - InspectorView

/// Redacted inspection on solid ground. Identity is selectable, wrapping text; host operations are
/// stated as unavailable text, never as disabled buttons.
struct Inspector: View {
    let compact: Bool
    @Environment(ContainersModel.self) private var model
    @Environment(\.contrastBoost) private var boost

    var body: some View {
        let model = model
        Group {
            if let notice = model.notice {
                ContentUnavailableView {
                    Label("No Longer in Scope", systemImage: "shippingbox").accessibilityIdentifier("state-vanished")
                } description: {
                    Text(notice)
                } actions: {
                    Button { model.notice = nil } label: { Text("Dismiss").frame(minWidth: 88, minHeight: 44) }
                        .buttonStyle(.bordered)
                        .accessibilityIdentifier("vanish-dismiss")
                }
            } else if let selected = model.selected {
                detail(selected)
            } else {
                ContentUnavailableView {
                    Label("No Container Selected", systemImage: "shippingbox").accessibilityIdentifier("inspector-empty")
                } description: {
                    Text("Choose a container to inspect it.")
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Container")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if compact {
                ToolbarItem(placement: .primaryAction) { RefreshButton(id: "inspector-refresh") }
            }
        }
    }

    private func detail(_ c: ContainerSummary) -> some View {
        List {
            Section {
                HStack(alignment: .top, spacing: 12) {
                    CubeTile(size: 48)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(c.name)
                            .font(.title3.weight(.semibold))
                            .fixedSize(horizontal: false, vertical: true)
                            .accessibilityAddTraits(.isHeader)
                            .accessibilityIdentifier("inspector-name")
                        Text(c.image)
                            .font(.subheadline.monospaced())
                            .foregroundStyle(boost ? .primary : .secondary)
                            .fixedSize(horizontal: false, vertical: true)
                        StateLabel(state: c.state)
                    }
                }
                .textSelection(.enabled)
                .padding(.vertical, 4)
            }

            switch model.inspect {
            case .idle, .loading:
                Section("Details") {
                    ProgressView("Reading details…")
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .accessibilityIdentifier("inspect-loading")
                }
            case .failed(let message):
                Section("Details") {
                    Text(message).foregroundStyle(.secondary)
                    Button { Task { await model.load(c.id) } } label: {
                        Text("Try Again").frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                    }
                    .accessibilityIdentifier("inspect-retry")
                }
            case .loaded(let i):
                Section {
                    identifier("Container ID", i.id)
                    identifier("Image ID", i.imageID)
                    value("Network Mode", i.networkMode)
                    value("Restart Policy", i.restartPolicy)
                    value("Mounts", "\(i.mountCount)", mono: false)
                    value("Published Ports", "\(i.portCount)", mono: false)
                } header: {
                    Text("Details")
                } footer: {
                    Text("Redacted by this node's provider: environment values, command, raw ports and Compose labels aren't shown.")
                        .accessibilityIdentifier("redaction-note")
                }
            }

            Section {
                unavailable("Logs", "doc.text")
                unavailable("Start, Stop and Restart", "playpause")
                unavailable("Remove Container", "trash")
            } header: {
                Text("Not Available Here")
            } footer: {
                Text("This node's provider lists and inspects only. Nothing here changes a live container or image.")
            }
        }
        .listStyle(.insetGrouped)
    }

    private func value(_ label: String, _ text: String, mono: Bool = true) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.footnote).foregroundStyle(boost ? .primary : .secondary)
            Text(text)
                .font(mono ? .callout.monospaced() : .body)
                .fixedSize(horizontal: false, vertical: true)
                .textSelection(.enabled)
        }
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("detail-\(label.lowercased().replacingOccurrences(of: " ", with: "-"))")
    }

    /// Opaque identifiers stay on one monospaced line, never hyphenated, scrolled horizontally,
    /// with a Copy button that copies the value verbatim.
    private func identifier(_ label: String, _ text: String) -> some View {
        let slug = label.lowercased().replacingOccurrences(of: " ", with: "-")
        return VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.footnote).foregroundStyle(boost ? .primary : .secondary)
            HStack(spacing: 4) {
                ScrollView(.horizontal) {
                    Text(verbatim: text)
                        .font(.callout.monospaced())
                        .lineLimit(1)
                        .fixedSize(horizontal: true, vertical: false)
                        .textSelection(.enabled)
                        .padding(.vertical, 6)
                }
                .scrollIndicators(.visible)
                .environment(\.layoutDirection, .leftToRight)
                .accessibilityLabel(label)
                .accessibilityValue(text)
                .accessibilityIdentifier("detail-\(slug)")
                Button { UIPasteboard.general.string = text } label: { PanelIcon(symbol: "doc.on.doc") }
                    .buttonStyle(.borderless)
                    .accessibilityLabel("Copy \(label)")
                    .accessibilityIdentifier("copy-\(slug)")
            }
        }
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
    }

    private func unavailable(_ title: String, _ symbol: String) -> some View {
        Label(title, systemImage: symbol)
            .foregroundStyle(boost ? .primary : .secondary)
            .frame(minHeight: 44)
            .accessibilityLabel("\(title), not available on this node")
    }
}

// MARK: - RecipesView

/// Recipes are the app's own records and stay available with Docker offline. Search recipes and
/// New Recipe share one glass panel. Rows show the image name only.
struct RecipeList: View {
    let compact: Bool
    @Environment(ContainersModel.self) private var model

    var body: some View {
        let model = model
        // Plain button rows with a restrained wash and checkmark, as in the inventory.
        List {
            ForEach(model.filteredRecipes) { r in
                let selected = !compact && model.recipeSelection == r.id
                Button { model.selectRecipe(r.id) } label: { RecipeRow(recipe: r, chevron: compact, selected: selected) }
                    .buttonStyle(.plain)
                    .listRowBackground(SelectionWash(selected: selected))
                    .accessibilityAddTraits(selected ? .isSelected : [])
                    .accessibilityIdentifier("recipe-row-\(r.name)")
            }
        }
        .listStyle(.insetGrouped)
        .scrollEdgeEffectStyle(.hard, for: .bottom)
        .overlay {
            if model.recipes.isEmpty {
                ContentUnavailableView {
                    Label("No Recipes", systemImage: "doc.text").accessibilityIdentifier("recipe-empty")
                } description: {
                    Text("Image recipes you save appear here.")
                }
            } else if model.filteredRecipes.isEmpty {
                ContentUnavailableView {
                    Label("No Matching Recipes", systemImage: "magnifyingglass").accessibilityIdentifier("recipe-no-results")
                } description: {
                    Text("Try another image name.")
                }
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Recipes")
        .navigationBarTitleDisplayMode(compact ? .large : .inline)
        .glassPanelBar { RecipePanel() }
    }
}

struct RecipeRow: View {
    let recipe: Recipe
    let chevron: Bool
    var selected = false
    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: "doc.text")
                .foregroundStyle(Color.controlBlue)
                .frame(width: 36, height: 36)
                .background(Color.controlBlue.opacity(0.12), in: .rect(cornerRadius: 9))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text(recipe.name).font(.body.monospaced()).fixedSize(horizontal: false, vertical: true)
                Text("Image recipe").font(.caption).foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
            if selected {
                Image(systemName: "checkmark").font(.footnote.weight(.semibold)).foregroundStyle(Color.controlBlue).accessibilityHidden(true)
            }
            if chevron { Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary).accessibilityHidden(true) }
        }
        .frame(minHeight: 44)
        .contentShape(.rect)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(recipe.name), image recipe")
    }
}

struct RecipePanel: View {
    @Environment(ContainersModel.self) private var model
    @FocusState private var searching: Bool

    var body: some View {
        let model = model
        GlassPanel {
            Button { searching = true } label: { PanelIcon(symbol: "magnifyingglass") }
                .buttonStyle(.plain)
                .foregroundStyle(.secondary)
                .accessibilityHidden(true)
                .keyboardShortcut("f", modifiers: .command)
            PanelSearchField(prompt: "Search recipes", text: Binding(get: { model.recipeQuery }, set: { model.setRecipeQuery($0) }))
                .focused($searching)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .frame(maxWidth: .infinity, minHeight: 44)
                .contentShape(.rect)                      // the whole 44 pt band activates the field
                .onTapGesture { searching = true }
                .accessibilityIdentifier("recipe-search")
            if !model.recipeQuery.isEmpty {
                Button { model.setRecipeQuery("") } label: { PanelIcon(symbol: "xmark.circle.fill") }
                    .buttonStyle(.plain)
                    .foregroundStyle(.secondary)
                    .accessibilityLabel("Clear search")
                    .accessibilityIdentifier("recipe-search-clear")
            }
            Button { model.beginNewRecipe() } label: { PanelIcon(symbol: "plus") }
                .buttonStyle(.plain)
                .foregroundStyle(Color.controlBlue)
                .accessibilityLabel("New Recipe")
                .accessibilityIdentifier("recipe-new")
                .keyboardShortcut("n", modifiers: .command)
        }
    }
}

struct RecipeDetail: View {
    @Environment(ContainersModel.self) private var model

    var body: some View {
        let model = model
        if let recipe = model.recipes.first(where: { $0.id == model.recipeSelection }) {
            List {
                Section("Image Name") {
                    Text(recipe.name).font(.body.monospaced()).textSelection(.enabled)
                        .accessibilityIdentifier("recipe-detail-name")
                }
                Section("Dockerfile") {
                    Text(recipe.dockerfile).font(.callout.monospaced()).textSelection(.enabled)
                        .fixedSize(horizontal: false, vertical: true)
                }
                Section {
                    Button(role: .destructive) { model.requestRemoval(recipe.id) } label: {
                        Text("Remove Recipe…").frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                    }
                    .accessibilityIdentifier("recipe-remove")
                } footer: {
                    Text("Removing a recipe keeps any images built from it.")
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("Recipe")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    // A system toolbar button: the bar supplies its 44 pt hit region.
                    Button("Edit") { model.beginEdit(recipe.id) }
                        .accessibilityIdentifier("recipe-edit")
                        .keyboardShortcut("e", modifiers: .command)
                }
            }
        } else {
            ContentUnavailableView("No Recipe Selected", systemImage: "doc.text",
                                   description: Text("Choose a recipe to read its Dockerfile."))
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color(.systemGroupedBackground))
                .navigationTitle("Recipe")
                .navigationBarTitleDisplayMode(.inline)
        }
    }
}

/// Presented by WindowView, so column changes and rotation keep it and its draft.
struct RecipeEditor: View {
    /// This editor's session. Cancel and Discard close only this session, never a reopened one.
    let session: UUID
    @Environment(ContainersModel.self) private var model
    @State private var confirmDiscard = false
    @FocusState private var focus: Field?
    enum Field { case name, dockerfile }

    var body: some View {
        let model = model
        NavigationStack {
            ScrollViewReader { proxy in
                Form {
                    if let error = model.saveError {
                        Section {
                            Label(error, systemImage: "exclamationmark.triangle.fill")
                                .foregroundStyle(.red)
                                .fixedSize(horizontal: false, vertical: true)
                                .accessibilityIdentifier("recipe-save-error")
                        }
                        .id("error")
                    }
                    Section {
                        TextField("Image name", text: Binding(get: { model.draft?.name ?? "" }, set: { model.draft?.name = $0 }),
                                  prompt: Text("workspace/app:latest"))
                            .font(.body.monospaced())
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .focused($focus, equals: .name)
                            .submitLabel(.next)
                            .onSubmit { focus = .dockerfile }
                            .frame(maxWidth: .infinity, minHeight: 44)
                            .contentShape(.rect)
                            .onTapGesture { focus = .name }
                            .accessibilityIdentifier("recipe-name")
                    } header: {
                        Text("Image Name")
                    } footer: {
                        switch model.draftIssue {
                        case .invalid: Text("Docker doesn't accept this image name.").foregroundStyle(.red)
                        case .duplicate: Text("A recipe already uses this image name.").foregroundStyle(.red)
                        case nil: Text("The image the recipe builds, for example workspace/app:latest.")
                        }
                    }
                    Section("Dockerfile") {
                        TextEditor(text: Binding(get: { model.draft?.dockerfile ?? "" }, set: { model.draft?.dockerfile = $0 }))
                            .font(.callout.monospaced())
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .frame(minHeight: 160)
                            .focused($focus, equals: .dockerfile)
                            .accessibilityLabel("Dockerfile")
                            .accessibilityIdentifier("recipe-dockerfile")
                    }
                }
                .scrollDismissesKeyboard(.interactively)
                .onChange(of: model.saveError) { _, error in
                    guard error != nil else { return }
                    focus = nil
                    withAnimation { proxy.scrollTo("error", anchor: .top) }
                }
            }
            .navigationTitle(model.draft?.originalID == nil ? "New Recipe" : "Edit Recipe")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") {
                        if model.draft?.isDirty == true { confirmDiscard = true } else { model.closeEditor(session) }
                    }
                    .disabled(model.isSaving)
                    .keyboardShortcut(.cancelAction)
                    .accessibilityIdentifier("recipe-cancel")
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button { Task { await model.saveDraft() } } label: {
                        ZStack {
                            Text("Save").opacity(model.isSaving ? 0 : 1)
                            if model.isSaving { ProgressView() }
                        }
                    }
                    .disabled(!model.canSave)
                    .keyboardShortcut("s", modifiers: .command)
                    .accessibilityLabel(model.isSaving ? "Saving" : "Save")
                    .accessibilityIdentifier("recipe-save")
                }
            }
            .alert("Discard changes to this recipe?", isPresented: $confirmDiscard) {
                Button("Keep Editing", role: .cancel) {}
                    .accessibilityIdentifier("recipe-keep-editing")
                Button("Discard Changes", role: .destructive) { model.closeEditor(session) }
                    .accessibilityIdentifier("recipe-discard")
            } message: {
                Text("Your changes to the image name and Dockerfile will be lost.")
            }
        }
        .interactiveDismissDisabled(model.draft?.isDirty == true || model.isSaving)
        .onAppear { if model.saveError == nil { focus = .name } }
    }
}
