// The first column: the projects, as Reminders' My Lists (a colour tile, the name, how much is open, a chevron), with
// the house search on the page under the bar finding issues and pages across every project (story 007). And New
// Project, as Reminders' New List sheet.
import SwiftUI

struct ProjectsView: View {
    @Environment(AppModel.self) private var model
    /// The window shows the columns side by side (an iPad): the open project stays highlighted, with no chevrons, as
    /// Chats' Filters. The column itself reports a compact width there, so RootView says.
    var wide = false
    /// Shows the chosen project (iPhone: pushes it).
    var openProject: () -> Void

    var body: some View {
        @Bindable var model = model
        let matches = model.store.search(model.query)
        List(selection: Binding(get: { wide ? model.project : nil },
                                set: { if let key = $0 { model.open(project: key); openProject() } })) {
            if !model.failed && !model.loading {
                if model.query.isEmpty {
                    // A list of places: white rows in a rounded group on the grey ground (STYLE-GUIDE rules 10, 11).
                    Section {
                        ForEach(model.store.projects) { project in
                            ProjectRow(project: project, open: model.store.open(project), chevron: !wide)
                                .tag(project.key)
                                .swipeActions(edge: .trailing) {
                                    Button(role: .destructive) { model.confirmDelete = project.key } label: { Label("Delete", systemImage: "trash") }
                                }
                        }
                    }
                } else {
                    MatchSection(title: "Issues", matches: matches.filter { if case .issue = $0.kind { true } else { false } }, openProject: openProject)
                    MatchSection(title: "Pages", matches: matches.filter { if case .page = $0.kind { true } else { false } }, openProject: openProject)
                }
            }
        }
        .listStyle(.insetGrouped)
        .overlay {
            if model.loading {
                LoadingView()
            } else if model.failed {
                ContentUnavailableView {
                    Label("Projects Didn’t Load", systemImage: "exclamationmark.triangle")
                } description: {
                    Text("The node didn’t answer. Check your connection, then try again.")
                } actions: {
                    Button("Try Again") { model.failed = false }.buttonStyle(.bordered)
                }
            } else if model.store.projects.isEmpty {
                ContentUnavailableView {
                    Label("No Projects", systemImage: "folder")
                } description: {
                    Text("Start a project to keep its issues and pages together.")
                } actions: {
                    Button("New Project") { model.newProject = true }.buttonStyle(.bordered)
                }
            } else if !model.query.isEmpty && matches.isEmpty {
                ContentUnavailableView.search(text: model.query)
            }
        }
        // The house search: on the page's ground under the bar (STYLE-GUIDE rule 3), not in the bar's drawer.
        .safeAreaInset(edge: .top, spacing: 0) {
            if !model.failed && !model.loading && !model.store.projects.isEmpty {
                PageSearchBar(text: $model.query).padding(.horizontal, 8).background(Color(.systemGroupedBackground))
            }
        }
        .navigationTitle("Projects")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Button { model.newProject = true } label: { Label("New Project", systemImage: "plus") }
                    .disabled(model.failed || model.loading)
            }
        }
    }
}

/// While the projects load: a spinner and what is coming, where the list will be, read as one status (story 022), as
/// UIKit's loading configuration and Chats' Loading Chats.
struct LoadingView: View {
    var body: some View {
        // The spinner is silent: the words are the one status read.
        VStack(spacing: 10) {
            ProgressView().accessibilityHidden(true)
            Text("Loading Projects").foregroundStyle(.secondary)
        }
    }
}

