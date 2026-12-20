// What the person has open, and the actions they take, over the rules in Model.swift. Still no views, so -selftest can
// drive it.
import Foundation
import Observation

/// What the project's list shows: its issues, or its pages.
enum Segment: String, CaseIterable, Identifiable {
    case issues, pages
    var id: String { rawValue }
    var title: String { rawValue.capitalized }
}

/// What the rightmost panel (iPad) or the pushed screen (iPhone) shows.
enum Item: Hashable {
    case issue(String)
    case page(String, Int)
    /// A page being written that isn't made until it is kept: in a project, under a page or at the top.
    case newPage(String, Int?)
}

/// A page being edited: what was there when editing began, and what is typed now.
struct PageDraft: Equatable {
    var project: String
    var id: Int?
    var parent: Int?
    var title: String
    var body: String
    var originalTitle: String
    var originalBody: String
    /// An agent wrote the page since editing began (story 021): the person is told, and Done keeps theirs.
    var changedElsewhere = false
    /// The page was deleted elsewhere: it can't be kept, and the text stays to copy (story 015).
    var deletedElsewhere = false
    var dirty: Bool { title != originalTitle || body != originalBody }
}

/// What failed, and why, in one sentence each.
struct Failure: Equatable { var title: String; var message: String }

@Observable final class AppModel {
    var store: Store
    var project: String?
    var segment = Segment.issues
    var item: Item?
    /// The quick add is open: a new issue's title is being typed at the end of To Do.
    var adding = false
    var draft: PageDraft?
    var newProject = false
    /// The projects didn't load.
    var failed = false
    /// The projects are still loading (story 022): where they will be says so, once.
    var loading = false
    /// The pages pushed over the open item: a page under the one open, and so on (story 012).
    var path: [Item] = []
    /// Asking whether to delete this project.
    var confirmDelete: String?
    /// An action failed: what, and why, told in an alert (story 015).
    var failure: Failure?
    var query = ""

    init(store: Store = sampleStore()) {
        self.store = store
        project = store.projects.first?.key
    }

    var current: Project? { store.project(project) }
    /// A project is open and shown: there are projects, they have loaded, and one is chosen.
    var showsProject: Bool { current != nil && !failed && !loading }

    func open(project key: String) {
        if project != key { item = nil; path = []; adding = false; draft = nil }
        project = key
    }

    func show(_ segment: Segment) {
        if self.segment != segment { item = nil; adding = false }
        self.segment = segment
    }

    func setView(_ view: IssueLayout) {
        guard let p = store.index(of: project ?? "") else { return }
        store.projects[p].view = view
    }

    // MARK: Projects

    @discardableResult func addProject(name: String, key: String) -> Bool {
        guard case .success(let key) = store.addProject(name: name, key: key) else { return false }
        open(project: key)
        segment = .issues
        newProject = false
        return true
    }

    /// Deletes a project; the person lands among the projects that are left (the first of them).
    func deleteProject(_ key: String) {
        store.deleteProject(key)
        reconcile()
    }

    /// After a change from elsewhere: an open project, issue or page that has gone closes back to what is left.
    func reconcile() {
        if current == nil { project = store.projects.first?.key; item = nil; path = []; draft = nil; adding = false; confirmDelete = nil }
        switch item {
        case .issue(let key): if store.find(issue: key) == nil { item = nil }
        case .page(let key, let id): if store.project(key)?.pages.contains(where: { $0.id == id }) != true {
            if draft?.id == id { draft?.deletedElsewhere = true } else { item = nil }
        }
        default: break
        }
    }

    // MARK: Issues

    /// Adds the typed title as a new issue and keeps the quick add open for the next. A blank title adds nothing.
    @discardableResult func quickAdd(_ title: String) -> String? {
        guard let p = store.index(of: project ?? "") else { return nil }
        guard case .success(let key) = store.quickAdd(project: p, title: capped(title, Limits.issueTitle)) else { return nil }
        return key
    }

