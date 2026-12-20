// DNS #4 Liquid Glass study — app, explicit adaptive layout and shared pieces.
// One route state in DnsStore drives every layout. Panes are explicit, each with its own NavigationStack,
// so no system split view collapses a pane on rotation. System glass only (bars, toolbars, search, sheets, dialogs).
import SwiftUI

@main
struct DnsGlassApp: App {
    @State private var store = DnsStore(options: .from())
    var body: some Scene {
        WindowGroup {
            PreviewFrame { RootView() }
                .environment(store)
                .task { store.seedOnce(); await store.load() }
                .task {
                    let o = store.options
                    if o.autoRefresh > 0 { await store.sleep(o.autoRefresh); await store.refresh() }
                }
        }
    }
}

extension Pane {
    var symbol: String {
        switch self {
        case .overview: "waveform"
        case .log: "list.bullet.rectangle"
        case .names: "globe"
        case .settings: "gear"
        }
    }
}

/// `-width`/`-height` show the window at a fixed narrow size inside a larger simulator.
struct PreviewFrame<Content: View>: View {
    @Environment(DnsStore.self) private var store
    @ViewBuilder var content: Content
    var body: some View {
        let o = store.options
        if o.width > 0 || o.height > 0 {
            ZStack {
                Color(.systemGray4).ignoresSafeArea()
                content
                    // A framed phone-width preview uses phone controls (bottom Search and Add) on any device.
                    .environment(\.horizontalSizeClass, o.width > 0 && o.width < 700 ? .compact : nil)
                    .frame(width: o.width > 0 ? o.width : nil, height: o.height > 0 ? o.height : nil)
                    .clipShape(.rect(cornerRadius: 12))
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color(.separator)))
                    .accessibilityIdentifier("preview.frame")
            }
        } else { content }
    }
}

/// Layout classes. Phone-high windows (under 500 pt) keep list and detail side by side from 600 wide.
enum WindowClass: Equatable { case stack, twoColumn, threeColumn
    init(width: CGFloat, height: CGFloat) {
        if width >= 900 && height >= 500 { self = .threeColumn }
        else if width >= 700 || (height < 500 && width >= 600) { self = .twoColumn }
        else { self = .stack }
    }
}

struct Layout: Equatable {
    var windowClass: WindowClass = .stack
    var size: CGSize = .zero
    /// Search and Add sit together at the bottom below 700 wide or 500 high (shared iOS frame).
    var addAtBottom: Bool { size.width < 700 || size.height < 500 }
    /// The menu fills a phone window; tablets keep a 280 pt drawer.
    var fullWidthMenu: Bool { size.width < 700 || size.height < 500 }
    var isWide: Bool { windowClass != .stack }
}

private struct LayoutKey: EnvironmentKey { static let defaultValue = Layout() }
private struct ShowsNoticeKey: EnvironmentKey { static let defaultValue = true }
extension EnvironmentValues {
    var layout: Layout { get { self[LayoutKey.self] } set { self[LayoutKey.self] = newValue } }
    var showsNotice: Bool { get { self[ShowsNoticeKey.self] } set { self[ShowsNoticeKey.self] = newValue } }
}

struct RootView: View {
    @Environment(DnsStore.self) private var store
    /// The window size measured without the software keyboard, so a keyboard never changes the layout class
    /// (which would remount search and drop its focus). Content itself stays keyboard-safe.
    @State private var windowSize: CGSize = .zero
    var body: some View {
        GeometryReader { geo in
            let size = windowSize == .zero ? geo.size : windowSize
            let layout = Layout(windowClass: WindowClass(width: size.width, height: size.height), size: size)
            Group {
                switch store.phase {
                case .loading where store.records.isEmpty && !store.seededLoad: LoadingBoard()
                case .failed(let reason): FailedBoard(reason: reason)
                default:
                    if layout.windowClass == .stack { StackRoot() } else { PaneRoot(layout: layout) }
                }
            }
            .environment(\.layout, layout)
        }
        .background {
            GeometryReader { g in
                Color.clear
                    .onAppear { windowSize = g.size }
                    .onChange(of: g.size) { _, new in windowSize = new }
            }
            .ignoresSafeArea(.keyboard)
        }
        .announcements()
        .transaction { if store.options.reduceMotion { $0.disablesAnimations = true } }
    }
}

extension DnsStore { var seededLoad: Bool { revision > 0 } }

// MARK: Stack (narrow): menu → pane → record or setting, derived from the shared route state.

enum Route: Hashable { case pane(Pane), record(DnsRecord.ID), setting(SettingKey) }

struct StackRoot: View {
    @Environment(DnsStore.self) private var store

    private var path: Binding<[Route]> {
        Binding(get: {
            if store.menuOpen { return [] }
            var p: [Route] = [.pane(store.pane)]
            if store.detailOpen {
                if store.pane == .names, let id = store.selection { p.append(.record(id)) }
                if store.pane == .settings, let k = store.setting { p.append(.setting(k)) }
            }
            return p
        }, set: { new in
            switch new.count {
            case 0: store.menuOpen = true; store.detailOpen = false
            case 1:
                store.menuOpen = false; store.detailOpen = false
                if case .pane(let p) = new[0] { store.pane = p }
            default:
                store.menuOpen = false; store.detailOpen = true
                if case .record(let id) = new.last { store.selection = id }
                if case .setting(let k) = new.last { store.setting = k }
            }
        })
    }

