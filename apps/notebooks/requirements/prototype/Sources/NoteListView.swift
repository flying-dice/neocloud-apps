// A place's notes, as iOS 18 Notes lists a folder's: search on the page under the bar, Bookmarked first (as Notes'
// Pinned, STYLE-GUIDE rule 12), then the notes grouped by when they changed. Each row is the title over a grey line with
// the time, then the start of the text (rule 11). White rows in rounded groups on the grey ground, as Notes.
import SwiftUI

struct NoteListView: View {
    @Environment(Store.self) private var store
    @Binding var sheet: SheetRoute?
    /// The window shows the note beside the notes (an iPad): New Note sits top right of the note's panel (rule 20).
    var wide = false

    var body: some View {
        @Bindable var store = store
        let place = store.place ?? .all
        let searching = !store.query.trimmingCharacters(in: .whitespaces).isEmpty
        let hits = store.search(store.query)
        let sections = store.sections(in: place)
        List(selection: Binding(get: { store.selection }, set: { if let id = $0, !store.locked { store.open(id) } })) {
            if !store.failed {
                if searching {
                    // As iOS 18 Notes' search: the titles that match, then the notes whose text does.
                    let top = hits.filter(\.titleMatch), rest = hits.filter { !$0.titleMatch }
                    if !top.isEmpty { Section("Top Hits") { ForEach(top) { row($0.note, line: $0.line) } } }
                    if !rest.isEmpty { Section("Notes") { ForEach(rest) { row($0.note, line: $0.line) } } }
                } else {
                    ForEach(sections) { section in
                        Section(section.title) { ForEach(section.notes) { row($0, line: Rules.excerpt($0.body)) } }
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .overlay {
            if store.failed {
                ContentUnavailableView {
                    Label("Notes Didn’t Load", systemImage: "exclamationmark.triangle")
                } description: {
                    Text("VOS didn’t answer. Check your connection, then try again.")
                } actions: {
                    Button("Try Again") { store.failed = false }.buttonStyle(.bordered)
                }
            } else if searching && hits.isEmpty {
                ContentUnavailableView.search(text: store.query)
            } else if !searching && sections.isEmpty {
                if place == .all {
                    ContentUnavailableView {
                        Label("No Notes", systemImage: "note.text")
                    } description: {
                        Text("A note is a page of Markdown you can link to others with [[Title]] and gather with #tags. Tap the compose button to write one.")
                    }
                } else {
                    ContentUnavailableView("No Bookmarks", systemImage: "bookmark.fill",
                                           description: Text("Bookmark a note to keep it at the top."))
                }
            }
        }
        // The house search: on the page under the bar, not in the bar's drawer. It searches the whole notebook.
        .safeAreaInset(edge: .top, spacing: 0) {
            if !store.failed {
                PageSearchBar(text: $store.query).padding(.horizontal, 8).background(Color(.systemGroupedBackground))
            }
        }
        .navigationTitle(place.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                Menu {
                    Button { sheet = .goto("") } label: { Label("Go to Note…", systemImage: "arrow.right.circle") }
                    Button { store.openToday() } label: { Label("Today’s Note", systemImage: "calendar") }
                } label: { Label("More", systemImage: "ellipsis.circle") }
                .accessibilityIdentifier("list-more")
                if !wide {
                    Button { store.newNote() } label: { Label("New Note", systemImage: "square.and.pencil") }
                }
            }
        }
    }

    private func row(_ note: Note, line: String) -> some View {
        NoteRow(note: note, line: line, now: store.now)
            .tag(note.id)
            .swipeActions(edge: .leading) {
                Button { store.toggleBookmark(note.id) } label: {
                    Label(note.bookmarked ? "Remove Bookmark" : "Bookmark", systemImage: "bookmark.fill")
                }.tint(.orange)
            }
            .swipeActions(edge: .trailing) {
                Button(role: .destructive) { store.asking = .deleteNote(note.id) } label: { Label("Delete", systemImage: "trash") }
            }
            .contextMenu {
                Button { store.toggleBookmark(note.id) } label: {
                    Label(note.bookmarked ? "Remove Bookmark" : "Bookmark", systemImage: "bookmark.fill")
                }
                Button(role: .destructive) { store.asking = .deleteNote(note.id) } label: { Label("Delete", systemImage: "trash") }
            }
    }
}

/// A note as iOS 18 Notes lists one: the title in bold, and beneath it in grey the time it changed and the start of
/// its text, each one line.
/// Off (while the person is held with a note, decisions/006), it greys as a disabled row does in Settings.
struct NoteRow: View {
    @Environment(\.isEnabled) private var enabled
    let note: Note
    let line: String
    let now: Date

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(note.title).font(.headline).lineLimit(1).foregroundStyle(enabled ? .primary : .tertiary)
            HStack(spacing: 6) {
                Text(Rules.time(note.updated, now: now)).foregroundStyle(enabled ? AnyShapeStyle(.primary.opacity(0.8)) : AnyShapeStyle(.tertiary))
                Text(line.isEmpty ? "No additional text" : line).foregroundStyle(enabled ? .secondary : .tertiary).lineLimit(1)
            }
            .font(.subheadline)
        }
        .padding(.vertical, 2)
    }
}

/// The house search field: on the page's ground under the bar, its field 10 pt below the bar's edge, not in the bar's
/// drawer where `.searchable` puts it. A UIKit search bar, so the spec extractor records a search field, as the web's
/// is; its trailing button is the dictation mic, as Settings' and Contacts' search shows it.
struct PageSearchBar: UIViewRepresentable {
    @Binding var text: String
    var placeholder = "Search"
    var focused = false
    var onSubmit: (() -> Void)? = nil

    func makeCoordinator() -> Coordinator { Coordinator(text: $text, onSubmit: onSubmit) }

    func makeUIView(context: Context) -> UISearchBar {
        let bar = UISearchBar()
        bar.searchBarStyle = .minimal
        bar.placeholder = placeholder
        bar.delegate = context.coordinator
        bar.text = text
        bar.autocapitalizationType = .none
        bar.setImage(UIImage(systemName: "mic.fill")?.withTintColor(.systemGray, renderingMode: .alwaysOriginal), for: .bookmark, state: .normal)
        bar.showsBookmarkButton = true
        DispatchQueue.main.async {
            Self.nameDictation(in: bar)
            if focused { bar.becomeFirstResponder() }
        }
        return bar
    }

    func updateUIView(_ bar: UISearchBar, context: Context) {
        if bar.text != text { bar.text = text }
        // Off while the person is held with a note (decisions/006), dimmed as UIKit dims a disabled control.
        let enabled = context.environment.isEnabled
        bar.isUserInteractionEnabled = enabled
        bar.alpha = enabled ? 1 : 0.4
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
        let onSubmit: (() -> Void)?
        init(text: Binding<String>, onSubmit: (() -> Void)?) { _text = text; self.onSubmit = onSubmit }
        func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) { text = searchText }
        func searchBarSearchButtonClicked(_ searchBar: UISearchBar) {
            if let onSubmit { onSubmit() } else { searchBar.resignFirstResponder() }
        }
    }
}
