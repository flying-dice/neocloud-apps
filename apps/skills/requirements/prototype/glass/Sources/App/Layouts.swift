import SwiftUI

enum ReadMode: String, CaseIterable { case preview = "Preview", source = "Source" }
enum Route: Hashable { case list, reader }

struct EditorSession: Identifiable, Equatable {
    let id = UUID()              // per opening, so a reopened same file is a new session
    let skillID: UUID
    let fileID: UUID
    let baseRevision: Int        // saved revision when the editor opened
    var draft: String
    var writing = true
    var banner: String?
    var saving = false
}

@Observable @MainActor
final class UIState {
    var addSkill = false
    var addFile: UUID?
    var pendingEditor: EditorSession?
    var confirmDeleteSkill: Skill?
    var confirmDeleteFile: (skill: UUID, file: SkillFile, skillName: String)?
    var session: EditorSession?
    var showLibrary = false
    var modes: [UUID: ReadMode] = [:]   // per file, survives rotation and Back
    var path: [Route] = []              // phone stack, kept across breakpoint crossings
    /// Latest search intent; a newly mounted field restores focus only from this.
    var searchIntent = false

    func openEditor(_ store: Store, _ skillID: UUID, _ fileID: UUID) {
        guard let f = store.file(skillID, fileID) else { return }
        session = EditorSession(skillID: skillID, fileID: fileID, baseRevision: f.revision, draft: f.text)
    }
}

typealias SearchFocus = FocusState<Bool>.Binding

/// One flat search field shared by every layout; the root owns focus.
struct QueryField: View {
    @Bindable var store: Store
    let ui: UIState
    let focus: SearchFocus
    @State private var mounted = false
    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: "magnifyingglass").foregroundStyle(.primary).accessibilityHidden(true)
            TextField("Find a skill", text: $store.query, prompt: Text(""))
                .overlay(alignment: .leading) {   // legible prompt; the native one ignores style
                    if store.query.isEmpty {
                        Text("Find a skill").foregroundStyle(Color.primary.opacity(0.76))
                            .padding(.leading, 2).allowsHitTesting(false).accessibilityHidden(true)
                    }
                }
                .focused(focus)
                .submitLabel(.done)
                .textInputAutocapitalization(.never).autocorrectionDisabled()
                .onSubmit { focus.wrappedValue = false; ui.searchIntent = false }
                .frame(minHeight: 44)
                .accessibilityIdentifier("query")
            if !store.query.isEmpty {
                Button { store.query = "" } label: {
                    Image(systemName: "xmark.circle.fill").frame(width: 44, height: 44).contentShape(.rect)
                }
                    .buttonStyle(.plain).foregroundStyle(.primary).accessibilityLabel("Clear")
                    .accessibilityIdentifier("clearQuery")
            }
        }
        .padding(.leading, 12)
        .onChange(of: focus.wrappedValue) { _, on in
            if on { ui.searchIntent = true; return }
            // Focus also drops while this field is torn down; only a live field records dismissal.
            Task { @MainActor in
                try? await Task.sleep(for: .milliseconds(120))
                if mounted, !focus.wrappedValue { ui.searchIntent = false }
            }
        }
        .task {   // cancelled automatically if this field unmounts first
            mounted = true
            try? await Task.sleep(for: .milliseconds(150))
            if !Task.isCancelled, ui.searchIntent { focus.wrappedValue = true }
        }
        .onDisappear { mounted = false }
    }
}

/// 900 pt and up: three fixed panes, each its own NavigationStack (never collapses).
struct ThreePane: View {
    @Bindable var store: Store
    let ui: UIState
    let focus: SearchFocus
    var body: some View {
        HStack(spacing: 0) {
            NavigationStack { LibraryList(store: store).navigationTitle("Library")
                .navigationBarTitleDisplayMode(.inline).windowMenu() }
                .frame(width: 240)
            Divider()
            NavigationStack { ListColumn(store: store, ui: ui, focus: focus) }.frame(width: 300)
            Divider()
            NavigationStack { ReaderOrEmpty(store: store, ui: ui) }
        }
    }
}

