// Notes prototype: iOS 18 Notes in the house look (packages/shell/STYLE-GUIDE.md), in plain SwiftUI: Folders › a
// place's notes › a note, and on iPad the three columns of iPadOS Notes (rules 19 and 20).
// System components only: NavigationSplitView, List, TextEditor, alerts and menus, the system blue tint.
//
// Launch arguments set the starting state, so the baselines and the spec reach each one without taps:
//   -folders          Folders shown (iPhone: the first column; iPad: three columns)
//   -place <id>       a folder's notes, or `deleted` for Recently Deleted
//   -note <id>        a note open                -compose        a new note, ready to type
//   -search <text>    the list searched          -new-folder <name>  New Folder, with a name typed
//   -delete-folder <id>  Delete Folder's question    -expanded   iPad: the note fills the window
//   -failed           the notes didn't load      -save-failed    the open note's save failed
//   -empty            no notes at all            -selftest       run the stories' rules, print PASS/FAIL, quit
import SwiftUI

@main
struct NotesApp: App {
    @State private var store = Store()

    // Every bar is the house bar: one fixed colour, the same at the top of the content as when it scrolls under, small
    // titles (the views set .inline). Its hairline shows only once content scrolls under it.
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
            RootView().environment(store)
        }
    }
}

/// The questions the app asks, one at a time.
enum Question: Identifiable, Hashable {
    case newFolder(String)
    case nameTaken(name: String, problem: String)
    case deleteFolder(Int)
    case deleteForever(Int)
    case leaveUnsaved(then: Leave)
    var id: String { "\(self)" }
}

/// Where the person was going when a failed save stopped them.
enum Leave: Hashable {
    case note(Int?), place(Place?), compose, delete
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    // iPad, as iPadOS Notes: at rest Folders is hidden and the notes sit beside the note; the list's sidebar button
    // shows Folders, and the note's expand button gives the note the whole window (story 015, rules 19 and 20).
    @State private var columns = NavigationSplitViewVisibility.doubleColumn
    // iPhone: one stack, opening on All Notes with Folders behind its back button.
    @State private var compactColumn: NavigationSplitViewColumn =
        ["-folders", "-new-folder", "-delete-folder"].contains(where: ProcessInfo.processInfo.arguments.contains) ? .sidebar : .content
    @State private var question: Question?
    @State private var folderName = ""

