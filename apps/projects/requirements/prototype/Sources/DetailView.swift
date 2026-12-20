// The third column (iPad) or the pushed screen (iPhone): an issue, as a reminder's details are a form of its fields; a
// page, read as Notes shows a note and edited as Contacts edits a card (Edit, then Cancel or Done).
import SwiftUI

struct DetailView: View {
    @Environment(AppModel.self) private var model
    var wide = false
    var body: some View {
        if let item = model.item, model.showsProject {
            ItemView(item: item, wide: wide)
        } else if !model.showsProject {
            // No project to open (none yet, still loading, or they didn't load): the list column says why; this panel
            // stays blank, with New Project top right (STYLE-GUIDE rule 20).
            Color(.systemBackground).ignoresSafeArea()
                .toolbar { ItemBar(wide: wide) }
        } else {
            let pages = model.segment == .pages
            ContentUnavailableView(pages ? "No Page Open" : "No Issue Open", systemImage: pages ? "doc.text" : "checkmark.square",
                                   description: Text(pages ? "Choose a page from the list." : "Choose an issue from the list."))
                .toolbar { ItemBar(wide: wide) }
        }
    }
}

struct ItemView: View {
    let item: Item
    var wide = false
    var body: some View {
        switch item {
        case .issue(let key): IssueView(key: key, wide: wide)
        case .page(let project, let id): PageView(project: project, id: id, wide: wide)
        case .newPage(let project, let parent): PageView(project: project, id: nil, parent: parent, wide: wide)
        }
    }
}

/// The item panel's bar on iPad: the expand button leading (it hides the list), and the project's add button top right
/// (STYLE-GUIDE rules 19 and 20). On iPhone neither shows.
struct ItemBar: ToolbarContent {
    @Environment(AppModel.self) private var model
    @Environment(\.expansion) private var expansion
    var wide: Bool
    var body: some ToolbarContent {
        if wide, model.showsProject, let toggle = expansion.toggle {
            ToolbarItem(placement: .topBarLeading) {
                Button(action: toggle) {
                    Image(systemName: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                }
                .accessibilityLabel(expansion.expanded ? "Exit Full Screen" : "Full Screen")
            }
        }
        if wide && model.showsProject {
            ToolbarItem(placement: .primaryAction) { AddButton() }
        } else if wide {
            ToolbarItem(placement: .primaryAction) {
                Button { model.newProject = true } label: { Label("New Project", systemImage: "plus") }
                    .disabled(model.failed || model.loading)
            }
        }
    }
}

// MARK: - An issue

/// An issue's details as a form: its title, then its status, type and priority (each a pop-up menu, kept as soon as it
/// is chosen), its description, when it last changed, and Delete Issue last, as Contacts ends a card with Delete
/// Contact. The key is the bar's title.
struct IssueView: View {
    @Environment(AppModel.self) private var model
    let key: String
    var wide = false
    @State private var title = ""
    @State private var desc = ""
    @State private var deleting: String?
    @FocusState private var focus: Field?
    private enum Field { case title, desc }

    var body: some View {
        if let (p, i) = model.store.find(issue: key) {
            let issue = model.store.projects[p].issues[i]
            Form {
                Section {
                    TextField("Title", text: Binding(get: { title }, set: { title = capped($0.replacingOccurrences(of: "\n", with: ""), Limits.issueTitle) }), axis: .vertical)
                        .font(.body.weight(.semibold))
                        .focused($focus, equals: .title)
                        .submitLabel(.done)
                        .onSubmit { focus = nil }
                }
                Section {
                    Picker("Status", selection: field(\.status, issue.status)) {
                        ForEach(Status.allCases) { Text($0.title).tag($0) }
                    }
                    Picker("Type", selection: field(\.type, issue.type)) {
                        ForEach(IssueType.allCases) { Text($0.title).tag($0) }
                    }
                    Picker("Priority", selection: field(\.priority, issue.priority)) {
                        ForEach(Priority.allCases) { Text($0.title).tag($0) }
                    }
                }
                Section {
                    TextField("Add a description", text: Binding(get: { desc }, set: { desc = capped($0, Limits.issueDesc) }), axis: .vertical)
                        .lineLimit(4...)
                        .focused($focus, equals: .desc)
                } header: { Text("Description") } footer: { Text("Updated \(ago(issue.updated).lowercasedFirst)") }
                Section {
                    // The question points at the button that asked it (a popover on iPad), as Contacts' Delete Contact.
                    Button("Delete Issue", role: .destructive) { deleting = key }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .deleteIssueDialog(key: $deleting)
                }
            }
            .navigationTitle(key)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ItemBar(wide: wide) }
            .onAppear { title = issue.title; desc = issue.desc }
            .onChange(of: key) { title = issue.title; desc = issue.desc }
            // The title and description are kept when the person leaves the field (a blank title goes back).
            .onChange(of: focus) { old, _ in
                if old == .title { model.store.update(key, title: title); title = model.store.projects[p].issues[i].title }
                if old == .desc { model.store.update(key, desc: desc) }
            }
            .onDisappear { model.store.update(key, title: title, desc: desc) }
        }
    }

    /// A field of the issue, kept as soon as it is chosen.
    private func field<T>(_ path: WritableKeyPath<Issue, T>, _ value: T) -> Binding<T> where T: Equatable {
        Binding(get: { value }, set: { new in
            switch new {
            case let status as Status: model.move(key, to: status)
            case let type as IssueType: model.store.update(key, type: type)
            case let priority as Priority: model.store.update(key, priority: priority)
            default: break
            }
        })
    }
}