/// 700–899 pt: list and reader; Library opens as a sheet from the list bar.
struct TwoPane: View {
    @Bindable var store: Store
    @Bindable var ui: UIState
    let focus: SearchFocus
    var body: some View {
        HStack(spacing: 0) {
            NavigationStack {
                ListColumn(store: store, ui: ui, focus: focus)
                    .toolbar {
                        ToolbarItem(placement: .topBarLeading) {
                            Button("Library", systemImage: "sidebar.left") { ui.showLibrary = true }
                                .accessibilityIdentifier("libraryButton")
                        }
                    }
                    .windowMenu()
            }
            .frame(width: 320)
            Divider()
            NavigationStack { ReaderOrEmpty(store: store, ui: ui) }
        }
        .sheet(isPresented: $ui.showLibrary) {
            NavigationStack {
                LibraryList(store: store, onChoose: { ui.showLibrary = false })
                    .navigationTitle("Library").navigationBarTitleDisplayMode(.inline)
                    .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { ui.showLibrary = false } } }
            }
            .presentationDetents([.medium, .large])
        }
    }
}

struct ListColumn: View {
    @Bindable var store: Store
    let ui: UIState
    let focus: SearchFocus
    var body: some View {
        SkillList(store: store, onSelect: { ui.searchIntent = false; focus.wrappedValue = false })
            .navigationTitle(store.libraryTitle).navigationBarTitleDisplayMode(.inline)
            .safeAreaInset(edge: .top, spacing: 0) {   // tablet: flat field under the bar
                QueryField(store: store, ui: ui, focus: focus)
                    .background(Color(.secondarySystemBackground), in: .rect(cornerRadius: 10))
                    .padding(.horizontal).padding(.vertical, 6)
                    .background(Color(.systemBackground))
            }
            .toolbar { ToolbarItem(placement: .primaryAction) { AddSkillButton(ui: ui) } }
    }
}

struct StackLayout: View {
    @Bindable var store: Store
    @Bindable var ui: UIState
    let focus: SearchFocus
    var body: some View {
        NavigationStack(path: $ui.path) {
            LibraryList(store: store, onChoose: { ui.path = [.list] })   // reselecting current reopens it
                .navigationTitle("Library").navigationBarTitleDisplayMode(.large)
                .windowMenu()
                .navigationDestination(for: Route.self) { r in
                    switch r {
                    case .list:
                        SkillList(store: store, onSelect: { ui.searchIntent = false; focus.wrappedValue = false })
                            .navigationTitle(store.libraryTitle).navigationBarTitleDisplayMode(.large)
                            .windowMenu()
                            .safeAreaInset(edge: .bottom, spacing: 0) {   // phone: field + separate Add
                                HStack(spacing: 8) {
                                    QueryField(store: store, ui: ui, focus: focus)
                                        .glassEffect(.regular, in: .capsule)
                                    AddSkillButton(ui: ui).labelStyle(.iconOnly)
                                        .frame(width: 44, height: 44)
                                        .glassEffect(.regular.interactive(), in: .circle)
                                }
                                .padding(.horizontal).padding(.bottom, 8)
                            }
                    case .reader: ReaderOrEmpty(store: store, ui: ui).windowMenu()
                    }
                }
        }
        .onAppear(perform: syncPath)
        .onChange(of: store.selectedSkillID) { syncPath() }
        .onChange(of: ui.path) { _, p in if p.last != .reader, store.selectedSkillID != nil { store.select(nil) } }
    }
    /// Arriving from panes: an active search keeps the list; else the reader if a skill is open,
    /// else the list when filtered, never the Library.
    private func syncPath() {
        if ui.searchIntent { ui.path = [.list] }
        else if store.selectedSkillID != nil { if ui.path.last != .reader { ui.path = [.list, .reader] } }
        else if ui.path.last == .reader { ui.path.removeLast() }
        else if ui.path.isEmpty, !store.query.isEmpty || store.library != .all { ui.path = [.list] }
    }
}

struct AddSkillButton: View {
    let ui: UIState
    var body: some View {
        Button { ui.addSkill = true } label: {
            Image(systemName: "plus").frame(width: 44, height: 44).contentShape(.rect)
        }.accessibilityLabel("Add Skill").accessibilityIdentifier("addSkill")
    }
}

struct ReaderOrEmpty: View {
    @Bindable var store: Store
    let ui: UIState
    var body: some View {
        if let s = store.selected { ReaderView(store: store, ui: ui, skill: s) }
        else {
            ContentUnavailableView("No Skill Selected", systemImage: "doc.text",
                                   description: Text("Choose a skill to read what agents will be given."))
        }
    }
}
