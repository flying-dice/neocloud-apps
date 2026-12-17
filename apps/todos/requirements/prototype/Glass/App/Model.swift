import Foundation
import Observation

enum SmartList: String, CaseIterable, Identifiable, Hashable {
    case today, scheduled, all, flagged, completed
    var id: String { rawValue }
    var title: String {
        switch self {
        case .today: "Today"
        case .scheduled: "Scheduled"
        case .all: "All"
        case .flagged: "Flagged"
        case .completed: "Completed"
        }
    }
}

enum Destination: Hashable {
    case smart(SmartList)
    case list(Int)
}

/// Story 007 order: blue, red, orange, yellow, green, purple, brown.
enum ListColour: Int, CaseIterable { case blue, red, orange, yellow, green, purple, brown }

struct TodoList: Identifiable, Equatable {
    let id: Int
    var name: String
    var colour: ListColour
}

/// Identity is the id *and* the token: todo ids are reused (lowest free), tokens never are.
struct TodoRef: Hashable { let id: Int; let token: UUID }

struct Todo: Identifiable, Equatable {
    var id: Int
    /// Replaced on Undo, so callbacks captured before a delete can never act again.
    var token: UUID
    var title: String
    var notes = ""
    var due: Date?
    var flagged = false
    var done = false
    var listID: Int
    var created: Int
    var completedAt: Int?
    var ref: TodoRef { TodoRef(id: id, token: token) }
}

/// A save in flight. The target list and defaults are resolved when it is submitted.
struct PendingAdd: Equatable {
    let token = UUID()
    let destination: Destination
    let title: String
    let listID: Int
    let dueToday: Bool
    let flagged: Bool
}

struct DeletedTodo: Equatable {
    let token = UUID()
    let todo: Todo
}

enum Phase: Equatable { case loading, ready, failed }

enum ListNameError: Error, Equatable { case empty, tooLong, duplicate }

enum Limits {
    static let title = 500, notes = 2000, listName = 60
}

@MainActor @Observable
final class Board {
    var phase: Phase = .ready
    private(set) var lists: [TodoList] = []
    private(set) var todos: [Todo] = []
    /// Composer drafts per destination. They survive navigation, rotation and failure.
    var drafts: [Destination: String] = [:]
    private(set) var entryMessage: [Destination: String] = [:]
    private(set) var pending: [Destination: PendingAdd] = [:]
    /// Story 009: one banner with Retry above the todos.
    private(set) var failure: PendingAdd?
    private(set) var deleted: DeletedTodo?
    private(set) var attempts = 0
    private(set) var suppressed = 0
    private(set) var arrivals = 0
    var failNextSaves = 0

    // Window state kept in the model so a layout change keeps it.
    var selection: Destination? {
        didSet {
            guard oldValue != selection else { return }
            failure = nil
            selectedTodo = nil
        }
    }
    var selectedTodo: TodoRef?
    var composerFocus: Destination?
    var newListPresented = false
    var newListName = ""
    var listsPresented = false
    var pendingListDeletion: Int?

    let calendar: Calendar
    let now: () -> Date
    private var sequence = 0
    /// List ids are never recycled within a board's lifetime.
    private var lastListID = 0

    init(calendar: Calendar = .current, now: @escaping () -> Date = { Date() }) {
        self.calendar = calendar
        self.now = now
    }

    var today: Date { calendar.startOfDay(for: now()) }
    func day(_ offset: Int) -> Date { calendar.date(byAdding: .day, value: offset, to: today)! }

    // MARK: Fixtures

    /// The approved card's board. `long` adds rows to Work for scrolling checks.
    func loadSample(long: Bool = false) {
        lists = []
        todos = []
        let personal = makeList("Personal", .blue), work = makeList("Work", .purple), home = makeList("Home", .green)
        make("Send the venue deposit", list: personal, due: day(-1), flagged: true)
        make("Review the rollout checklist", list: work, due: day(0),
             notes: "Confirm the release owner and check that the rollback steps are current.")
        make("Book the return train", list: personal, due: day(1), flagged: true)
        make("Sort the toolbox", list: home)
        make("Share the meeting notes", list: work, done: true)
        if long { for n in 1...30 { make("Item \(n)", list: work) } }
        failure = nil
        phase = .ready
    }

    func loadEmpty(noLists: Bool) {
        lists = []
        todos = []
        if !noLists { _ = makeList("Personal", .blue) }
        phase = .ready
    }

    private func makeList(_ name: String, _ colour: ListColour) -> Int {
        lastListID += 1
        lists.append(TodoList(id: lastListID, name: name, colour: colour))
        return lastListID
    }

