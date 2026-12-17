import SwiftUI

extension EnvironmentValues {
    /// True in the phone stack. Selects the shared compact frame.
    @Entry var compactStack = false
    /// True when the mocked installed window menu belongs to this column's toolbar.
    @Entry var hostsWindowMenu = false
}

extension Color {
    /// Secondary text with more contrast than system secondary on white and warm rows.
    static let rowSecondary = Color(light: .init(red: 0.29, green: 0.29, blue: 0.31),
                                    dark: .init(red: 0.80, green: 0.80, blue: 0.82))
}

struct DetailView: View {
    @Bindable var store: Store

    var body: some View {
        Group {
            if let n = store.note(store.selected) {
                if n.deletedAt != nil {
                    DeletedNoteView(store: store, note: n).id(n.id)
                } else {
                    EditorView(store: store, note: n).id(n.id)
                }
            } else {
                ContentUnavailableView("No Note Selected", systemImage: "note.text")
                    .accessibilityIdentifier("detail.none")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemBackground))
        .navigationTitle("Note")
        .navigationBarTitleDisplayMode(.inline)
        .navigationBarBackButtonHidden(store.isFailed)
    }
}

struct EditorView: View {
    @Bindable var store: Store
    let note: Note
    @Environment(\.compactStack) private var compact

    var body: some View {
        let text = store.text(for: note.id)
        VStack(spacing: 0) {
            if store.isFailed || store.heldAgentText[note.id] != nil || store.savedRetry == note.id {
                ScrollView {
                    VStack(spacing: 0) {
                        switch store.save {
                        case .failed(let id) where id == note.id: SaveFailedBanner(store: store, noteID: id, pending: false)
                        case .retrying(let id) where id == note.id: SaveFailedBanner(store: store, noteID: id, pending: true)
                        default:
                            if store.savedRetry == note.id {
                                Label("Saved", systemImage: "checkmark.circle")
                                    .frame(maxWidth: .infinity, minHeight: 120)
                                    .background(Color(.secondarySystemBackground))
                                    .allowsHitTesting(false)
                            }
                        }
                        if store.heldAgentText[note.id] != nil { HeldAgentBanner(store: store, noteID: note.id) }
                    }
                    .fixedSize(horizontal: false, vertical: true)
                }
                .scrollBounceBehavior(.basedOnSize)
                .frame(maxHeight: store.heldAgentText[note.id] == nil ? 160 : 290)
                .dynamicTypeSize(...DynamicTypeSize.xxLarge)
                .onChange(of: store.isFailed, initial: true) { _, failed in
                    guard failed else { return }
                    UIApplication.shared.sendAction(#selector(UIResponder.resignFirstResponder), to: nil, from: nil, for: nil)
                }
            }
            HStack(spacing: 6) {
                Text("Edited \(note.edited.formatted(date: .long, time: .shortened))")
                    .accessibilityIdentifier("note.edited")
                Image(systemName: "folder").accessibilityHidden(true)
                Text(store.folder(note.folderID)?.name ?? "").lineLimit(1)
                    .accessibilityLabel("Folder \(store.folder(note.folderID)?.name ?? "")")
                    .accessibilityIdentifier("note.folder")
            }
            .font(.footnote).foregroundStyle(Color.rowSecondary)
            .dynamicTypeSize(...DynamicTypeSize.xxLarge)
            .padding(.top, 12).padding(.horizontal, 20)
            NoteTextView(store: store, noteID: note.id, editable: true, focusToken: store.focusToken)
                .allowsHitTesting(store.savedRetry != note.id)
                .accessibilityIdentifier("note.body")
            if text.count >= 19_000 {
                Text(text.count >= Note.limit ? "20,000 of 20,000 characters. Text beyond this is not kept." : "\(text.count.formatted()) of 20,000 characters")
                    .font(.footnote).foregroundStyle(Color.rowSecondary).padding(8)
                    .accessibilityIdentifier("note.limit")
            }
        }
        .toolbar {
            ToolbarItemGroup(placement: .topBarTrailing) {
                Button(note.pinned ? "Unpin" : "Pin", systemImage: note.pinned ? "pin.slash" : "pin") {
                    store.togglePin(note.id)
                }
                .accessibilityIdentifier("note.pin")
                Menu("Move", systemImage: "folder") {
                    ForEach(store.folders) { f in
                        Button { store.move(note.id, to: f) } label: {
                            if f.id == note.folderID { Label(f.name, systemImage: "checkmark") } else { Text(f.name) }
                        }
                    }
                }
                .accessibilityIdentifier("note.move")
                Button("Delete", systemImage: "trash") { store.delete(note.id) }
                    .disabled(store.isFailed)
                    .accessibilityIdentifier("note.delete")
                if compact {
                    Menu("Simulate", systemImage: "testtube.2") {
                        Section("Simulation (prototype only)") { SimulationItems(store: store) }
                    }
                    .accessibilityIdentifier("note.simulate")
                }
            }
        }
        .safeAreaInset(edge: .bottom) {
            // The list owns the toast where it is visible, so it is shown once.
            if compact, let t = store.toast { ToastView(store: store, toast: t).padding(.bottom, 8) }
        }
    }
}

/// Opaque message beside the text it is about. Retry sits inside it and
/// keeps its footprint while pending so nothing moves under a repeated tap.
struct SaveFailedBanner: View {
    @Bindable var store: Store
    let noteID: UUID
    let pending: Bool
    var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack { message; Spacer(); retry }
            VStack(alignment: .leading, spacing: 8) { message; retry }
        }
        .padding(12)
        .background(Color(.secondarySystemBackground), in: .rect(cornerRadius: 12))
        .padding([.horizontal, .top], 12)
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("save.failed")
    }
    private var message: some View {
        Label("Couldn’t save. Your text is still here.", systemImage: "exclamationmark.triangle.fill")
            .foregroundStyle(.primary)
            .symbolRenderingMode(.multicolor)
    }
    private var retry: some View {
        Button { store.retry(noteID) } label: {
            ZStack {
                Text("Try Saving Again").frame(minHeight: 30).fixedSize(horizontal: false, vertical: true).opacity(pending ? 0 : 1)
                if pending { ProgressView().accessibilityLabel("Saving") }
            }
        }
        .buttonStyle(.borderedProminent)
        .controlSize(.large)
        .disabled(pending)
        .frame(minHeight: 44)
        .accessibilityIdentifier("save.retry")
    }
}

