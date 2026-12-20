// Notebooks prototype: Markdown notes with links, backlinks and tags, laid out as iOS 18 Notes in the house style
// (packages/shell/STYLE-GUIDE.md): the places (notebooks, the library, tags), a place's notes, and the note.
// System components only: NavigationSplitView, List, Form, sheets, alerts and menus, the system blue tint.
//
// Launch arguments set the starting state, as the web app's steps reach it:
//   -places            the places on top (iPhone), or beside the notes (iPad)
//   -notebook <id>     open a notebook          -place all|bookmarked|graph|tag:<tag>   open a place
//   -note <id>         open a note              -write      the open note being written
//   -new               New Note                 -today      Today's note
//   -search <text>     search the notebook      -goto [text] Go to Note
//   -title <text>      the open note's title being changed to <text> (while writing)
//   -rename <text>     the open note renamed to <text> (its links and its leading heading follow), then read
//   -newnotebook [name]  New Notebook           -delete     the open note's delete question
//   -conflict          an agent changed the open note while the person had unsaved text
//   -deleted           the open note was deleted elsewhere        -unsaved   its last save failed
//   -failed            the notes didn't load    -selftest   run the model's rules and exit
import SwiftUI

@main
struct NotebooksApp: App {
    @State private var store = Store()
    @State private var sheet: SheetRoute?

    // Every screen's bar is the house bar: one fixed colour, the same at the top of the content as when it scrolls
    // under, with the small title and the screen's actions in it. Its hairline shows only once content scrolls under
    // it. No large titles. Search sits on the page under the bar (PageSearchBar), not in the bar's drawer.
    init() {
        if ProcessInfo.processInfo.arguments.contains("-selftest") { exit(SelfTest.run() ? 0 : 1) }
        let bar = UINavigationBarAppearance()
        bar.configureWithOpaqueBackground()
        bar.backgroundColor = .solidBar
        let edge = UINavigationBarAppearance()
        edge.configureWithOpaqueBackground()
        edge.backgroundColor = .solidBar
        edge.shadowColor = .clear
        UINavigationBar.appearance().standardAppearance = bar
        UINavigationBar.appearance().scrollEdgeAppearance = edge
        UINavigationBar.appearance().compactAppearance = bar
        UINavigationBar.appearance().compactScrollEdgeAppearance = edge
    }

    var body: some Scene {
        WindowGroup {
            RootView(sheet: $sheet)
                .environment(store)
                .onAppear(perform: applyLaunchArguments)
        }
        .commands {
            // Go to Note from a hardware keyboard without leaving the keys (stories/008).
            CommandMenu("Go") {
                Button("Go to Note…") { sheet = .goto("") }.keyboardShortcut("o").disabled(store.locked)
            }
        }
    }

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? {
            args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) && !args[$0 + 1].hasPrefix("-") ? args[$0 + 1] : nil }
        }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if let id = value("-notebook").flatMap(Int.init) { store.chooseNotebook(id) }
            if let place = value("-place") {
                switch place {
                case "bookmarked": store.place = .bookmarked
                case "graph": store.place = .graph
                case let tag where tag.hasPrefix("tag:"): store.place = .tag(String(tag.dropFirst(4)))
                default: store.place = .all
                }
            }
            if let query = value("-search") { store.query = query }
            if let id = value("-note").flatMap(Int.init) { store.open(id) }
            if args.contains("-new") { store.newNote() }
            if args.contains("-today") { store.openToday() }
            if args.contains("-write") { store.writing = true }
            if let title = value("-title") { store.writing = true; store.draftTitle = title }
            if let title = value("-rename"), let id = store.selection { store.rename(id, to: title) }
            if args.contains("-unsaved") { store.writing = true; store.draft += "\nOne more line."; store.save = .failed }
            if args.contains("-conflict") { store.writing = true; store.draft += "\nMy unsaved line." }
            if args.contains("-delete"), let id = store.selection { store.asking = .deleteNote(id) }
            if args.contains("-failed") { store.failed = true }
            if args.contains("-goto") { sheet = .goto(value("-goto") ?? "") }
            if args.contains("-newnotebook") { sheet = .newNotebook(value("-newnotebook") ?? "") }
        }
        // The outside changes arrive once the note is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
            if args.contains("-conflict") { store.conflict = true }
            if args.contains("-deleted") { store.deletedElsewhere = store.openNote?.title }
        }
    }
}

enum SheetRoute: Identifiable, Hashable {
    /// Go to Note, with what is typed so far.
    case goto(String)
    /// New Notebook, with the name typed so far.
    case newNotebook(String)
    var id: String { "\(self)" }
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    @Binding var sheet: SheetRoute?
    // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): three columns, the places, a place's notes and the note. At rest the
    // places are hidden and the notes sit beside the note; the notes' sidebar button shows the places, and the note's
    // expand button hides the notes so the note fills the window.
    @State private var columns: NavigationSplitViewVisibility = Self.startWithPlaces ? .all : .doubleColumn
    // On iPhone the split view is one stack. It opens on the open notebook's notes, as Notes opens on the last folder.
    @State private var compactColumn: NavigationSplitViewColumn = Self.startWithPlaces ? .sidebar : .content
    private static let startWithPlaces = ProcessInfo.processInfo.arguments.contains("-places")