    var body: some View {
        @Bindable var store = store
        NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            FoldersView(ask: ask, wide: windowSize == .regular)
                // While the note fills the window, its collapse arrows are the only way back: the split view's own
                // sidebar button would sit beside them (rule 19). Set on the first column, where SwiftUI reads it.
                .toolbar(removing: columns == .detailOnly ? .sidebarToggle : nil)
        } content: {
            NoteListView(ask: ask, compose: compose, wide: windowSize == .regular)
        } detail: {
            NavigationStack {
                NoteView(ask: ask, compose: compose)
            }
            .environment(\.expansion, Expansion(expanded: columns == .detailOnly, toggle: {
                withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly }
            }))
        }
        .navigationSplitViewStyle(.balanced)
        .onChange(of: store.selection) { old, new in
            // A failed save holds the note: leaving it asks first, and the note stays open (story 009).
            if store.saveFailed, let old, old != new {
                store.selection = old
                ask(.leaveUnsaved(then: .note(new)))
                return
            }
            if let old, old != new { store.leave(old) }
            compactColumn = new == nil ? .content : .detail
        }
        .onChange(of: store.place) { _, place in
            store.query = ""
            if place != nil { compactColumn = store.selection == nil ? .content : compactColumn }
        }
        // The question is read from state, not handed in with `presenting:`, whose actions are made once per question:
        // New Folder's Save then follows the name as it is typed (#26).
        .alert(alertTitle, isPresented: Binding(get: { question != nil }, set: { if !$0 { question = nil } })) {
            if let q = question { alertActions(q) }
        } message: {
            if let q = question { alertMessage(q) }
        }
        .onAppear(perform: applyLaunchArguments)
    }

    // MARK: Questions

    private func ask(_ q: Question) {
        if case .newFolder(let name) = q { folderName = name }
        question = q
    }

    /// Compose, top right on every list and note (Command-N): refused while a failed save holds the note.
    private func compose() {
        if store.saveFailed { ask(.leaveUnsaved(then: .compose)); return }
        store.compose()
    }

    private var alertTitle: String {
        switch question {
        case .newFolder: "New Folder"
        // Files' words on iOS 18.6: the sentence alone, with OK (decision 004).
        case .nameTaken(_, let problem): problem
        case .deleteFolder(let id): "Delete “\(store.folderName(id))”?"
        // Files' Delete Now on iOS 18.6 asks this way (decision 003).
        case .deleteForever(let id): "Are you sure you want to delete “\(Store.title(store.note(id)?.text ?? ""))”?"
        case .leaveUnsaved: "This Note Isn’t Saved"
        case nil: ""
        }
    }

    @ViewBuilder private func alertActions(_ q: Question) -> some View {
        switch q {
        case .newFolder:
            // At most 60 characters can be typed: a longer name is prevented, not refused (story 005).
            TextField("Name", text: Binding(get: { folderName }, set: { folderName = String($0.prefix(Store.folderNameLimit)) }))
            Button("Cancel", role: .cancel) {}
            Button("Save") {
                if let problem = store.nameProblem(folderName) {
                    DispatchQueue.main.async { question = .nameTaken(name: folderName, problem: problem) }
                } else {
                    store.addFolder(folderName)
                    compactColumn = .content
                }
            }
            .keyboardShortcut(.defaultAction)   // Save is the preferred action, chosen by Return
            .disabled(folderName.trimmingCharacters(in: .whitespaces).isEmpty)
        case .nameTaken(let name, _):
            // OK goes back to New Folder with the name kept, to change it.
            Button("OK") { DispatchQueue.main.async { ask(.newFolder(name)) } }
        case .deleteFolder(let id):
            Button("Cancel", role: .cancel) {}
            Button("Delete", role: .destructive) { store.deleteFolder(id) }
        case .deleteForever(let id):
            Button("Cancel", role: .cancel) {}
            Button("Delete", role: .destructive) { store.deleteForever(id) }
        case .leaveUnsaved:
            Button("Stay", role: .cancel) {}
            Button("Try Again") { store.saveFailed = false }
        }
    }

    @ViewBuilder private func alertMessage(_ q: Question) -> some View {
        switch q {
        case .newFolder: Text("Enter a name for this folder.")
        case .nameTaken: EmptyView()
        case .deleteFolder(let id):
            let n = store.notesWithText(in: id)
            Text(n == 0 ? "The folder is empty." : n == 1 ? "Its note will move to Recently Deleted." : "Its \(n) notes will move to Recently Deleted.")
        case .deleteForever: Text("This note will be deleted immediately. You can’t undo this action.")
        case .leaveUnsaved: Text("Your text is still in the note. Try saving it again before you leave it.")
        }
    }

    // MARK: Launch arguments

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
        if args.contains("-empty") { store.notes = [] }
        if args.contains("-failed") { store.failed = true }
        if let place = value("-place") { store.place = place == "deleted" ? .deleted : Int(place).map(Place.folder) ?? .all }
        // iPhone, at Folders: no place chosen (a chosen place shows its notes in a collapsed split view).
        if windowSize != .regular, ["-folders", "-new-folder", "-delete-folder"].contains(where: args.contains) { store.place = nil }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if args.contains("-folders") {
                if windowSize == .regular { columns = .all } else { compactColumn = .sidebar }
            }
            if let id = value("-note").flatMap(Int.init) { store.selection = id }
            if args.contains("-compose") { store.compose() }
            if let text = value("-search") { store.query = text }
            if args.contains("-save-failed") { store.saveFailed = true }
            if args.contains("-expanded") { columns = .detailOnly }
            if let name = value("-new-folder") {
                if windowSize == .regular { columns = .all } else { compactColumn = .sidebar }
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { ask(.newFolder(name)) }
            }
            if let id = value("-delete-folder").flatMap(Int.init) {
                if windowSize == .regular { columns = .all } else { compactColumn = .sidebar }
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { ask(.deleteFolder(id)) }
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