    private func make(_ title: String, list: Int, due: Date? = nil, flagged: Bool = false,
                      done: Bool = false, notes: String = "") {
        sequence += 1
        todos.append(Todo(id: nextTodoID(), token: UUID(), title: title, notes: notes, due: due,
                          flagged: flagged, done: done, listID: list, created: sequence,
                          completedAt: done ? sequence : nil))
    }

    func nextTodoID() -> Int {
        let used = Set(todos.map(\.id))
        var id = 1
        while used.contains(id) { id += 1 }
        return id
    }

    // MARK: Reading

    func todo(_ ref: TodoRef?) -> Todo? {
        guard let ref else { return nil }
        return todos.first { $0.id == ref.id && $0.token == ref.token }
    }

    func list(_ id: Int) -> TodoList? { lists.first { $0.id == id } }

    func title(_ d: Destination) -> String {
        switch d {
        case .smart(let s): s.title
        case .list(let id): list(id)?.name ?? "List"
        }
    }

    func isOverdue(_ t: Todo) -> Bool { !t.done && (t.due.map { $0 < today } ?? false) }

    /// Story 001: lists, All and Flagged in creation order; Today and Scheduled by day.
    func visible(_ d: Destination) -> [Todo] {
        let open = todos.filter { !$0.done }.sorted { $0.created < $1.created }
        switch d {
        case .smart(.completed):
            return todos.filter(\.done).sorted { ($0.completedAt ?? 0) > ($1.completedAt ?? 0) }
        case .smart(.today): return byDay(open.filter { $0.due.map { $0 <= today } ?? false })
        case .smart(.scheduled): return byDay(open.filter { $0.due != nil })
        case .smart(.all): return open
        case .smart(.flagged): return open.filter(\.flagged)
        case .list(let id): return open.filter { $0.listID == id }
        }
    }

    private func byDay(_ items: [Todo]) -> [Todo] {
        items.sorted { a, b in a.due == b.due ? a.created < b.created : a.due! < b.due! }
    }

    func count(_ d: Destination) -> Int { visible(d).count }

    /// Decision 006: the open list, or the first list from a smart list. Nil hides the composer.
    func targetList(_ d: Destination) -> TodoList? {
        switch d {
        case .smart(.completed): nil
        case .smart: lists.first
        case .list(let id): list(id)
        }
    }

    func destinationLabel(_ d: Destination) -> String? {
        guard let target = targetList(d) else { return nil }
        switch d {
        case .smart(.today), .smart(.scheduled): return "New Todo in \(target.name) · Today"
        case .smart(.flagged): return "New Todo in \(target.name) · Flagged"
        default: return "New Todo in \(target.name)"
        }
    }

    // MARK: Adding

    func setDraft(_ d: Destination, _ text: String) {
        drafts[d] = text
        entryMessage[d] = nil
    }