    /// Moves an issue to a status; to its own status, nothing happens.
    func move(_ key: String, to status: Status) {
        guard let (p, i) = store.find(issue: key), store.projects[p].issues[i].status != status else { return }
        store.update(key, status: status)
    }

    func deleteIssue(_ key: String) {
        store.deleteIssue(key)
        if item == .issue(key) { item = nil }
    }

    // MARK: Pages

    /// A new page, ready to write: at the top of the project, or pushed over the page it goes under, so going back
    /// returns to that page.
    func newPage(under parent: Int? = nil) {
        guard let key = project else { return }
        segment = .pages
        draft = PageDraft(project: key, id: nil, parent: parent, title: "", body: "", originalTitle: "", originalBody: "")
        if parent != nil, item != nil { path.append(.newPage(key, parent)) } else { item = .newPage(key, parent) }
    }

    /// Replaces what is on top (the pushed page, else the open item).
    private func replaceTop(with new: Item?) {
        if !path.isEmpty { path.removeLast(); if let new { path.append(new) } } else { item = new }
    }

    func edit(page id: Int) {
        guard let key = project, let page = current?.pages.first(where: { $0.id == id }) else { return }
        draft = PageDraft(project: key, id: id, parent: page.parent, title: page.title, body: page.body,
                          originalTitle: page.title, originalBody: page.body)
    }

    /// Why the draft can't be kept, or nil when it can.
    var draftProblem: String? {
        guard let draft else { return nil }
        if draft.deletedElsewhere { return "This page was deleted elsewhere, so it can’t be saved. Copy your text before you leave." }
        if trimmed(draft.title).isEmpty { return "A page needs a title." }
        return nil
    }
    var canKeepDraft: Bool { guard let draft else { return false }; return draft.dirty && draftProblem == nil }

    /// Keeps the draft: a new page is made (and opens), an existing one is replaced, an agent's version included.
    func keepDraft() {
        guard let draft, canKeepDraft, let p = store.index(of: draft.project) else { return }
        if let id = draft.id {
            if case .failure(let fail) = store.savePage(project: p, id: id, title: draft.title, body: draft.body) {
                failure = Failure(title: "Couldn’t Save the Page", message: fail.message); return
            }
            self.draft = nil
        } else {
            switch store.addPage(project: p, title: draft.title, parent: draft.parent, body: draft.body) {
            case .success(let id): self.draft = nil; replaceTop(with: .page(draft.project, id))
            case .failure(let fail): failure = Failure(title: "Couldn’t Save the Page", message: fail.message)
            }
        }
    }

    /// Leaves the draft: an existing page goes back to how it was kept; a new one is never made.
    func discardDraft() {
        guard let draft else { return }
        self.draft = nil
        if draft.id == nil { if path.isEmpty { item = nil } else { path.removeLast() } }
    }

    /// Deletes a page and the pages under it; the person lands on its parent, or the project's pages.
    func deletePage(_ id: Int) {
        guard let key = project, let p = store.index(of: key) else { return }
        let parent = store.projects[p].pages.first { $0.id == id }?.parent
        store.deletePage(project: p, id: id)
        draft = nil
        if !path.isEmpty { path.removeLast() } else { item = parent.map { .page(key, $0) } }
    }

    /// An agent writes a page (story 021): an open draft of it is left alone and told.
    func agentWrote(project key: String, title: String, body: String) {
        guard case .success = store.writePage(project: key, title: title, body: body) else { return }
        if let draft, draft.project == key, let id = draft.id,
           store.project(key)?.pages.first(where: { $0.id == id })?.title == title { self.draft?.changedElsewhere = true }
    }

    // MARK: Search

    func openMatch(_ match: Store.Match) {
        open(project: match.project)
        switch match.kind {
        case .issue(let key): segment = .issues; item = .issue(key)
        case .page(let id): segment = .pages; item = .page(match.project, id)
        }
        query = ""
    }
}