    var body: some View {
        NavigationStack(path: path) {
            SidebarList(onChoose: { p in store.show(p); store.menuOpen = false })
                .navigationDestination(for: Route.self) { route in
                    switch route {
                    case .pane(let p): PaneContent(pane: p)
                    case .record(let id): RecordDetail(id: id)
                    case .setting(let k): SettingEditor(key: k)
                    }
                }
        }
    }
}

struct PaneContent: View {
    let pane: Pane
    var body: some View {
        switch pane {
        case .names: NamesView()
        case .overview: OverviewView()
        case .log: LogView()
        case .settings: SettingsList()
        }
    }
}

// MARK: Panes (wide and phone landscape). Card proportions at 1032: sidebar 192, list 330, detail the rest.

struct PaneRoot: View {
    @Environment(DnsStore.self) private var store
    let layout: Layout

    var body: some View {
        let w = layout.size.width
        let three = layout.windowClass == .threeColumn
        let sidebarW = w * 192 / 1032
        let listW = three ? w * 330 / 1032 : min(max(w * 0.34, 280), 340)
        ZStack(alignment: .leading) {
            HStack(spacing: 0) {
                if three {
                    NavigationStack { SidebarList(onChoose: { store.show($0) }) }
                        .frame(width: sidebarW)
                    Divider()
                }
                switch store.pane {
                case .overview, .log:
                    // Overview and Log take the list's and the detail's room.
                    NavigationStack { PaneContent(pane: store.pane).toolbar { menuButton(!three) } }
                case .names, .settings:
                    NavigationStack { PaneContent(pane: store.pane).toolbar { menuButton(!three) } }
                        .frame(width: listW)
                    Divider()
                    NavigationStack { detail }
                        .environment(\.showsNotice, false)
                }
            }
            .accessibilityHidden(store.menuOpen && !three)
            if store.menuOpen && !three { menuOverlay }
        }
    }

    @ToolbarContentBuilder private func menuButton(_ show: Bool) -> some ToolbarContent {
        if show {
            ToolbarItem(placement: .topBarLeading) {
                Button { store.menuOpen = true } label: { Label("DNS Menu", systemImage: "sidebar.leading") }
                    .accessibilityIdentifier("pane.menu")
            }
        }
    }

    @ViewBuilder private var detail: some View {
        switch store.pane {
        case .settings:
            if let k = store.setting { SettingEditor(key: k) } else { NoSelection(text: "Choose a setting.", symbol: "gear") }
        default:
            if let id = store.selection, store.records.contains(where: { $0.id == id }) { RecordDetail(id: id) }
            else { NoSelection(text: "Choose a name to see its saved address.", symbol: "globe") }
        }
    }

    private var menuOverlay: some View {
        ZStack(alignment: .leading) {
            Color.black.opacity(0.25).ignoresSafeArea()
                .onTapGesture { store.menuOpen = false }
                .accessibilityHidden(true)
            NavigationStack {
                SidebarList(onChoose: { store.show($0) })
                    .toolbar {
                        ToolbarItem(placement: .topBarTrailing) {
                            Button("Close", systemImage: "xmark") { store.menuOpen = false }
                                .keyboardShortcut(.cancelAction)
                                .accessibilityIdentifier("pane.menu.close")
                        }
                    }
            }
            .frame(width: layout.fullWidthMenu ? nil : 280)
            .frame(maxWidth: layout.fullWidthMenu ? .infinity : 280)
        }
        .accessibilityAddTraits(.isModal)
        .accessibilityAction(.escape) { store.menuOpen = false }
    }
}

// MARK: Menu — live service kept apart from saved configuration.

struct SidebarList: View {
    @Environment(DnsStore.self) private var store
    @Environment(\.layout) private var layout
    var onChoose: (Pane) -> Void
    var body: some View {
        List {
            SwiftUI.Section("Service") {
                row(.overview) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Overview")
                        if layout.windowClass == .threeColumn {
                            // The docked 192 pt sidebar: plain text on one line, no nested Label icon.
                            Text(store.service == .unavailable ? "No service" : "Answering")
                                .font(.footnote).foregroundStyle(.secondary)
                                .lineLimit(1).fixedSize(horizontal: true, vertical: false)
                                .accessibilityLabel(store.service == .unavailable ? "No service on this host" : "Answering")
                                .accessibilityIdentifier("sidebar.service.status")
                        } else {
                            ServiceLine(compact: true)
                        }
                    }
                }
                row(.log) { Text("Log") }
            }
            SwiftUI.Section("Saved") {
                row(.names) {
                    // Counts show in the full-width phone menu. Narrow sidebars leave them to the list header.
                    if layout.windowClass == .stack {
                        VStack(alignment: .leading) { Text("Names"); Text(DnsRules.countText(store.records)).font(.footnote).foregroundStyle(.secondary) }
                    } else { Text("Names") }
                }
                row(.settings) { Text("Settings") }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("DNS")
        .accessibilityIdentifier("sidebar.list")
    }

