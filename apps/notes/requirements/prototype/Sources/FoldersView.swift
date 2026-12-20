// Folders: the places, as iOS 18 Notes lists them (All Notes, each folder, Recently Deleted, one group), in the house
// look: white rows in a rounded group on the grey ground, each with its symbol, name, count and chevron (rules 10, 11).
import SwiftUI

struct FoldersView: View {
    @Environment(Store.self) private var store
    let ask: (Question) -> Void
    /// iPad: compose lives top right of the note's panel (rule 20), so this column has only New Folder.
    var wide = false

    var body: some View {
        @Bindable var store = store
        List(selection: $store.place) {
            Section {
                row(.all, symbol: "folder")
                ForEach(store.folders) { folder in
                    row(.folder(folder.id), symbol: "folder")
                        // A shortcut to Delete Folder, which the folder's own ⋯ also has (Patterns › Row actions).
                        .swipeActions(edge: .trailing) {
                            if folder.id != Store.firstFolder {
                                Button(role: .destructive) { ask(.deleteFolder(folder.id)) } label: { Label("Delete", systemImage: "trash") }
                            }
                        }
                        .contextMenu {
                            if folder.id != Store.firstFolder {
                                Button(role: .destructive) { ask(.deleteFolder(folder.id)) } label: { Label("Delete Folder", systemImage: "trash") }
                            }
                        }
                }
                row(.deleted, symbol: "trash")
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Folders")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                // iPhone: compose is the primary action, outermost (the group's last); New Folder to its left (rule 4).
                Button { ask(.newFolder("")) } label: { Label("New Folder", systemImage: "folder.badge.plus") }
                if !wide {
                    Button { store.compose() } label: { Label("New Note", systemImage: "square.and.pencil") }
                        .disabled(store.place == .deleted)
                }
            }
        }
    }

    private func row(_ place: Place, symbol: String) -> some View {
        // A link, so the phone shows the place's chevron (rule 11); the split view's selection follows it.
        NavigationLink(value: place) {
            Label {
                Text(store.title(of: place)).lineLimit(1)
            } icon: {
                Image(systemName: symbol)
            }
            .badge(store.failed ? 0 : store.notes(in: place).count)
        }
    }
}
