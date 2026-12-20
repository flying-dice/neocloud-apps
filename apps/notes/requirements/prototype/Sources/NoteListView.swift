// A place's notes, as iOS 18 Notes lists them: search on the page under the bar, Pinned first, then groups by when each
// note was last edited, each in a rounded group on the grey ground; each note its title over its time and first line,
// and its folder when all notes are shown. The count closes the list.
import SwiftUI

struct NoteListView: View {
    @Environment(Store.self) private var store
    let ask: (Question) -> Void
    let compose: () -> Void
    /// iPad: compose is top right of the note's panel (rule 20); the list's bar keeps ⋯.
    var wide = false

    var body: some View {
        @Bindable var store = store
        let place = store.place ?? .all
        let searching = !store.query.trimmingCharacters(in: .whitespaces).isEmpty && place != .deleted
        let list = store.failed ? [] : searching ? store.search(store.query) : store.notes(in: place)
        let groups = searching ? (list.isEmpty ? [] : [NoteGroup(title: "Results from All Folders", notes: list)]) : store.groups(list, pinnedFirst: place != .deleted)
        List(selection: $store.selection) {
            if place == .deleted && !list.isEmpty {
                // As iOS 18 Notes: what happens to the notes here, above them.
                Text("Notes wait here for 30 days, then are deleted for good.")
                    .font(.footnote).foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity)
                    .multilineTextAlignment(.center)
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 16))
            }
            ForEach(groups) { group in
                Section {
                    ForEach(group.notes) { note in
                        NoteRow(note: note, time: store.listTime(note.edited), showFolder: place == .all || searching || place == .deleted)
                            .tag(note.id)
                            .modifier(RowActions(note: note, ask: ask))
                    }
                } header: {
                    Text(group.title)
                }
            }
            if !list.isEmpty {
                Section {} footer: {
                    Text(store.count(list.count)).frame(maxWidth: .infinity).accessibilityLabel(store.count(list.count))
                }
            }
        }
        .listStyle(.insetGrouped)
        .overlay {
            if store.failed {
                ContentUnavailableView {
                    Label("Notes Didn’t Load", systemImage: "exclamationmark.triangle")
                } description: {
                    Text("The node didn’t answer. Check your connection, then try again.")
                } actions: {
                    Button("Try Again") { store.failed = false }.buttonStyle(.bordered)
                }
            } else if list.isEmpty {
                if searching { ContentUnavailableView.search(text: store.query) }
                else if place == .deleted {
                    ContentUnavailableView("No Deleted Notes", systemImage: "trash",
                                           description: Text("Notes you delete wait here for 30 days."))
                } else {
                    ContentUnavailableView("No Notes", systemImage: "note.text",
                                           description: Text("Start a note with the compose button."))
                }
            }
        }
        // The house search: on the page under the bar, not in the bar's drawer (rule 3). Not among deleted notes.
        .safeAreaInset(edge: .top, spacing: 0) {
            if place != .deleted && !store.failed {
                PageSearchBar(text: $store.query).padding(.horizontal, 8).background(Color(.systemGroupedBackground))
            }
        }
        .navigationTitle(store.title(of: place))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                // The folder's ⋯: Delete Folder, for every folder but Notes.
                if case .folder(let id) = place, id != Store.firstFolder {
                    Menu {
                        Button(role: .destructive) { ask(.deleteFolder(id)) } label: { Label("Delete Folder", systemImage: "trash") }
                    } label: { Label("More", systemImage: "ellipsis.circle") }
                }
                // iPhone: compose outermost (the group's last item is the outermost).
                if !wide {
                    Button(action: compose) { Label("New Note", systemImage: "square.and.pencil") }
                        .keyboardShortcut("n")
                        .disabled(place == .deleted)
                }
            }
        }
    }
}

/// Shortcuts on a note's row, as iOS 18 Notes: swipe right to pin, left to delete (a full swipe deletes), and a long
/// press for Pin, Move and Delete. Among deleted notes: Recover and Delete Now, as Files' Recently Deleted.
struct RowActions: ViewModifier {
    @Environment(Store.self) private var store
    let note: Note
    let ask: (Question) -> Void

