// The places, as iOS 18 Notes' Folders: the notebooks, then the open notebook's library, then its tags. White rows in
// rounded groups on the grey ground, each with its symbol, a count in grey and a chevron (STYLE-GUIDE rules 10, 11).
// A notebook is chosen in place, with a checkmark, as Settings' inline choices (decisions/002): there is no screen
// above this one, so the notes are never more than one step from the notebooks.
import SwiftUI

struct PlacesView: View {
    @Environment(Store.self) private var store
    @Binding var sheet: SheetRoute?
    /// The window shows the note beside the notes (an iPad): New Note sits top right of the note's panel, not here.
    var wide = false

    var body: some View {
        @Bindable var store = store
        List(selection: Binding(get: { store.place }, set: { if !store.locked { store.place = $0 } })) {
            Section {
                ForEach(store.notebooks) { notebook in
                    Button { store.chooseNotebook(notebook.id) } label: {
                        HStack {
                            Label { Text(notebook.name).lineLimit(1).foregroundStyle(Color.primary) } icon: { Image(systemName: "book") }
                            Spacer(minLength: 8)
                            Text("\(store.count(notebook))").foregroundStyle(Color(.secondaryLabel))
                            // The open notebook: a checkmark where the others' chevron is not (it is a choice, not a place).
                            Image(systemName: "checkmark").font(.body.weight(.semibold)).foregroundStyle(Color.accentColor)
                                .opacity(notebook.id == store.notebook ? 1 : 0)
                                .accessibilityHidden(notebook.id != store.notebook)
                        }
                    }
                    .accessibilityAddTraits(notebook.id == store.notebook ? .isSelected : [])
                    .swipeActions(edge: .trailing) {
                        if store.notebooks.count > 1 {
                            Button(role: .destructive) { store.asking = .deleteNotebook(notebook.id) } label: { Label("Delete", systemImage: "trash") }
                        }
                    }
                    .contextMenu {
                        Button(role: .destructive) { store.asking = .deleteNotebook(notebook.id) } label: { Label("Delete Notebook", systemImage: "trash") }
                            .disabled(store.notebooks.count < 2)
                    }
                }
            }
            Section(store.openNotebook.name) {
                place(.all, symbol: "note.text", count: store.notebookNotes.count)
                // Today's note: one step, opened among All Notes (stories/009).
                Button { store.openToday() } label: {
                    HStack {
                        Label { Text("Today").foregroundStyle(Color.primary) } icon: { Image(systemName: "calendar") }
                        Spacer(minLength: 8)
                        if !wide { Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(Color(.tertiaryLabel)).accessibilityHidden(true) }
                    }
                }
                place(.bookmarked, symbol: "bookmark.fill", count: store.notes(in: .bookmarked).count)
                place(.graph, symbol: "map", count: nil)
            }
            if !store.tags.isEmpty {
                Section("Tags") {
                    ForEach(store.tags, id: \.tag) { item in
                        place(.tag(item.tag), symbol: "number", count: item.count, name: item.tag)
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Notebooks")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                Menu {
                    Button { sheet = .newNotebook("") } label: { Label("New Notebook", systemImage: "plus") }
                } label: { Label("More", systemImage: "ellipsis.circle") }
                .accessibilityIdentifier("places-more")
                if !wide {
                    Button { store.newNote() } label: { Label("New Note", systemImage: "square.and.pencil") }
                }
            }
        }
        .alert(deleteTitle, isPresented: Binding(get: { if case .deleteNotebook = store.asking { true } else { false } },
                                                 set: { if !$0 { store.asking = nil } })) {
            Button("Cancel", role: .cancel) { store.asking = nil }
            Button("Delete", role: .destructive) {
                if case .deleteNotebook(let id) = store.asking { store.deleteNotebook(id) }
                store.asking = nil
            }
        } message: {
            Text("Its notes are deleted with it. You can’t undo this.")
        }
    }

    private var deleteTitle: String {
        guard case .deleteNotebook(let id) = store.asking, let notebook = store.notebooks.first(where: { $0.id == id }) else { return "" }
        return "Delete “\(notebook.name)”?"
    }

    /// A place: its symbol, its name, a count in grey, and on iPhone a chevron (rule 11; iOS 18 Files' Browse). On iPad
    /// the open place is highlighted instead, as iPadOS Notes' folders.
    private func place(_ place: Place, symbol: String, count: Int?, name: String? = nil) -> some View {
        HStack {
            Label { Text(name ?? place.title).lineLimit(1) } icon: { Image(systemName: symbol) }
            Spacer(minLength: 8)
            if let count { Text("\(count)").foregroundStyle(Color(.secondaryLabel)) }
            if !wide { Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(Color(.tertiaryLabel)).accessibilityHidden(true) }
        }
        .tag(place)
    }
}
