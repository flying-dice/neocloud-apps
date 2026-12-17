import SwiftUI
import UIKit

@main
struct PagesStudyApp: App {
    @State private var store = Store()
    var body: some Scene {
        WindowGroup { StudyFrame().environment(store) }
    }
}

/// `-narrow` draws the window at the 360 × 420 minimum inside a larger screen.
struct StudyFrame: View {
    @Environment(Store.self) private var store
    var body: some View {
        if store.options.narrow {
            ZStack {
                Color(.systemGray5).ignoresSafeArea()
                PagesWindow()
                    .frame(width: 360, height: 420)
                    .clipShape(.rect(cornerRadius: 18))
                    .overlay(RoundedRectangle(cornerRadius: 18).strokeBorder(.separator))
                    .accessibilityIdentifier("study.narrowFrame")
            }
        } else {
            PagesWindow()
        }
    }
}

struct PagesWindow: View {
    @Environment(Store.self) private var store
    var body: some View {
        @Bindable var store = store
        VStack(spacing: 0) {
            if store.options.installed { InstalledBar() }
            GeometryReader { geo in
                // A phone keeps the stack in both orientations (index: Phone navigation).
                if UIDevice.current.userInterfaceIdiom == .phone || geo.size.width < 700 {
                    PhoneStack()
                } else {
                    Workspace(width: geo.size.width)
                }
            }
            NoticeToast()
        }
        .sheet(isPresented: $store.showingAdd) { AddSiteSheet() }
        .sheet(item: $store.preview) { AddressPreview(site: $0) }
        .background(Shortcuts())
    }
}

/// ⌘N adds a site; ⇧⌘F focuses Sites search.
struct Shortcuts: View {
    @Environment(Store.self) private var store
    var body: some View {
        ZStack {
            Button("Add Site") { store.beginAdd() }.keyboardShortcut("n").disabled(!store.canAdd)
            if store.options.has("events") {
                Button("Simulate external update") {
                    store.simulateExternalChange()
                    store.refresh()
                }.keyboardShortcut("u", modifiers: [.command, .shift])
            }
            Button("Search Sites") {
                store.area = .sites
                store.path = [.area(.sites)]
                store.searchRequest = true
            }
            .keyboardShortcut("f", modifiers: [.command, .shift])
            .disabled(store.sites.isEmpty || store.phase != .ready)
        }
        .frame(width: 0, height: 0).opacity(0).accessibilityHidden(true)
    }
}

// MARK: Phone: full-width root, no Back on the root

struct PhoneStack: View {
    @Environment(Store.self) private var store
    var body: some View {
        @Bindable var store = store
        NavigationStack(path: $store.path) {
            PhoneRoot()
                .navigationDestination(for: Route.self) { route in
                    switch route {
                    case .area(.sites): SitesList(mode: .phone)
                    case .area(.settings): SettingsView()
                    case .area(.log): LogView()
                    case .site(let id):
                        if let site = store.site(id) { SiteDetail(site: site) }
                        else { ContentUnavailableView("Site Removed", systemImage: "globe",
                                description: Text("This site is no longer published.")) }
                    }
                }
        }
    }
}

struct PhoneRoot: View {
    var body: some View {
        List {
            Section {
                ForEach(Area.allCases) { area in
                    NavigationLink(value: Route.area(area)) { AreaLabel(area: area) }
                        .accessibilityIdentifier("area.\(area.rawValue)")
                }
            }
            Section("Hosting") {
                StatusCard().listRowInsets(EdgeInsets()).listRowBackground(Color.clear)
            }
        }
        .navigationTitle("Pages")
        .toolbar { ToolbarItem(placement: .topBarTrailing) { FixtureMenu() } }
    }
}

// MARK: iPad: sidebar 210, sites 320, site 502 of 1032; below 900 the sidebar overlays

struct Workspace: View {
    let width: CGFloat
    @Environment(Store.self) private var store
    @State private var showSidebar = false
    private var wide: Bool { width >= 900 }