    func body(content: Content) -> some View {
        if note.deleted != nil {
            content
                .swipeActions(edge: .leading) {
                    Button { store.recover(note.id) } label: { Label("Recover", systemImage: "arrow.uturn.backward") }.tint(.blue)
                }
                .swipeActions(edge: .trailing) {
                    Button(role: .destructive) { ask(.deleteForever(note.id)) } label: { Label("Delete", systemImage: "trash") }
                }
                .contextMenu {
                    Button { store.recover(note.id) } label: { Label("Recover", systemImage: "arrow.uturn.backward") }
                    Button(role: .destructive) { ask(.deleteForever(note.id)) } label: { Label("Delete Now", systemImage: "trash") }
                }
        } else {
            content
                .swipeActions(edge: .leading) {
                    Button { store.togglePin(note.id) } label: {
                        Label(note.pinned ? "Unpin" : "Pin", systemImage: note.pinned ? "pin.slash.fill" : "pin.fill")
                    }.tint(.orange)
                }
                .swipeActions(edge: .trailing, allowsFullSwipe: true) {
                    Button(role: .destructive) { store.delete(note.id) } label: { Label("Delete", systemImage: "trash") }
                }
                .contextMenu { NoteMenu(note: note) }
        }
    }
}

/// Pin, Move and Delete: the note's ⋯ in its bar, and its row's long press.
struct NoteMenu: View {
    @Environment(Store.self) private var store
    let note: Note

    var body: some View {
        Button { store.togglePin(note.id) } label: {
            Label(note.pinned ? "Unpin Note" : "Pin Note", systemImage: note.pinned ? "pin.slash" : "pin")
        }
        // Every folder, the note's own ticked (story 006).
        Menu {
            ForEach(store.folders) { folder in
                Button { store.move(note.id, to: folder.id) } label: {
                    if folder.id == note.folder { Label(folder.name, systemImage: "checkmark") } else { Text(folder.name) }
                }
            }
        } label: { Label("Move to Folder", systemImage: "folder") }
        Divider()
        Button(role: .destructive) { store.delete(note.id) } label: { Label("Delete", systemImage: "trash") }
    }
}

/// A note as iOS 18 Notes lists it: its title in bold, then its time and the start of the rest on one grey line, and
/// its folder when notes from several folders are shown. Every line is one line, cut with an ellipsis.
struct NoteRow: View {
    @Environment(Store.self) private var store
    let note: Note
    let time: String
    var showFolder = false

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(Store.title(note.text)).font(.headline).lineLimit(1)
            HStack(spacing: 6) {
                Text(time).layoutPriority(1)
                Text(Store.preview(note.text))
            }
            .font(.subheadline)
            .foregroundStyle(.secondary)
            .lineLimit(1)
            if showFolder {
                Label { Text(store.folderName(note.folder)) } icon: { Image(systemName: "folder") }
                    .font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
                    .labelStyle(FolderLineStyle())
            }
        }
        .padding(.vertical, 2)
    }
}

/// The folder line's symbol, small, close to its name.
struct FolderLineStyle: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 4) { configuration.icon.imageScale(.small); configuration.title }
    }
}

/// The house search field: on the page's ground under the bar, 10 pt below the bar's edge (rule 3), not in the bar's
/// drawer. A UIKit search bar, so the spec extractor records a search field, as the web's is.
struct PageSearchBar: UIViewRepresentable {
    @Binding var text: String

    func makeCoordinator() -> Coordinator { Coordinator(text: $text) }

    func makeUIView(context: Context) -> UISearchBar {
        let bar = UISearchBar()
        bar.searchBarStyle = .minimal
        bar.placeholder = "Search"
        bar.delegate = context.coordinator
        bar.setImage(UIImage(systemName: "mic.fill")?.withTintColor(.systemGray, renderingMode: .alwaysOriginal), for: .bookmark, state: .normal)
        bar.showsBookmarkButton = true
        DispatchQueue.main.async { Self.nameDictation(in: bar) }
        return bar
    }

    func updateUIView(_ bar: UISearchBar, context: Context) {
        if bar.text != text { bar.text = text }
    }

    /// The mic button's name, for VoiceOver and the spec ("Dictate", as the web's).
    private static func nameDictation(in view: UIView) {
        for sub in view.subviews {
            if let button = sub as? UIButton, button.frame.width < 40 { button.accessibilityLabel = "Dictate" }
            nameDictation(in: sub)
        }
    }

    final class Coordinator: NSObject, UISearchBarDelegate {
        @Binding var text: String
        init(text: Binding<String>) { _text = text }
        func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) { text = searchText }
        func searchBarSearchButtonClicked(_ searchBar: UISearchBar) { searchBar.resignFirstResponder() }
    }
}
