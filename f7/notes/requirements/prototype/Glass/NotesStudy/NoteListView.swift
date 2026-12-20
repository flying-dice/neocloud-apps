import SwiftUI

struct NoteListView: View {
    @Bindable var store: Store
    let showsFolders: Bool
    @Environment(\.compactStack) private var compact
    @Environment(\.hostsWindowMenu) private var hostsWindowMenu
    @FocusState private var searchFocused: Bool

    private var searching: Bool { !store.search.trimmingCharacters(in: .whitespaces).isEmpty }
    private var allowsSearch: Bool { store.place != .deleted }

    var body: some View {
        content
            .background(Color(.systemGroupedBackground))
            .navigationTitle(searching ? "Search" : store.placeTitle)
            .navigationBarTitleDisplayMode(compact ? .large : .inline)
            .modifier(SearchIfAllowed(store: store, focused: $searchFocused, compact: compact))
            .toolbar { toolbar }
            .safeAreaInset(edge: .bottom) {
                if !compact { TabletBottomControls(store: store) }
                else {
                    VStack(spacing: 8) {
                        if let t = store.toast { ToastView(store: store, toast: t) }
                        if allowsSearch { CaptureBar(store: store, focused: $searchFocused) }
                    }.padding(.bottom, 8)
                }
            }
            .folderDeleteConfirmation(store: store)
            .onChange(of: store.searchToken, initial: true) { consumeSearchFocus() }
            .onAppear { consumeSearchFocus() }
    }

    private func consumeSearchFocus() {
        guard store.pendingSearchFocus, allowsSearch else { return }
        store.pendingSearchFocus = false
        let token = store.searchToken
        Task {
            try? await Task.sleep(for: .milliseconds(350))
            guard token == store.searchToken, store.phonePath == [.list] else { return }
            searchFocused = true
        }
    }