    /// Every attempt is counted first. A second submit while one is in flight is suppressed.
    @discardableResult
    func submit(_ d: Destination) -> PendingAdd? {
        attempts += 1
        let title = (drafts[d] ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !title.isEmpty, let target = targetList(d) else { return nil }
        guard title.count <= Limits.title else {
            entryMessage[d] = "A title can have up to 500 characters."
            return nil
        }
        if pending[d] != nil { suppressed += 1; return nil }
        let p = PendingAdd(destination: d, title: title, listID: target.id,
                           dueToday: d == .smart(.today) || d == .smart(.scheduled),
                           flagged: d == .smart(.flagged))
        pending[d] = p
        return p
    }

    /// Completes a save. A superseded save or one whose list has gone does nothing,
    /// and its draft stays for the person to place again.
    @discardableResult
    func finish(_ p: PendingAdd) -> TodoRef? {
        guard pending[p.destination]?.token == p.token else { return nil }
        pending[p.destination] = nil
        guard list(p.listID) != nil else { return nil }
        if failNextSaves > 0 {
            failNextSaves -= 1
            // Shown only where it was made, and never over a different list's banner.
            if (selection ?? .smart(.today)) == p.destination,
               failure == nil || failure?.destination == p.destination { failure = p }
            return nil
        }
        if failure?.destination == p.destination { failure = nil }
        sequence += 1
        let t = Todo(id: nextTodoID(), token: UUID(), title: p.title, due: p.dueToday ? today : nil,
                     flagged: p.flagged, listID: p.listID, created: sequence)
        todos.append(t)
        if drafts[p.destination]?.trimmingCharacters(in: .whitespacesAndNewlines) == p.title {
            drafts[p.destination] = ""
        }
        return t.ref
    }

    /// Story 009: Retry reloads and clears the banner. The typed text stays for an explicit submit.
    @discardableResult
    func retry(_ token: UUID) -> Bool {
        guard failure?.token == token else { return false }
        failure = nil
        return true
    }

    // MARK: Editing (decision 004: saved at once)

    private func index(_ ref: TodoRef) -> Int? {
        todos.firstIndex { $0.id == ref.id && $0.token == ref.token }
    }

    /// Sets the done state only from the state the caller saw, so a repeated callback is a no-op.
    @discardableResult
    func setDone(_ ref: TodoRef, from wasDone: Bool) -> Bool {
        guard let i = index(ref), todos[i].done == wasDone else { return false }
        sequence += 1
        todos[i].done = !wasDone
        todos[i].completedAt = wasDone ? nil : sequence
        closeDetailIfHidden()
        return true
    }

    /// Story 004: blank or over-long titles are refused. Typed spacing is kept as typed.
    @discardableResult
    func rename(_ ref: TodoRef, _ title: String) -> Bool {
        guard let i = index(ref), !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              title.count <= Limits.title else { return false }
        todos[i].title = title
        return true
    }

    /// Story 005: longer notes are refused, never truncated.
    @discardableResult
    func setNotes(_ ref: TodoRef, _ notes: String) -> Bool {
        guard let i = index(ref), notes.count <= Limits.notes else { return false }
        todos[i].notes = notes
        return true
    }

    func setDue(_ ref: TodoRef, _ due: Date?) {
        guard let i = index(ref) else { return }
        todos[i].due = due.map { calendar.startOfDay(for: $0) }
        closeDetailIfHidden()
    }

    func setFlag(_ ref: TodoRef, _ flagged: Bool) {
        guard let i = index(ref) else { return }
        todos[i].flagged = flagged
        closeDetailIfHidden()
    }

    /// Stories 003, 005, 010: details close when their todo leaves the open list.
    private func closeDetailIfHidden() {
        guard let s = selectedTodo else { return }
        if !visible(selection ?? .smart(.today)).contains(where: { $0.ref == s }) { selectedTodo = nil }
    }

    // MARK: Deleting (decision 005, story 006)

    @discardableResult
    func delete(_ ref: TodoRef) -> DeletedTodo? {
        guard let i = index(ref) else { return nil }
        let d = DeletedTodo(todo: todos.remove(at: i))
        deleted = d
        if selectedTodo == ref { selectedTodo = nil }
        return d
    }

    /// Undo by offer token. The todo keeps its payload, list and creation order, and gets a
    /// new token (and a new id if its id was reused) so earlier callbacks are stale.
    @discardableResult
    func undo(_ offer: DeletedTodo) -> TodoRef? {
        guard deleted?.token == offer.token else { return nil }
        deleted = nil
        var t = offer.todo
        guard list(t.listID) != nil else { return nil }
        t.token = UUID()
        if todos.contains(where: { $0.id == t.id }) { t.id = nextTodoID() }
        todos.append(t)
        return t.ref
    }

    func dismissUndo(_ offer: DeletedTodo) {
        if deleted?.token == offer.token { deleted = nil }
    }

    // MARK: Lists

    /// The next colour in turn, counted over every list made, so a deletion does not repeat one.
    var nextColour: ListColour { ListColour.allCases[lastListID % ListColour.allCases.count] }

    @discardableResult
    func addList(_ name: String, colour: ListColour? = nil) -> Result<TodoList, ListNameError> {
        let clean = name.trimmingCharacters(in: .whitespacesAndNewlines)
        if clean.isEmpty { return .failure(.empty) }
        if clean.count > Limits.listName { return .failure(.tooLong) }
        if lists.contains(where: { $0.name.lowercased() == clean.lowercased() }) { return .failure(.duplicate) }
        let id = makeList(clean, colour ?? nextColour)
        return .success(list(id)!)
    }

    /// Story 008: never the last list. Its saves, banner and Undo go with it, then All shows.
    @discardableResult
    func deleteList(_ id: Int) -> Bool {
        guard lists.count > 1, list(id) != nil else { return false }
        lists.removeAll { $0.id == id }
        todos.removeAll { $0.listID == id }
        drafts[.list(id)] = nil
        pending = pending.filter { $0.value.listID != id }
        if failure?.listID == id { failure = nil }
        if deleted?.todo.listID == id { deleted = nil }
        if let s = selectedTodo, todo(s) == nil { selectedTodo = nil }
        selection = .smart(.all)
        return true
    }

    // MARK: Agents (fixture driven, decision 001)

    @discardableResult
    func agentAdd(_ title: String) -> TodoRef? {
        arrivals += 1
        guard let first = lists.first else { return nil }
        sequence += 1
        let t = Todo(id: nextTodoID(), token: UUID(), title: title, listID: first.id, created: sequence)
        todos.append(t)
        return t.ref
    }

    /// The agent names the todo it read earlier, so a replacement with the same title is untouched.
    @discardableResult
    func agentComplete(_ ref: TodoRef?) -> Bool {
        arrivals += 1
        guard let ref else { return false }
        return setDone(ref, from: false)
    }
}