/// A project as Reminders lists one: its colour tile, its name on one line, how many issues aren't done, a chevron.
struct ProjectRow: View {
    let project: Project
    let open: Int
    var chevron = true
    var body: some View {
        HStack(spacing: 12) {
            Tile(symbol: "folder.fill", colour: project.tint)
            Text(project.name).lineLimit(1)
            Spacer(minLength: 8)
            Text("\(open)").foregroundStyle(.secondary).monospacedDigit()
            if chevron {
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityValue("\(open) open")
    }
}

/// Settings' icon: a symbol in white on a rounded square of the colour.
struct Tile: View {
    let symbol: String
    let colour: Color
    var size: CGFloat = 29
    var body: some View {
        Image(systemName: symbol)
            .font(.system(size: size * 0.52, weight: .medium))
            .foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(colour, in: RoundedRectangle(cornerRadius: size * 0.225, style: .continuous))
            .accessibilityHidden(true)
    }
}

/// Search results of one kind: each match's title over where it is (its key, its status, its project).
struct MatchSection: View {
    @Environment(AppModel.self) private var model
    let title: String
    let matches: [Store.Match]
    var openProject: () -> Void
    var body: some View {
        if !matches.isEmpty {
            Section(title) {
                ForEach(matches) { match in
                    Button { model.openMatch(match); openProject() } label: {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(match.title).foregroundStyle(Color(.label)).lineLimit(2)
                            Text(match.detail).font(.subheadline).foregroundStyle(Color(.secondaryLabel)).lineLimit(1)
                        }
                    }
                }
            }
        }
    }
}

extension View {
    /// Delete a project, as Reminders asks before deleting a list: an alert naming it and what goes with it.
    func deleteProjectAlert() -> some View { modifier(DeleteProjectAlert()) }
}

private struct DeleteProjectAlert: ViewModifier {
    @Environment(AppModel.self) private var model
    func body(content: Content) -> some View {
        let project = model.store.project(model.confirmDelete)
        content.alert(project.map { "Delete “\($0.name)”?" } ?? "", isPresented: Binding(get: { project != nil }, set: { if !$0 { model.confirmDelete = nil } })) {
            Button("Cancel", role: .cancel) { model.confirmDelete = nil }
            Button("Delete", role: .destructive) { if let key = model.confirmDelete { model.deleteProject(key) }; model.confirmDelete = nil }
        } message: {
            if let project {
                let issues = project.issues.count, pages = project.pages.count
                Text("Its \(issues) \(issues == 1 ? "issue" : "issues") and \(pages) \(pages == 1 ? "page" : "pages") are deleted with it. You can’t undo this.")
            }
        }
    }
}

/// New Project, as Reminders' New List: a name, a key, and the colour it will get; Cancel and Add in the bar.
struct NewProjectView: View {
    var openProject: () -> Void
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var key = ""
    @State private var keyTouched = false
    @State private var asking = false
    @FocusState private var nameFocused: Bool

    private var dirty: Bool { !name.isEmpty || !key.isEmpty }
    private var problem: String? { model.store.nameProblem(name) ?? model.store.keyProblem(key) }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Name", text: Binding(get: { name }, set: { new in
                        name = capped(new, Limits.name)
                        if !keyTouched { key = freeKey(suggestKey(name)) }
                    }))
                    .focused($nameFocused)
                    .submitLabel(.next)
                    TextField("Key", text: Binding(get: { key }, set: { new in
                        key = capped(new.uppercased().filter { !$0.isWhitespace }, Limits.key)
                        keyTouched = true
                    }))
                    .textInputAutocapitalization(.characters)
                    .autocorrectionDisabled()
                } footer: {
                    // The rule that is unmet, in one sentence (story 002); otherwise what the key is for.
                    if let problem { Text(problem).foregroundStyle(.red) }
                    else { Text("The key starts the name of each of its issues, like WEB-1.") }
                }
                Section {
                    LabeledContent("Colour") {
                        HStack(spacing: 6) {
                            Circle().fill(Project(key: "", name: "", colour: model.store.nextColour).tint).frame(width: 12, height: 12)
                            Text(Palette.names[model.store.nextColour])
                        }
                    }
                } footer: { Text("Each new project takes the next colour.") }
            }
            .navigationTitle("New Project")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { if dirty { asking = true } else { dismiss() } }
                        // As iOS 18 Contacts: leaving with changes asks, from the button that leaves.
                        .confirmationDialog("", isPresented: $asking) {
                            Button("Discard Changes", role: .destructive) { dismiss() }
                            Button("Keep Editing", role: .cancel) {}
                        }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Add") { if model.addProject(name: name, key: key) { openProject() } }
                        .fontWeight(.semibold)
                        .disabled(!model.store.canAddProject(name: name, key: key))
                }
            }
            .interactiveDismissDisabled(dirty)
            .onAppear {
                // The spec's -name and -key: fields as if typed, so the unmet rule shows (story 002).
                let args = ProcessInfo.processInfo.arguments
                func value(_ flag: String) -> String? { args.firstIndex(of: flag).flatMap { args.indices.contains($0 + 1) ? args[$0 + 1] : nil } }
                if let typed = value("-name") { name = capped(typed, Limits.name); key = freeKey(suggestKey(name)) }
                if let typed = value("-key") { key = capped(typed.uppercased(), Limits.key); keyTouched = true }
                nameFocused = true
            }
        }
    }

    /// The suggestion, or its first free variant (WEB, WEB2, WEB3) when the key is in use.
    private func freeKey(_ base: String) -> String {
        let taken = Set(model.store.projects.map(\.key))
        if base.isEmpty || !taken.contains(base) { return base }
        for n in 2...99 {
            let candidate = String(base.prefix(Limits.key - String(n).count)) + String(n)
            if !taken.contains(candidate) { return candidate }
        }
        return base
    }
}

/// The house search field (STYLE-GUIDE rule 3): on the page's ground under the bar, not in the bar's drawer. A UIKit
/// search bar, so the spec records a search field, as the web's is; its trailing button is dictation, as in Settings.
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
