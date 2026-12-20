// Skills prototype: the skills agents can be given, in plain iOS 18 SwiftUI, as iOS 18 Files keeps folders of documents
// (a skill is a folder: its SKILL.md and the files it refers to) in the house's three columns (iPadOS Notes).
// System components and styles only: NavigationSplitView, List, Form, sheets, confirmation dialogs, alerts and menus.
//
// Launch arguments set the starting state, as the web app's fixtures do:
//   -skill <id>    open a skill            -file <path>   open one of its files     -source   the file as source
//   -tag <name>    list one tag's skills   -query <text>  search the list           -library  show the Library
//   -edit <path>   edit a file             -preview       the editor's Preview      -dirty    the editor has a change
//   -save-error    saving is refused       -new           New Skill (-name <text> typed into it)
//   -new-file      New File                -rename        Rename Skill              -delete   asks to delete the skill
//   -full-screen   iPad: the skill or file has the whole window
//   -empty         no skills               -failed        the skills didn't load    -selftest the model's rules
import SwiftUI

@main
struct SkillsApp: App {
    @State private var store: Store
    @State private var sheet: SheetRoute?

    init() {
        let args = ProcessInfo.processInfo.arguments
        if args.contains("-selftest") { exit(SelfTest.run() ? 0 : 1) }
        _store = State(initialValue: Store(skills: args.contains("-empty") ? [] : Fixtures.skills))
        // The house bar (packages/shell/STYLE-GUIDE.md rules 1 and 2): one fixed colour, no material, the same at the top
        // of the content as when it scrolls under; its hairline shows only once content scrolls under it.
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
    }

    private func applyLaunchArguments() {
        let args = ProcessInfo.processInfo.arguments
        func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
        if args.contains("-failed") { store.failed = true }
        if let tag = value("-tag") { store.choose(.tag(tag)) }
        if let query = value("-query") { store.query = query }
        // After the window is up: a collapsed split view (iPhone) pushes a selection only once it is on screen.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            if args.contains("-library") { store.showLibrary = true }
            if let id = value("-skill").flatMap(Int.init) { store.selection = id }
            let skill = store.skill(store.selection)
            if let path = value("-file"), let file = skill?.files.first(where: { $0.path == path }) {
                if args.contains("-source") { store.modes[file.id] = .source }
                // Once the skill is on screen (iPhone: once it has slid in), the file opens from it.
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { store.files = [file.id] }
            }
            if let path = value("-edit"), let skill, let file = skill.files.first(where: { $0.path == path }) {
                sheet = .editor(skill.id, file.id, EditorLaunch(preview: args.contains("-preview"), dirty: args.contains("-dirty"),
                                                                  refuse: args.contains("-save-error")))
            }
            if args.contains("-new") { sheet = .newSkill(value("-name") ?? "") }
            if args.contains("-new-file"), let skill { sheet = .newFile(skill.id) }
            if args.contains("-rename"), let skill { sheet = .renameSkill(skill.id) }
            // Once the skill has slid in (iPhone), its question.
            if args.contains("-delete"), skill != nil { DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { store.confirmingDelete = true } }
        }
    }
}

/// How a launch argument opens the editor (the prototype's states; a person reaches them by typing).
struct EditorLaunch: Hashable {
    var preview = false
    var dirty = false
    var refuse = false
}

enum SheetRoute: Identifiable, Hashable {
    case newSkill(String)
    case renameSkill(Int)
    case newFile(Int)
    case renameFile(Int, Int)
    case editor(Int, Int, EditorLaunch)
    var id: String { "\(self)" }
}

struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var windowSize
    @Binding var sheet: SheetRoute?
    // iPad, as iPadOS Notes (STYLE-GUIDE rule 19): the Library, the list of skills, and the open skill. At rest the
    // Library is hidden and the list sits beside the skill; the list's sidebar button shows the Library, and the skill's
    // expand button hides the list so the skill fills the window.
    @State private var columns = NavigationSplitViewVisibility.doubleColumn
    // On iPhone the split view is one stack that starts on the list, with the Library behind its back button.
    @State private var compactColumn = NavigationSplitViewColumn.content

    var body: some View {
        @Bindable var store = store
        NavigationSplitView(columnVisibility: $columns, preferredCompactColumn: $compactColumn) {
            LibraryView(compact: windowSize != .regular, open: { compactColumn = .content })
                // Expanded, the skill's collapse arrows are the way back: the system's sidebar button doesn't join them.
                .toolbar(removing: columns == .detailOnly ? .sidebarToggle : nil)
        } content: {
            SkillListView(sheet: $sheet, wide: windowSize == .regular)
        } detail: {
            // A pushed file doesn't inherit the stack's environment, so it is handed the expansion too.
            let expansion = Expansion(expanded: columns == .detailOnly,
                toggle: { withAnimation { columns = columns == .detailOnly ? .doubleColumn : .detailOnly } })
            NavigationStack(path: $store.files) {
                SkillView(sheet: $sheet)
                    .navigationDestination(for: Int.self) { id in
                        FileView(fileID: id, sheet: $sheet).environment(\.expansion, expansion)
                    }
            }
            .environment(\.expansion, expansion)
        }
        .navigationSplitViewStyle(.balanced)
        .onAppear {
            // -full-screen (iPad): the open skill or file has the whole window (story 014).
            if ProcessInfo.processInfo.arguments.contains("-full-screen"), windowSize == .regular { columns = .detailOnly }
        }
        .onChange(of: store.showLibrary) { _, show in
            if show { if windowSize == .regular { columns = .all } else { compactColumn = .sidebar } }
        }
        .onChange(of: store.selection) { _, selection in
            compactColumn = selection == nil ? .content : .detail
        }
        .onChange(of: store.place) { _, place in if place != nil { compactColumn = .content } }
        .sheet(item: Binding(get: { sheet.flatMap { if case .editor = $0 { nil } else { $0 } } }, set: { sheet = $0 })) { route in
            switch route {
            case .newSkill(let name): SkillNameSheet(skillID: nil, typed: name)
            case .renameSkill(let id): SkillNameSheet(skillID: id)
            case .newFile(let id): FilePathSheet(skillID: id, fileID: nil, sheet: $sheet)
            case .renameFile(let skill, let file): FilePathSheet(skillID: skill, fileID: file, sheet: $sheet)
            case .editor: EmptyView()
            }
        }
        // The editor takes the whole window, as Contacts' edit form does on iPhone: room to write, and nothing behind it
        // to tap by mistake while there are unsaved changes.
        .fullScreenCover(item: Binding(get: { sheet.flatMap { if case .editor = $0 { $0 } else { nil } } }, set: { sheet = $0 })) { route in
            if case .editor(let skill, let file, let launch) = route { EditorView(skillID: skill, fileID: file, launch: launch) }
        }
    }
}

/// The skill's expand button (iPad): whether the skill fills the window, and how to toggle it.
struct Expansion {
    var expanded = false
    var toggle: (() -> Void)? = nil
}
/// The expand / collapse arrows at the leading edge of the item's bar (iPad, STYLE-GUIDE rule 19).
struct ExpandButton: View {
    @Environment(\.expansion) private var expansion
    var body: some View {
        if let toggle = expansion.toggle {
            Button(action: toggle) {
                Label(expansion.expanded ? "Exit Full Screen" : "Full Screen",
                      systemImage: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
            }
        }
    }
}
private struct ExpansionKey: EnvironmentKey { static let defaultValue = Expansion() }
extension EnvironmentValues {
    var expansion: Expansion {
        get { self[ExpansionKey.self] }
        set { self[ExpansionKey.self] = newValue }
    }
}

extension UIColor {
    /// The house bar's one fixed colour: #F9F9F9 in light, #1C1C1E in dark (STYLE-GUIDE rule 1).
    static let solidBar = UIColor { $0.userInterfaceStyle == .dark
        ? UIColor(red: 0x1C / 255, green: 0x1C / 255, blue: 0x1E / 255, alpha: 1)
        : UIColor(red: 0xF9 / 255, green: 0xF9 / 255, blue: 0xF9 / 255, alpha: 1) }
}
