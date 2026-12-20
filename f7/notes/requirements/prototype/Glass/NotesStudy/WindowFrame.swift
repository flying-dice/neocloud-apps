import SwiftUI
import UIKit

/// Whole window. Chooses the column arrangement by width and hides
/// content behind an opaque privacy cover when the scene is inactive.
struct WindowFrame: View {
    @Bindable var store: Store
    @Environment(\.scenePhase) private var phase
    @Environment(\.dynamicTypeSize) private var textSize
    private let fixture = Fixture()

    var body: some View {
        Group {
            if fixture.mini360 {
                ZStack {
                    Color.black.opacity(0.85).ignoresSafeArea()
                    content.frame(width: 360, height: 420)
                        .clipShape(.rect(cornerRadius: 16))
                }
            } else {
                content
            }
        }
        .background {
            Group {
                Button("Search all notes") { store.requestSearch() }
                    .keyboardShortcut("f", modifiers: [.command, .shift])
                Button("Compose") { store.compose() }.keyboardShortcut("n")
                if store.toast?.undoNoteID != nil, store.selected == nil {
                    Button("Undo Delete") { store.undoDelete() }.keyboardShortcut("z")
                }
            }.frame(width: 0, height: 0).opacity(0).accessibilityHidden(true)
        }
        .environment(\.hostsWindowMenu, fixture.installed)
        .dynamicTypeSize(fixture.has("-ax") ? .accessibility5 : textSize)
        .background(TraitOverrides(ax: fixture.has("-ax"), contrast: fixture.has("-contrast")))
        .accessibilityHidden(phase != .active)
        .overlay { if phase != .active { PrivacyCover() } }
        .onChange(of: phase) { _, p in if p != .active { store.flushOnInactive() } }
    }

    @ViewBuilder private var content: some View {
        switch store.load {
        case .loading:
            ProgressView("Loading Notes")
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color(.systemGroupedBackground))
                .accessibilityIdentifier("state.loading")
        case .failed:
            ContentUnavailableView {
                Label("Notes Couldn’t Load", systemImage: "exclamationmark.triangle")
            } description: {
                Text("Check the connection and try again.")
            } actions: {
                Button("Try Again") { store.retryLoad() }
                    .buttonStyle(.borderedProminent)
                    .accessibilityIdentifier("load.retry")
            }
            .background(Color(.systemGroupedBackground))
            .accessibilityIdentifier("state.loadFailed")
        case .ready:
            Columns(store: store)
        }
    }
}

/// Applies -ax and -contrast to UIKit content (the note text view) as well.
private struct TraitOverrides: UIViewRepresentable {
    let ax: Bool, contrast: Bool
    func makeUIView(context: Context) -> WindowTraitApplier { WindowTraitApplier(ax: ax, contrast: contrast) }
    func updateUIView(_ v: WindowTraitApplier, context: Context) {}
    final class WindowTraitApplier: UIView {
        let ax: Bool, contrast: Bool
        init(ax: Bool, contrast: Bool) { self.ax = ax; self.contrast = contrast; super.init(frame: .zero) }
        required init?(coder: NSCoder) { nil }
        override func didMoveToWindow() {
            guard let w = window else { return }
            if ax { w.traitOverrides.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge }
            if contrast { w.traitOverrides.accessibilityContrast = .high }
        }
    }
}

struct Columns: View {
    @Bindable var store: Store
    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width
            let phone = UIDevice.current.userInterfaceIdiom == .phone
            Group {
                if !phone && w >= 900 {
                    HStack(spacing: 0) {
                        NavigationStack { SidebarView(store: store) }
                            .frame(width: w * 225 / 1032)
                        Divider()
                        NavigationStack { NoteListView(store: store, showsFolders: false) }
                            .environment(\.hostsWindowMenu, false)
                            .frame(width: w * 320 / 1032)
                        Divider()
                        NavigationStack { DetailView(store: store) }
                            .environment(\.hostsWindowMenu, false)
                    }
                    .accessibilityIdentifier("layout.three")
                } else if !phone && w >= 700 {
                    HStack(spacing: 0) {
                        NavigationStack { NoteListView(store: store, showsFolders: true) }
                            .frame(width: 320)
                        Divider()
                        NavigationStack { DetailView(store: store) }
                            .environment(\.hostsWindowMenu, false)
                    }
                    .allowsHitTesting(!store.drawerOpen)
                    .accessibilityHidden(store.drawerOpen)
                    .overlay(alignment: .leading) { FolderDrawer(store: store) }
                    .accessibilityIdentifier("layout.two")
                } else {
                    PhoneStack(store: store)
                        .environment(\.compactStack, true)
                        .accessibilityIdentifier("layout.stack")
                }
            }
            .sheet(isPresented: $store.showNewFolder) { NewFolderSheet(store: store) }
        }
    }
}

/// 700 to 899. Opaque drawer with a Close control and an inert, dimmed background.
struct FolderDrawer: View {
    @Bindable var store: Store
    var body: some View {
        if store.drawerOpen {
            ZStack(alignment: .leading) {
                Color.black.opacity(0.25)
                    .contentShape(.rect)
                    .onTapGesture { close() }
                    .accessibilityHidden(true)
                NavigationStack {
                    SidebarView(store: store)
                        .environment(\.hostsWindowMenu, false)
                        .toolbar {
                            ToolbarItem(placement: .topBarTrailing) {
                                Button("Close", systemImage: "xmark") { close() }
                                    .keyboardShortcut(.escape, modifiers: [])
                                    .accessibilityIdentifier("drawer.close")
                            }
                        }
                }
                .frame(width: 300)
                .background(Color(.systemGroupedBackground))
                .accessibilityAddTraits(.isModal)
                .transition(.move(edge: .leading))
            }
            .accessibilityIdentifier("drawer")
        }
    }
    private func close() { withAnimation { store.drawerOpen = false } }
}

/// Phones in both orientations. Path changes are refused while a save has failed.
struct PhoneStack: View {
    @Bindable var store: Store
    var body: some View {
        let path = Binding(get: { store.phonePath }, set: { new in
            if new.count < store.phonePath.count, !store.leaveCurrent() { return }
            if new.count < 2 { store.selected = nil }
            store.phonePath = new
        })
        NavigationStack(path: path) {
            SidebarView(store: store)
                .navigationDestination(for: Route.self) { r in
                    switch r {
                    case .list: NoteListView(store: store, showsFolders: false)
                    case .note: DetailView(store: store)
                    }
                }
        }
    }
}

struct PrivacyCover: View {
    var body: some View {
        ZStack {
            Color(.systemGroupedBackground)
            Image(systemName: "note.text").font(.system(size: 48)).foregroundStyle(.secondary)
        }
        .ignoresSafeArea()
        .accessibilityIdentifier("privacy.cover")
    }
}

/// Mocked NeoCloud window menu, placed in the first column's toolbar.
struct WindowMenu: View {
    @Bindable var store: Store
    var body: some View {
        Menu("Window", systemImage: "macwindow") {
            Button("Minimise") { store.announce("Minimise is mocked") }
            Button("Zoom") { store.announce("Zoom is mocked") }
            Divider()
            Button("Close Window", role: .destructive) { store.announce("Close is mocked") }
        }
        .accessibilityIdentifier("window.menu")
    }
}