    /// Choosing a row always opens its destination, including the current one.
    private func row<L: View>(_ p: Pane, @ViewBuilder _ label: () -> L) -> some View {
        let current = layout.windowClass == .threeColumn && store.pane == p
        return Button { onChoose(p) } label: {
            Label { label() } icon: { Image(systemName: p.symbol).foregroundStyle(.tint) }
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                .contentShape(.rect)
        }
        .foregroundStyle(.primary)
        .listRowBackground(current ? Color.accentColor.opacity(0.16) : nil)
        .accessibilityAddTraits(current ? .isSelected : [])
        .accessibilityIdentifier("sidebar.\(p.rawValue)")
    }
}

/// The service sentence. A symbol and words, never colour alone.
struct ServiceLine: View {
    @Environment(DnsStore.self) private var store
    var compact = false
    var body: some View {
        Group {
            switch store.service {
            case .unavailable:
                Label(compact ? "Unavailable" : "DNS service not available on this host", systemImage: "nosign")
                    .foregroundStyle(.secondary)
            case .answering(let p):
                Label("Answering on port \(p)", systemImage: "checkmark.circle.fill").foregroundStyle(.green)
            }
        }
        .font(compact ? .footnote : .body)
        .accessibilityIdentifier("service.status")
    }
}

struct NoSelection: View {
    let text: String; let symbol: String
    var body: some View { ContentUnavailableView(text, systemImage: symbol).accessibilityIdentifier("detail.empty") }
}

struct LoadingBoard: View {
    var body: some View {
        NavigationStack {
            ProgressView("Reading saved names…").controlSize(.large)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .navigationTitle("DNS")
                .accessibilityIdentifier("board.loading")
        }
    }
}

struct FailedBoard: View {
    @Environment(DnsStore.self) private var store
    let reason: String
    var body: some View {
        NavigationStack {
            ContentUnavailableView {
                Label("Saved names didn’t load", systemImage: "exclamationmark.triangle")
            } description: {
                Text(reason).accessibilityIdentifier("board.failed.reason")
            } actions: {
                Button("Retry") { Task { await store.retry() } }
                    .buttonStyle(.borderedProminent).accessibilityIdentifier("board.retry")
            }
            .navigationTitle("DNS")
        }
    }
}

// MARK: Notice — a solid bar in the content's own bottom inset. It reserves space above the
// toolbar, so it never sits on glass. Undo lifetime is owned by the store.

struct NoticeInset: ViewModifier {
    @Environment(DnsStore.self) private var store
    @Environment(\.showsNotice) private var showsNotice
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func body(content: Content) -> some View {
        content.safeAreaInset(edge: .bottom, spacing: 0) {
            if showsNotice, let n = store.notice {
                NoticeView(notice: n)
                    .padding(.horizontal, 12).padding(.vertical, 8)
                    .transition(reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity))
            }
        }
        .animation(reduceMotion ? nil : .snappy, value: store.notice?.id)
    }
}
extension View { func noticeInset() -> some View { modifier(NoticeInset()) } }

struct NoticeView: View {
    @Environment(DnsStore.self) private var store
    let notice: Notice
    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: notice.canUndo ? "trash" : "checkmark.circle").foregroundStyle(.secondary)
                .accessibilityHidden(true)
            Text(notice.text).font(.subheadline.weight(.medium)).lineLimit(4)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityIdentifier("notice.text")
            if notice.canUndo {
                // A 56 pt plain button whose whole rectangle is the target. The bar is in the content inset,
                // so the toolbar never covers it.
                Button { Task { await store.undo(notice) } } label: {
                    Text("Undo").font(.body.weight(.semibold)).foregroundStyle(.tint)
                        .padding(.horizontal, 16)
                        .frame(minWidth: 72, minHeight: 56)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .keyboardShortcut("z", modifiers: .command)
                .accessibilityIdentifier("notice.undo")
            } else {
                Button { store.dismissNotice() } label: {
                    Image(systemName: "xmark").frame(minWidth: 56, minHeight: 56).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .foregroundStyle(.secondary)
                .accessibilityLabel("Dismiss").accessibilityIdentifier("notice.dismiss")
            }
        }
        .padding(.leading, 14)
        .frame(maxWidth: 560)
        .background(Color(.secondarySystemGroupedBackground), in: .rect(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).stroke(Color(.separator), lineWidth: 0.5))
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("notice")
    }
}

/// Speaks each posted message once, including a save result kept behind an Undo.
struct Announcements: ViewModifier {
    @Environment(DnsStore.self) private var store
    func body(content: Content) -> some View {
        content.onChange(of: store.announcement?.id) {
            if let t = store.announcement?.text { UIAccessibility.post(notification: .announcement, argument: t) }
        }
    }
}
extension View { func announcements() -> some View { modifier(Announcements()) } }
