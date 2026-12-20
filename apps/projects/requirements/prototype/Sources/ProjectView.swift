// The second column: one project. Its issues or its pages, chosen under the bar; the issues by status, one status after
// another (Reminders' sections) or side by side as a board (Reminders' View as Columns); the pages as a tree (Notes'
// folders and subfolders).
import SwiftUI

struct ProjectView: View {
    @Environment(AppModel.self) private var model
    /// The window shows the item beside the list (an iPad): the add button sits top right of the item's panel then,
    /// not here (STYLE-GUIDE rule 20).
    var wide = false

    var body: some View {
        @Bindable var model = model
        if model.showsProject, let project = model.current {
            Group {
                switch model.segment {
                case .issues where project.view == .columns: BoardView(project: project)
                case .issues: IssueListView(project: project)
                case .pages: PageListView(project: project)
                }
            }
            // Issues or pages: a segmented control on the page's ground under the bar, where the house puts search
            // (STYLE-GUIDE rule 3), as iOS 18 puts a page's own choice of view under its bar.
            .safeAreaInset(edge: .top, spacing: 0) {
                Picker("Show", selection: Binding(get: { model.segment }, set: { model.show($0) })) {
                    ForEach(Segment.allCases) { Text($0.title).tag($0) }
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, 16)
                .padding(.top, 10)
                .padding(.bottom, 6)
                .background(Color(.systemGroupedBackground))
            }
            .navigationTitle(project.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { toolbar(project) }
        } else if model.loading {
            LoadingView()
                .navigationTitle("Projects")
                .navigationBarTitleDisplayMode(.inline)
        } else if model.failed {
            ContentUnavailableView {
                Label("Projects Didn’t Load", systemImage: "exclamationmark.triangle")
            } description: {
                Text("The node didn’t answer. Check your connection, then try again.")
            } actions: {
                Button("Try Again") { model.failed = false }.buttonStyle(.bordered)
            }
            .navigationTitle("Projects")
            .navigationBarTitleDisplayMode(.inline)
        } else {
            ContentUnavailableView {
                Label("No Projects", systemImage: "folder")
            } description: {
                Text("Start a project to keep its issues and pages together.")
            } actions: {
                Button("New Project") { model.newProject = true }.buttonStyle(.bordered)
            }
            .navigationTitle("Projects")
            .navigationBarTitleDisplayMode(.inline)
        }
    }

    @ToolbarContentBuilder private func toolbar(_ project: Project) -> some ToolbarContent {
        // The project's colour tints its title, as a Reminders list's colour tints its name (STYLE-GUIDE, Colour and
        // light); the back button and ⋯ keep the app's tint.
        ToolbarItem(placement: .principal) {
            Text(project.name).font(.headline).foregroundStyle(project.tint).lineLimit(1).truncationMode(.tail)
                .accessibilityAddTraits(.isHeader)
        }
        if model.adding {
            // As Reminders while a new reminder is typed: Done ends adding (STYLE-GUIDE rule 4's add makes way for it).
            ToolbarItem(placement: .confirmationAction) {
                Button("Done") { model.adding = false }.fontWeight(.semibold)
            }
        } else {
            // ⋯ first, then add: the primary action is the outermost trailing item (STYLE-GUIDE rule 4), as Chats' ⋯ then
            // compose. On iPad add is the item panel's instead (rule 20).
            ToolbarItemGroup(placement: .primaryAction) {
                Menu {
                    if model.segment == .issues {
                        // Reminders' ⋯: one status after another, or side by side.
                        Picker("View", selection: Binding(get: { project.view }, set: { model.setView($0) })) {
                            Label("View as List", systemImage: "list.bullet").tag(IssueLayout.list)
                            Label("View as Columns", systemImage: "rectangle.split.3x1").tag(IssueLayout.columns)
                        }
                        .pickerStyle(.inline)
                    }
                    Section {
                        Button(role: .destructive) { model.confirmDelete = project.key } label: { Label("Delete Project", systemImage: "trash") }
                    }
                } label: { Label("More", systemImage: "ellipsis.circle") }
                if !wide { AddButton() }
            }
        }
    }
}

/// The primary action of the open project: a new issue (typed in place) or a new page (opened ready to write), in the
/// project's colour (STYLE-GUIDE, Colour and light), wherever it sits: the project's bar (iPhone, the iPad board) or the
/// item panel's (iPad).
struct AddButton: View {
    @Environment(AppModel.self) private var model
    var body: some View {
        Group {
            if model.segment == .issues {
                Button { model.adding = true } label: { Label("New Issue", systemImage: "plus") }
            } else {
                Button { model.newPage() } label: { Label("New Page", systemImage: "plus") }
            }
        }
        .tint(model.current?.tint ?? .accentColor)
    }
}

// MARK: - Issues, one status after another

struct IssueListView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.horizontalSizeClass) private var sizeClass
    let project: Project
    @State private var deleting: String?

    var body: some View {
        @Bindable var model = model
        List(selection: $model.item) {
            if !project.issues.isEmpty || model.adding {
                ForEach(Status.allCases) { status in
                    let issues = model.store.issues(project, status)
                    Section {
                        ForEach(issues) { issue in
                            IssueRow(project: project, issue: issue, chevron: sizeClass == .compact)
                                .accessibilityIdentifier("issue-\(project.key(of: issue))")
                                .tag(Item.issue(project.key(of: issue)))
                                .draggable(project.key(of: issue))
                                .contextMenu { IssueMenu(key: project.key(of: issue), status: issue.status, deleting: $deleting) }
                                .swipeActions(edge: .trailing) {
                                    Button(role: .destructive) { deleting = project.key(of: issue) } label: { Label("Delete", systemImage: "trash") }
                                }
                        }
                        .dropDestination(for: String.self) { keys, _ in keys.forEach { model.move($0, to: status) } }
                        if issues.isEmpty && !(model.adding && status == .todo) {
                            Text("No Issues").foregroundStyle(.secondary)
                                .dropDestination(for: String.self) { keys, _ in keys.forEach { model.move($0, to: status) }; return true }
                        }
                        if model.adding && status == .todo { QuickAddRow() }
                    } header: {
                        StatusHeader(status: status, count: issues.count)
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .overlay {
            if project.issues.isEmpty && !model.adding {
                ContentUnavailableView("No Issues", systemImage: "checkmark.square", description: Text("Issues you add appear here."))
            }
        }
        .deleteIssueDialog(key: $deleting)
    }
}

/// A status's name with how many issues it holds.
struct StatusHeader: View {
    let status: Status
    let count: Int
    var body: some View {
        HStack {
            Text(status.title)
            Spacer()
            Text("\(count)").monospacedDigit()
        }
        .accessibilityElement(children: .combine)
    }
}

/// An issue as Reminders lists a reminder: its title (up to three lines), and beneath it in grey its key, type and
/// priority, in words (never colour alone).
struct IssueRow: View {
    let project: Project
    let issue: Issue
    var chevron = true
    var body: some View {
        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 2) {
                Text(issue.title).lineLimit(3)
                Text("\(project.key(of: issue)) · \(issue.type.title) · \(issue.priority.title) Priority")
                    .font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer(minLength: 0)
            if chevron {
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
            }
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .combine)
    }
}

/// The issue's actions, from a long press: move it to another status, or delete it.
struct IssueMenu: View {
    @Environment(AppModel.self) private var model
    let key: String
    let status: Status
    @Binding var deleting: String?
    var body: some View {
        Section {
            ForEach(Status.allCases.filter { $0 != status }) { other in
                Button { model.move(key, to: other) } label: { Label("Move to \(other.title)", systemImage: other.symbol) }
            }
        }
        Button(role: .destructive) { deleting = key } label: { Label("Delete", systemImage: "trash") }
    }
}

/// A new issue's title, typed in place at the end of To Do, as Reminders adds a reminder: Return adds it and opens the
/// next; a blank title adds nothing. Typing stops at 200 characters (decisions/003).
struct QuickAddRow: View {
    @Environment(AppModel.self) private var model
    @State private var title = ""
    @FocusState private var focused: Bool
    var body: some View {
        TextField("New Issue", text: Binding(get: { title }, set: { title = capped($0, Limits.issueTitle) }))
            .focused($focused)
            .submitLabel(.next)
            .onSubmit {
                if model.quickAdd(title) != nil { title = ""; focused = true } else { model.adding = false }
            }
            .onAppear { focused = true }
    }
}

extension View {
    /// Delete an issue, as Contacts asks before deleting a contact: an action sheet naming it.
    func deleteIssueDialog(key: Binding<String?>) -> some View { modifier(DeleteIssueDialog(key: key)) }
}

private struct DeleteIssueDialog: ViewModifier {
    @Environment(AppModel.self) private var model
    @Binding var key: String?
    func body(content: Content) -> some View {
        let issue = key.flatMap { model.store.find(issue: $0) }.map { model.store.projects[$0.project].issues[$0.issue] }
        content.confirmationDialog(issue.map { "Delete “\($0.title)”?" } ?? "", isPresented: Binding(get: { key != nil }, set: { if !$0 { key = nil } }),
                                   titleVisibility: .visible) {
            Button("Delete Issue", role: .destructive) { if let key { model.deleteIssue(key) }; key = nil }
        } message: { Text("You can’t undo this.") }
    }
}

// MARK: - Issues side by side, as a board

/// Reminders' View as Columns: each status a column of its issues in a rounded group, side by side. The three share the
/// width when each gets at least 240 points (an iPad, whose board has the window: decision 008); where they don't fit
/// (a phone), each column is narrower than the space and the next one peeks, and the columns scroll sideways inside
/// their own space; the screen never does (story 004).
struct BoardView: View {
    @Environment(AppModel.self) private var model
    let project: Project
    @State private var deleting: String?
    @State private var target: Status?

    var body: some View {
        GeometryReader { space in
            let fits = space.size.width >= 3 * 240 + 2 * 12 + 32
            let width = fits ? (space.size.width - 32 - 24) / 3 : min(320, space.size.width - 32 - 40)
            ScrollView(.horizontal) {
                HStack(alignment: .top, spacing: 12) {
                    ForEach(Status.allCases) { status in column(status, width: width, height: space.size.height) }
                }
                .scrollTargetLayout()
            }
            .contentMargins(.horizontal, 16, for: .scrollContent)
            .scrollTargetBehavior(.viewAligned)
            .scrollIndicators(.hidden)
        }
        .background(Color(.systemGroupedBackground))
        .deleteIssueDialog(key: $deleting)
    }

    private func column(_ status: Status, width: CGFloat, height: CGFloat) -> some View {
        let issues = model.store.issues(project, status)
        return VStack(alignment: .leading, spacing: 6) {
            StatusHeader(status: status, count: issues.count)
                .font(.footnote).foregroundStyle(.secondary).textCase(.uppercase)
                .padding(.horizontal, 16).padding(.top, 14)
            ScrollView {
                VStack(spacing: 0) {
                    ForEach(Array(issues.enumerated()), id: \.element.id) { index, issue in
                        if index > 0 { Divider().padding(.leading, 16) }
                        Button { model.item = .issue(project.key(of: issue)) } label: {
                            IssueRow(project: project, issue: issue, chevron: false)
                                .padding(.horizontal, 16).padding(.vertical, 9)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(model.item == .issue(project.key(of: issue)) ? Color(.systemGray4) : Color(.secondarySystemGroupedBackground))
                                .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .accessibilityIdentifier("issue-\(project.key(of: issue))")
                        .draggable(project.key(of: issue)) { IssueRow(project: project, issue: issue, chevron: false).padding(10).frame(width: width) }
                        .contextMenu { IssueMenu(key: project.key(of: issue), status: issue.status, deleting: $deleting) }
                    }
                    if model.adding && status == .todo {
                        if !issues.isEmpty { Divider().padding(.leading, 16) }
                        QuickAddRow().padding(.horizontal, 16).padding(.vertical, 11)
                            .background(Color(.secondarySystemGroupedBackground))
                    } else if issues.isEmpty {
                        Text("No Issues").foregroundStyle(.secondary)
                            .padding(.horizontal, 16).padding(.vertical, 11)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color(.secondarySystemGroupedBackground))
                    }
                }
                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                // While an issue is dragged over a column that can take it, the column is outlined.
                .overlay {
                    if target == status { RoundedRectangle(cornerRadius: 10, style: .continuous).strokeBorder(Color.accentColor, lineWidth: 2) }
                }
                .padding(.bottom, 16)
            }
            .scrollIndicators(.hidden)
        }
        .frame(width: width)
        .frame(maxHeight: height, alignment: .top)
        .dropDestination(for: String.self) { keys, _ in
            keys.forEach { model.move($0, to: status) }
            return true
        } isTargeted: { over in target = over ? status : (target == status ? nil : target) }
    }
}

// MARK: - Pages

/// A project's pages as a tree: each page in the order made, followed by the pages under it, a step further in. A row
/// is a page's title over when it changed and the start of its text, as Notes lists a note (STYLE-GUIDE rule 11).
struct PageListView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.horizontalSizeClass) private var sizeClass
    let project: Project

    var body: some View {
        @Bindable var model = model
        List(selection: $model.item) {
            if !project.pages.isEmpty {
                Section {
                    ForEach(model.store.tree(project), id: \.page.id) { row in
                        PageRow(page: row.page, chevron: sizeClass == .compact)
                            .padding(.leading, CGFloat(row.depth) * 20)
                            .tag(Item.page(project.key, row.page.id))
                            .alignmentGuide(.listRowSeparatorLeading) { _ in CGFloat(row.depth) * 20 }
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .overlay {
            if project.pages.isEmpty {
                ContentUnavailableView("No Pages", systemImage: "doc.text", description: Text("Pages you write appear here."))
            }
        }
    }
}

struct PageRow: View {
    let page: Page
    var chevron = true
    var body: some View {
        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 2) {
                Text(page.title).fontWeight(.semibold).lineLimit(1)
                HStack(spacing: 6) {
                    Text(ago(page.updated))
                    Text(firstLine(page.body)).lineLimit(1)
                }
                .font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer(minLength: 0)
            if chevron {
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
            }
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .combine)
    }
}