struct HeldAgentBanner: View {
    @Bindable var store: Store
    let noteID: UUID
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("An agent added to this note. Your text is kept.", systemImage: "person.badge.clock")
            Button { store.reviewHeld(noteID) } label: {
                Text("Keep Agent Text as a Separate Note").frame(minHeight: 44).contentShape(.rect)
            }
                .accessibilityIdentifier("agent.review")
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(Color(.secondarySystemBackground), in: .rect(cornerRadius: 12))
        .padding([.horizontal, .top], 12)
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("agent.held")
    }
}

struct DeletedNoteView: View {
    @Bindable var store: Store
    let note: Note
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Group {
                Text("Deleted \(note.deletedAt!.formatted(date: .long, time: .shortened))")
                Text("Edited \(note.edited.formatted(date: .long, time: .shortened))")
            }
            .font(.footnote).foregroundStyle(Color.rowSecondary)
            .frame(maxWidth: .infinity)
            NoteTextView(store: store, noteID: note.id, editable: false, focusToken: 0)
                .accessibilityIdentifier("note.body.readonly")
        }
        .padding(.top, 12)
        .toolbar {
            ToolbarItemGroup(placement: .topBarTrailing) {
                Button("Recover", systemImage: "arrow.uturn.backward") { store.recover(note.id) }
                    .accessibilityIdentifier("note.recover")
                Button("Delete", systemImage: "trash") { store.pendingForever = note.id }
                    .accessibilityIdentifier("note.deleteForever")
            }
        }
        .alert("Delete This Note Forever?",
               isPresented: Binding(get: { store.pendingForever == note.id }, set: { if !$0 { store.pendingForever = nil } }),
               presenting: note.id) { id in
            Button("Cancel", role: .cancel) { store.pendingForever = nil }
            Button("Delete", role: .destructive) { store.deleteForever(id) }
                .accessibilityIdentifier("forever.confirm")
        } message: { _ in
            Text("“\(note.title)” will be deleted. You can’t bring it back.")
        }
    }
}