    var body: some View {
        HStack(spacing: 0) {
            if wide {
                NavigationStack { Sidebar() }.frame(width: width * 210 / 1032)
                Divider().ignoresSafeArea()
            }
            switch store.area ?? .sites {
            case .sites:
                NavigationStack {
                    SitesList(mode: .column, showsStatus: !wide)
                        .toolbar { sidebarButton }
                }
                // Anchor to the column, outside the list’s lingering keyboard inset.
                .overlay(alignment: .bottomTrailing) {
                    if store.canAdd {
                        FloatingActions(showsSearch: false)
                            .padding(.horizontal, 16).padding(.bottom, 8)
                    }
                }
                .frame(width: wide ? width * 320 / 1032 : 320)
                Divider().ignoresSafeArea()
                NavigationStack { detail }.frame(maxWidth: .infinity)
            case .settings: NavigationStack { SettingsView().toolbar { sidebarButton } }
            case .log: NavigationStack { LogView().toolbar { sidebarButton } }
            }
        }
        .accessibilityHidden(!wide && showSidebar)
        .overlay(alignment: .leading) {
            if !wide && showSidebar {
                ZStack(alignment: .leading) {
                    Color.black.opacity(0.25).ignoresSafeArea()
                        .onTapGesture { showSidebar = false }
                        .accessibilityLabel("Close Sidebar").accessibilityAddTraits(.isButton)
                    NavigationStack {
                        Sidebar()
                            .toolbar {
                                ToolbarItem(placement: .topBarLeading) {
                                    Button("Close Sidebar", systemImage: "xmark") { showSidebar = false }
                                }
                            }
                    }.frame(width: 280)
                }
            }
        }
        .onChange(of: store.area) { showSidebar = false }
        .onChange(of: wide) { showSidebar = false }
    }

    @ToolbarContentBuilder private var sidebarButton: some ToolbarContent {
        if !wide {
            ToolbarItem(placement: .topBarLeading) {
                Button { showSidebar = true } label: { Label("Sidebar", systemImage: "sidebar.left") }
                    .accessibilityIdentifier("workspace.sidebar")
            }
        }
    }

    @ViewBuilder private var detail: some View {
        if let site = store.site(store.selection) {
            SiteDetail(site: site).id(site.id)
        } else {
            ContentUnavailableView("No Site Selected", systemImage: "globe",
                description: Text(store.sites.isEmpty ? "Published sites appear here." : "Choose a site to see its address and folder."))
                .accessibilityIdentifier("detail.placeholder")
        }
    }
}

struct Sidebar: View {
    @Environment(Store.self) private var store
    var body: some View {
        @Bindable var store = store
        List(selection: $store.area) {
            ForEach(Area.allCases) { area in
                AreaLabel(area: area).tag(area).accessibilityIdentifier("area.\(area.rawValue)")
            }
            Section { StatusCard().listRowInsets(EdgeInsets()).listRowBackground(Color.clear) }
        }
        .navigationTitle("Pages")
        .toolbar { ToolbarItem(placement: .topBarTrailing) { FixtureMenu() } }
    }
}

struct AreaLabel: View {
    let area: Area
    @Environment(Store.self) private var store
    var body: some View {
        Label {
            HStack {
                Text(area.title)
                Spacer()
                if area == .sites && store.provider == .alpha && store.phase == .ready {
                    Text("\(store.sites.count)").foregroundStyle(.secondary).monospacedDigit()
                }
            }
        } icon: { Image(systemName: area.symbol) }
        .frame(minHeight: 44)
    }
}

/// The mock reserves its own space above navigation. Its commands are
/// mock and disabled; the centre keeps a 44-point slot for the host's control.
struct InstalledBar: View {
    var body: some View {
        ZStack {
            Menu {
                Button("Minimise (mock)", systemImage: "minus") {}.disabled(true)
                Button("Close Pages (mock)", systemImage: "xmark") {}.disabled(true)
            } label: {
                Label("Window menu", systemImage: "ellipsis").labelStyle(.iconOnly)
                    .frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())
            }
            .accessibilityIdentifier("window.menu")
        }.frame(maxWidth: .infinity)
        .accessibilityLabel("Window menu")
        .padding(.horizontal, 12)
        .background(Color(.secondarySystemBackground))
        .overlay(alignment: .bottom) { Divider() }
    }
}