// MARK: - A page

/// A page: read on the white ground (STYLE-GUIDE rule 10) with its whole title above its text, the pages under it at its
/// end; or, after Edit, its title and text in fields, with Cancel and Done in the bar.
struct PageView: View {
    @Environment(AppModel.self) private var model
    let project: String
    let id: Int?
    var parent: Int? = nil
    var wide = false
    @State private var asking = false
    @State private var deleting = false
    @FocusState private var titleFocused: Bool

    private var page: Page? { id.flatMap { id in model.store.project(project)?.pages.first { $0.id == id } } }
    private var editing: Bool { model.draft != nil && model.draft?.project == project && model.draft?.id == id }

    var body: some View {
        Group {
            if editing { editor } else if let page { reader(page) }
        }
        .background(Color(.systemBackground))
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .navigationBarBackButtonHidden(editing)
        .toolbar {
            if editing {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { if model.draft?.dirty == true { asking = true } else { model.discardDraft() } }
                        .confirmationDialog("", isPresented: $asking) {
                            Button("Discard Changes", role: .destructive) { model.discardDraft() }
                            Button("Keep Editing", role: .cancel) {}
                        }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { model.keepDraft() }.fontWeight(.semibold).disabled(!model.canKeepDraft)
                }
            } else {
                // Edit, then add outermost (STYLE-GUIDE rule 20): the page's own action sits inside the project's add.
                ToolbarItem(placement: .primaryAction) {
                    Button("Edit") { if let id { model.edit(page: id) } }
                }
                ItemBar(wide: wide)
            }
        }
    }

    private func reader(_ page: Page) -> some View {
        let children = model.store.project(project).map { model.store.children($0, of: page.id) } ?? []
        return ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                Text(page.title).font(.title2.bold()).fixedSize(horizontal: false, vertical: true)
                Text("Updated \(ago(page.updated).lowercasedFirst)").font(.footnote).foregroundStyle(.secondary).padding(.top, 4)
                MarkdownView(text: page.body).padding(.top, 16)
                // The pages under this one, and adding one (story 012), as a plain list's section at the page's end;
                // Add Page Under It is a tinted row, as Settings' Add Language.
                Text("Pages Under It").font(.headline).padding(.top, 32).padding(.bottom, 6)
                Divider()
                ForEach(children) { child in
                    NavigationLink(value: Item.page(project, child.id)) {
                        HStack {
                            Text(child.title).foregroundStyle(.primary).lineLimit(1).truncationMode(.middle)
                            Spacer(minLength: 8)
                            Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                        }
                        .frame(minHeight: 44)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    Divider()
                }
                Button { model.newPage(under: page.id) } label: {
                    Text("Add Page Under It").frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).contentShape(Rectangle())
                }
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 16)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    @ViewBuilder private var editor: some View {
        @Bindable var model = model
        if let draft = model.draft {
            let pages = model.store.project(project).map { p in id.map { model.store.descendants(p, of: $0).count } ?? 0 } ?? 0
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    // What the person must know while editing, where they edit (no banners, STYLE-GUIDE rule 18).
                    if draft.deletedElsewhere || draft.changedElsewhere {
                        Label(draft.deletedElsewhere ? "This page was deleted elsewhere, so it can’t be saved. Copy your text before you leave."
                                                     : "An agent changed this page since you began. Done replaces its version with yours.",
                              systemImage: "exclamationmark.triangle")
                            .font(.subheadline).foregroundStyle(.secondary).padding(.bottom, 12)
                    }
                    TextField("Title", text: Binding(get: { draft.title }, set: { model.draft?.title = capped($0.replacingOccurrences(of: "\n", with: ""), Limits.pageTitle) }),
                              axis: .vertical)
                        .font(.title2.bold())
                        .focused($titleFocused)
                    if trimmed(draft.title).isEmpty && draft.dirty {
                        Text("A page needs a title.").font(.footnote).foregroundStyle(.secondary).padding(.top, 4)
                    }
                    Divider().padding(.vertical, 12)
                    TextField("Start writing", text: Binding(get: { draft.body }, set: { model.draft?.body = capped($0, Limits.pageBody) }), axis: .vertical)
                        .font(.body)
                        .frame(minHeight: 200, alignment: .topLeading)
                    if let id, !draft.deletedElsewhere {
                        // As Contacts ends a card being edited with Delete Contact (not once it is gone).
                        Button(role: .destructive) { deleting = true } label: {
                            Text("Delete Page").frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).contentShape(Rectangle())
                        }
                        .padding(.top, 28)
                            .confirmationDialog("Delete “\(draft.originalTitle)”?", isPresented: $deleting, titleVisibility: .visible) {
                                Button("Delete Page", role: .destructive) { model.deletePage(id) }
                            } message: {
                                Text(pages == 0 ? "You can’t undo this."
                                     : "The \(pages == 1 ? "page" : "\(pages) pages") under it \(pages == 1 ? "is" : "are") deleted with it. You can’t undo this.")
                            }
                    }
                }
                .padding(.horizontal, 20)
                .padding(.vertical, 16)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .scrollDismissesKeyboard(.interactively)
            // A new page opens ready to write, its title first (STYLE-GUIDE rule 16).
            .onAppear { if draft.id == nil { titleFocused = true } }
        }
    }
}

extension String {
    var lowercasedFirst: String { prefix(1).lowercased() + dropFirst() }
}