    @ViewBuilder private var content: some View {
        let notes = store.visible
        if notes.isEmpty {
            Group {
                if searching {
                    ContentUnavailableView.search(text: store.search)
                } else if store.place == .deleted {
                    ContentUnavailableView("No Deleted Notes", systemImage: "trash",
                                           description: Text("Deleted notes stay here for 30 days."))
                } else {
                    ContentUnavailableView("No Notes", systemImage: "square.and.pencil",
                                           description: Text("Tap the compose button to start a note."))
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .accessibilityIdentifier("list.empty")
        } else {
            List {
                if searching { listCaption("Results from all folders") }
                if store.place == .deleted && !searching { listCaption("Notes are removed 30 days after they are deleted.") }
                let groups = DateGroups.make(notes, pinnedFirst: store.place != .deleted)
                ForEach(groups, id: \.title) { g in
                    Section {
                        ForEach(g.notes) { n in
                            NoteRow(store: store, note: n, showFolder: searching || store.place == .all, warm: !compact)
                        }
                    } header: {
                        Text(g.title).font(compact ? .title3.bold() : .subheadline.bold())
                            .foregroundStyle(compact ? .primary : Color.rowSecondary)
                            .textCase(nil)
                    } footer: {
                        if g.title == groups.last?.title { countFooter(notes) }
                    }
                }
            }
            .listStyle(.insetGrouped)
            .scrollEdgeEffectStyle(.soft, for: .bottom)
            .accessibilityIdentifier("list")
        }
    }

    private func listCaption(_ s: String) -> some View {
        Text(s).font(.footnote).foregroundStyle(Color.rowSecondary).listRowBackground(Color.clear)
    }

    private func countFooter(_ notes: [Note]) -> some View {
        let n = notes.filter { !$0.isBlank }.count
        return Text(n == 1 ? "1 Note" : "\(n) Notes")
            .font(.footnote).foregroundStyle(Color.rowSecondary)
            .frame(maxWidth: .infinity)
            .padding(.top, 8)
            .accessibilityIdentifier("list.count")
    }

    @ToolbarContentBuilder private var toolbar: some ToolbarContent {
        if hostsWindowMenu {
            ToolbarItem(placement: .topBarLeading) { WindowMenu(store: store) }
        }
        if showsFolders {
            ToolbarItem(placement: .topBarLeading) {
                Button("Folders", systemImage: "sidebar.leading") {
                    withAnimation { store.drawerOpen.toggle() }
                }
                .accessibilityIdentifier("toolbar.folders")
            }
        }
        ToolbarItem(placement: .topBarTrailing) {
            Menu("More", systemImage: "ellipsis") {
                if case .folder(let f) = store.place, f != store.firstFolder.id {
                    Button("Delete Folder", systemImage: "trash", role: .destructive) { store.pendingFolderDelete = f }
                        .accessibilityIdentifier("list.deleteFolder")
                }
                Section("Simulation (prototype only)") { SimulationItems(store: store) }
            }
            .accessibilityIdentifier("list.more")
        }

    }
}

private struct SearchIfAllowed: ViewModifier {
    @Bindable var store: Store
    var focused: FocusState<Bool>.Binding
    let compact: Bool
    func body(content: Content) -> some View {
        if store.place == .deleted || compact {
            content
        } else {
            content
                .searchable(text: $store.search, placement: .navigationBarDrawer(displayMode: .always), prompt: "Search all notes")
                .searchFocused(focused)
                .accessibilityIdentifier("search")
        }
    }
}

/// Native search mode replaces compose with Cancel. Keep a sibling button
/// mounted even while filtering, so a new note is always one tap away.
struct CaptureBar: View {
    @Bindable var store: Store
    var focused: FocusState<Bool>.Binding
    var body: some View {
        GlassEffectContainer(spacing: 8) {
            HStack(spacing: 12) {
                HStack(spacing: 8) {
                    Image(systemName: "magnifyingglass").accessibilityHidden(true)
                    TextField("Search all notes", text: $store.search, prompt: Text("Search all notes").foregroundColor(.rowSecondary))
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .submitLabel(.search)
                        .focused(focused)
                        .accessibilityIdentifier("find")
                        .frame(minHeight: 48)
                    if !store.search.isEmpty {
                        Button { store.search = "" } label: {
                            Image(systemName: "xmark.circle.fill").frame(width: 44, height: 44)
                        }
                        .accessibilityLabel("Clear search")
                    }
                }
                .padding(.horizontal, 14)
                .glassEffect(.regular, in: .capsule)
                Button { focused.wrappedValue = false; store.compose() } label: {
                    Image(systemName: "square.and.pencil").frame(width: 50, height: 50).contentShape(.rect)
                }
                .buttonStyle(.plain)
                .foregroundStyle(.tint)
                .glassEffect(.regular.interactive(), in: .circle)
                .accessibilityLabel("New Note")
                .accessibilityIdentifier("compose")
            }
            .font(.title3)
            .dynamicTypeSize(...DynamicTypeSize.xxLarge)
        }.padding(.horizontal, 16)
    }
}

/// Tablet columns. A single glass compose sized to content. The count is a plain footer.
struct TabletBottomControls: View {
    @Bindable var store: Store
    var body: some View {
        VStack(alignment: .trailing, spacing: 8) {
            if let t = store.toast { ToastView(store: store, toast: t).frame(maxWidth: .infinity) }
            if store.place != .deleted {
                Button { store.compose() } label: {
                    Image(systemName: "square.and.pencil").font(.title3).frame(width: 48, height: 48).contentShape(.rect)
                }
                .buttonStyle(.plain).foregroundStyle(.tint)
                .glassEffect(.regular.interactive(), in: .circle)
                .accessibilityLabel("New Note")
                .accessibilityIdentifier("compose")
            }
        }
        .frame(maxWidth: .infinity, alignment: .trailing)
        .padding(.horizontal, 20).padding(.bottom, 8)
    }
}

struct ToastView: View {
    @Bindable var store: Store
    let toast: Toast
    var body: some View {
        HStack(spacing: 12) {
            Text(toast.message).lineLimit(3)
            if toast.undoNoteID != nil {
                Button { store.undoDelete() } label: {
                    Text("Undo").bold().frame(minWidth: 44, minHeight: 44).contentShape(.rect)
                }
                    .accessibilityIdentifier("toast.undo")
            }
        }
        .padding(.horizontal, 16).frame(minHeight: 44)
        .glassEffect(.regular, in: .capsule)
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("toast")
    }
}