    var body: some View {
        @Bindable var store = store
        NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            PlacesView(sheet: $sheet, wide: windowSize == .regular)
                .disabled(store.locked)
                // The split view's sidebar button belongs to this column, wherever it shows.
                .toolbar(removing: store.locked && windowSize == .regular ? .sidebarToggle : nil)
        } content: {
            Group {
                if store.place == .graph { GraphView(wide: windowSize == .regular) } else { NoteListView(sheet: $sheet, wide: windowSize == .regular) }
            }
            // Held with the note (decisions/006): the notes, their search, ⋯ and the sidebar button are off and dimmed,
            // so nothing looks choosable that isn't.
            .disabled(store.locked)
            .modifier(HeldSidebarButton(held: store.locked && windowSize == .regular))
        } detail: {
            NavigationStack {
                NoteView(sheet: $sheet)
            }
            .environment(\.expansion, Expansion(expanded: columns == .detailOnly,
                toggle: { withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly } }))
        }
        .navigationSplitViewStyle(.balanced)
        // iPad: All Notes is the place at rest, highlighted when the places show. (iPhone: none, so the places can be on
        // top; the notes show All Notes.)
        .onAppear { if windowSize == .regular && store.place == nil { store.place = .all } }
        .onChange(of: store.selection) { _, selection in compactColumn = selection == nil ? .content : .detail }
        .onChange(of: store.place) { _, place in if place != nil && store.selection == nil { compactColumn = .content } }
        .onChange(of: store.reveal) { _, reveal in
            switch reveal {
            case .places: if windowSize == .regular { columns = .all } else { compactColumn = .sidebar }
            case .notes: if windowSize == .regular { if columns == .detailOnly { columns = .doubleColumn } } else { compactColumn = .content }
            case nil: break
            }
            store.reveal = nil
        }
        .sheet(item: $sheet) { route in
            switch route {
            case .goto(let text): GotoNoteView(query: text, sheet: $sheet)
            case .newNotebook(let name): NewNotebookView(name: name)
            }
        }
        .alert(deleteNoteTitle, isPresented: Binding(get: { if case .deleteNote = store.asking { true } else { false } },
                                                     set: { if !$0 { store.asking = nil } })) {
            Button("Cancel", role: .cancel) { store.asking = nil }
            Button("Delete", role: .destructive) {
                if case .deleteNote(let id) = store.asking { store.delete(id) }
                store.asking = nil
            }
        } message: {
            Text("Links to it in other notes stay, and lead to a new, empty note. You can’t undo this.")
        }
        .alert("“\(store.deletedElsewhere ?? "")” Was Deleted", isPresented: Binding(get: { store.deletedElsewhere != nil },
                                                                              set: { if !$0 { store.deletedElsewhere = nil } })) {
            // Both answers keep the person in charge of their text; neither is a plain Cancel.
            Button("Save as New Note", role: .cancel) {
                let title = store.freeTitle(store.deletedElsewhere ?? "Untitled")
                let body = store.draftBody(titled: title)
                if let id = store.selection { store.delete(id) }
                store.deletedElsewhere = nil
                store.newNote(titled: title, body: body)
            }
            Button("Discard", role: .destructive) {
                if let id = store.selection { store.delete(id) }
                store.deletedElsewhere = nil
            }
        } message: {
            Text("It was deleted somewhere else. Save what you wrote as a new note, or discard it.")
        }
    }
}

extension RootView {
    var deleteNoteTitle: String {
        guard case .deleteNote(let id) = store.asking, let note = store.note(id) else { return "" }
        return "Delete “\(note.title)”?"
    }
}

/// iPad, held with the note (decisions/006): the split view's own sidebar button can't be turned off, only removed (from
/// the places column), so while the person is held it gives way to the same button, off, in the same place.
struct HeldSidebarButton: ViewModifier {
    let held: Bool

    func body(content: Content) -> some View {
        content
            .toolbar {
                if held {
                    ToolbarItem(placement: .topBarLeading) {
                        Button {} label: { Label("Show Sidebar", systemImage: "sidebar.left") }
                            .disabled(true)
                    }
                }
            }
    }
}

/// The note's expand button (iPad): whether the note fills the window, and how to toggle it.
struct Expansion {
    var expanded = false
    var toggle: (() -> Void)? = nil
}
private struct ExpansionKey: EnvironmentKey { static let defaultValue = Expansion() }
extension EnvironmentValues {
    var expansion: Expansion {
        get { self[ExpansionKey.self] }
        set { self[ExpansionKey.self] = newValue }
    }
}

extension UIColor {
    /// The house bar's one fixed colour, no material: #F9F9F9 in light, #1C1C1E in dark (STYLE-GUIDE rule 1).
    static let solidBar = UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x1C / 255, green: 0x1C / 255, blue: 0x1E / 255, alpha: 1)
        : UIColor(red: 0xF9 / 255, green: 0xF9 / 255, blue: 0xF9 / 255, alpha: 1) }
}
