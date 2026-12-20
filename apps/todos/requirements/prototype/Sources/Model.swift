// The state and its rules, with no SwiftUI: what every story asks of the todos, testable without a window (-selftest).
import Foundation
import Observation

/// The five gatherings (story 001), always there above the person's own lists.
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

/// A place in the first column: a gathering or one of the person's lists.
enum Place: Hashable {
    case smart(SmartList)
    case list(Int)
}

/// The seven colours, in the order a new list is offered them (story 007).
enum ListColour: Int, CaseIterable, Identifiable {
    case blue, red, orange, yellow, green, purple, brown
    var id: Int { rawValue }
    var name: String { String(describing: self).capitalized }
}

struct TodoList: Identifiable, Equatable {
    let id: Int
    var name: String
    var colour: ListColour
}

struct Todo: Identifiable, Equatable {
    let id: Int
    var title: String
    var notes = ""
    /// A calendar day, no time (decision 009): the start of that day.
    var due: Date?
    var flagged = false
    var done = false
    var listID: Int
    /// Order added, and order completed: a sequence, never a clock.
    var created: Int
    var completedAt: Int?
}

enum Limits {
    static let title = 500, notes = 2000, listName = 60
}

/// Why a list's name is refused: one sentence each, shown beside the name.
enum ListNameProblem: Equatable {
    case tooLong, taken(String)
    var sentence: String {
        switch self {
        case .tooLong: "A list name can have at most 60 characters."
        case .taken(let name): "There’s already a list called \(name)."
        }
    }
}

@MainActor @Observable
final class Store {
    private(set) var lists: [TodoList] = []
    private(set) var todos: [Todo] = []
    /// The open place (nil on iPhone's overview), and the open todo.
    var place: Place? = .smart(.today) { didSet { if oldValue != place { todoID = nil; adding = false } } }
    var todoID: Int?
    /// Adding in place: a new row at the foot of the open list, its field focused (iOS 18 Reminders).
    var adding = false { didSet { if !adding { draft = "" } } }
    /// What's typed in the new row: kept through a failure (story 009).
    var draft = ""
    /// The todos didn't load (story 009).
    var failed = false
    /// A change the node refused, waiting on the person: Try Again or OK.
    var refused: String?
    /// The deletion Undo brings back (story 006), and how many deletions there have been (each registers an Undo).
    private(set) var lastDeleted: Todo?
    private(set) var deletions = 0
    /// The overview's search (story 014); the todo's days of the month shown; the list waiting on its question.
    var query = ""
    var calendarShown = false
    var deletingList: Int?
    /// Launch states for the spec: a New List name typed in already; Details showing its title was refused.
    var pendingListName = ""
    var titleRefusedShown = false

    /// The new row's title is refused (over 500 characters): Done is off and Return adds nothing until it is shorter.
    var draftRefused: Bool { draft.count > Limits.title }

    let calendar: Calendar
    private var sequence = 0
    private var lastListID = 0

    init(calendar: Calendar = .current) { self.calendar = calendar }

    var today: Date { calendar.startOfDay(for: Date()) }
    func day(_ offset: Int) -> Date { calendar.date(byAdding: .day, value: offset, to: today)! }

    // MARK: Sample data: every story's states (the web's tests/spec/fixtures.js copies it).

    func loadSample() {
        lists = []; todos = []; sequence = 0; lastListID = 0
        let personal = makeList("Personal", .blue), work = makeList("Work", .purple)
        let home = makeList("Home", .green), _ = makeList("Groceries", .orange)
        make("Send the venue deposit", list: personal, due: day(-1), flagged: true)
        make("Review the rollout checklist", list: work, due: day(0),
             notes: "Confirm the release owner and check that the rollback steps are current.")
        make("Book the return train", list: personal, due: day(1), flagged: true)
        make("Sort the toolbox", list: home)
        make("Share the meeting notes", list: work, done: true)
        make("Draft the quarterly plan", list: work, notes: "Start from last quarter’s numbers.")
        make("Reply to the security review with the findings from last week’s audit and a plan for the items still open",
             list: work, due: day(3))
        make("Renew the passport", list: personal, due: day(12), notes: "The photos are in the top drawer.")
        make("Water the plants", list: home, done: true)
    }

    func loadEmpty() { lists = []; todos = []; sequence = 0; lastListID = 0; place = .smart(.today) }

    private func makeList(_ name: String, _ colour: ListColour) -> Int {
        lastListID += 1
        lists.append(TodoList(id: lastListID, name: name, colour: colour))
        return lastListID
    }

    private func make(_ title: String, list: Int, due: Date? = nil, flagged: Bool = false, done: Bool = false, notes: String = "") {
        sequence += 1
        todos.append(Todo(id: (todos.map(\.id).max() ?? 0) + 1, title: title, notes: notes, due: due, flagged: flagged,
                          done: done, listID: list, created: sequence, completedAt: done ? sequence : nil))
    }

    // MARK: Reading (story 001)

    func todo(_ id: Int?) -> Todo? { todos.first { $0.id == id } }
    func list(_ id: Int) -> TodoList? { lists.first { $0.id == id } }

    func title(_ place: Place) -> String {
        switch place {
        case .smart(let smart): smart.title
        case .list(let id): list(id)?.name ?? "List"
        }
    }

    func isOverdue(_ todo: Todo) -> Bool { !todo.done && (todo.due.map { $0 < today } ?? false) }

    /// Lists, All and Flagged in the order added; Today and Scheduled by day, then the order added; Completed most
    /// recent first.
    func todos(in place: Place) -> [Todo] {
        let open = todos.filter { !$0.done }.sorted { $0.created < $1.created }
        switch place {
        case .smart(.completed): return todos.filter(\.done).sorted { ($0.completedAt ?? 0) > ($1.completedAt ?? 0) }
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

    func count(_ place: Place) -> Int { todos(in: place).count }

    /// Story 014: open todos whose title or notes hold the words, in any letter case, grouped by list.
    func search(_ query: String) -> [(list: TodoList, todos: [Todo])] {
        let words = query.trimmingCharacters(in: .whitespaces)
        guard !words.isEmpty else { return [] }
        return lists.compactMap { list in
            let found = todos(in: .list(list.id)).filter {
                $0.title.localizedCaseInsensitiveContains(words) || $0.notes.localizedCaseInsensitiveContains(words)
            }
            return found.isEmpty ? nil : (list, found)
        }
    }

    /// Decision 004: where a todo added here goes. Nil where nothing can be added (Completed, or no lists).
    func targetList(_ place: Place) -> TodoList? {
        switch place {
        case .smart(.completed): nil
        case .smart: lists.first
        case .list(let id): list(id)
        }
    }

    // MARK: Adding (story 002)

    /// Nil when the title is fine, else the sentence that says why it is refused.
    static func titleProblem(_ title: String) -> String? {
        if title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return "A todo needs a title." }
        if title.count > Limits.title { return "A title can have at most 500 characters." }
        return nil
    }

    @discardableResult
    func add(_ title: String, in place: Place, to listID: Int? = nil, notes: String = "") -> Todo? {
        let clean = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard Self.titleProblem(clean) == nil, let target = listID.flatMap(list) ?? targetList(place) else { return nil }
        sequence += 1
        let todo = Todo(id: (todos.map(\.id).max() ?? 0) + 1, title: clean, notes: notes,
                        due: place == .smart(.today) || place == .smart(.scheduled) ? today : nil,
                        flagged: place == .smart(.flagged), listID: target.id, created: sequence)
        todos.append(todo)
        return todo
    }

    /// Return in the new row: adds what's typed and keeps going (true), or, on an empty row, ends adding (false).
    func submitDraft() -> Bool {
        let place = place ?? .smart(.today)
        if draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { adding = false; return false }
        guard Self.titleProblem(draft) == nil else { return true }
        add(draft, in: place)
        draft = ""
        return true
    }

    /// Done: what's typed is added, then adding ends.
    func finishAdding() {
        if Self.titleProblem(draft) == nil { add(draft, in: place ?? .smart(.today)) }
        adding = false
    }

    // MARK: Changing (decision 002: kept at once)

    private func update(_ id: Int, _ change: (inout Todo) -> Void) {
        guard let i = todos.firstIndex(where: { $0.id == id }) else { return }
        change(&todos[i])
        closeIfGone()
    }

    /// Story 003: done leaves the open lists and is first in Completed; restored, it is back in its place.
    func toggleDone(_ id: Int) {
        sequence += 1
        let seq = sequence
        update(id) { $0.done.toggle(); $0.completedAt = $0.done ? seq : nil }
    }

    /// Story 004: a blank or over-long title is not kept.
    @discardableResult
    func rename(_ id: Int, _ title: String) -> Bool {
        guard Self.titleProblem(title) == nil else { return false }
        update(id) { $0.title = title }
        return true
    }

    /// Story 005: longer notes are refused, never cut short.
    @discardableResult
    func setNotes(_ id: Int, _ notes: String) -> Bool {
        guard notes.count <= Limits.notes else { return false }
        update(id) { $0.notes = notes }
        return true
    }

    func setDue(_ id: Int, _ due: Date?) { update(id) { $0.due = due.map { self.calendar.startOfDay(for: $0) } } }
    func setFlag(_ id: Int, _ flagged: Bool) { update(id) { $0.flagged = flagged } }

    /// Stories 003 and 005: the open todo closes once it leaves the list being looked at.
    private func closeIfGone() {
        guard let open = todoID, let place else { return }
        if !todos(in: place).contains(where: { $0.id == open }) { todoID = nil }
    }

    // MARK: Deleting (story 006, decision 005)

    func delete(_ id: Int) {
        guard let i = todos.firstIndex(where: { $0.id == id }) else { return }
        lastDeleted = todos.remove(at: i)
        deletions += 1
        if todoID == id { todoID = nil }
    }

    /// Undo: the todo is back where it was (its order is its `created`), with its notes, day and flag.
    func undoDelete() {
        guard let todo = lastDeleted, list(todo.listID) != nil else { return }
        todos.append(todo)
        lastDeleted = nil
    }

    // MARK: Lists (stories 007, 008, 015)

    /// The next colour in turn, counted over every list made, so deleting one doesn't repeat a colour.
    var nextColour: ListColour { ListColour.allCases[lastListID % ListColour.allCases.count] }

    func nameProblem(_ name: String, except id: Int? = nil) -> ListNameProblem? {
        let clean = name.trimmingCharacters(in: .whitespacesAndNewlines)
        if clean.count > Limits.listName { return .tooLong }
        if let other = lists.first(where: { $0.id != id && $0.name.lowercased() == clean.lowercased() }) { return .taken(other.name) }
        return nil
    }

    @discardableResult
    func addList(_ name: String, colour: ListColour) -> TodoList? {
        let clean = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !clean.isEmpty, nameProblem(clean) == nil else { return nil }
        let id = makeList(clean, colour)
        place = .list(id)
        return list(id)
    }

    @discardableResult
    func changeList(_ id: Int, name: String, colour: ListColour) -> Bool {
        let clean = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !clean.isEmpty, nameProblem(clean, except: id) == nil, let i = lists.firstIndex(where: { $0.id == id }) else { return false }
        lists[i].name = clean
        lists[i].colour = colour
        return true
    }

    var canDeleteLists: Bool { lists.count > 1 }

    /// Story 008: never the last list. Its todos go with it, then All shows.
    @discardableResult
    func deleteList(_ id: Int) -> Bool {
        guard canDeleteLists, list(id) != nil else { return false }
        lists.removeAll { $0.id == id }
        todos.removeAll { $0.listID == id }
        if lastDeleted?.listID == id { lastDeleted = nil }
        place = .smart(.all)
        return true
    }
}

// MARK: How a day reads (story 005): Today, Tomorrow, Yesterday or 9 Jun 2026.

extension Store {
    func dayText(_ date: Date) -> String {
        let days = calendar.dateComponents([.day], from: today, to: calendar.startOfDay(for: date)).day ?? 0
        switch days {
        case 0: return "Today"
        case 1: return "Tomorrow"
        case -1: return "Yesterday"
        default:
            let format = DateFormatter()
            format.locale = Locale(identifier: "en_GB")
            format.dateFormat = "d MMM yyyy"
            return format.string(from: date)
        }
    }
}

// MARK: -selftest: each story's rules, PASS or FAIL per criterion.

@MainActor
enum SelfTest {
    static func run() -> Bool {
        var ok = true
        func check(_ name: String, _ pass: Bool) { print((pass ? "PASS " : "FAIL ") + name); ok = ok && pass }
        let s = Store()
        s.loadSample()
        check("001 Today holds open todos due today or earlier, by day", s.todos(in: .smart(.today)).map(\.id) == [1, 2])
        check("001 Scheduled is soonest first", s.todos(in: .smart(.scheduled)).map(\.id) == [1, 2, 3, 7, 8])
        check("001 All is every open todo in the order added", s.todos(in: .smart(.all)).map(\.id) == [1, 2, 3, 4, 6, 7, 8])
        check("001 Flagged is open flagged todos", s.todos(in: .smart(.flagged)).map(\.id) == [1, 3])
        check("001 Completed is most recent first", s.todos(in: .smart(.completed)).map(\.id) == [9, 5])
        check("001 a list counts its open todos", s.count(.list(2)) == 3 && s.count(.list(4)) == 0)
        s.place = .list(3)
        let added = s.add("Fix the gate", in: .list(3))
        check("002 added in a list goes into it", added?.listID == 3)
        check("002 added in Today goes to the first list, due today", s.add("Call the bank", in: .smart(.today)).map { $0.listID == 1 && $0.due == s.today } == true)
        check("002 added in Flagged is flagged", s.add("Pay the invoice", in: .smart(.flagged))?.flagged == true)
        check("002 a blank title adds nothing", s.add("   ", in: .list(1)) == nil)
        check("002 500 characters are accepted", s.add(String(repeating: "a", count: 500), in: .list(1)) != nil)
        check("002 501 characters are refused", s.add(String(repeating: "a", count: 501), in: .list(1)) == nil)
        check("002 nothing is added in Completed", s.targetList(.smart(.completed)) == nil)
        s.adding = true; s.draft = String(repeating: "a", count: 501)
        check("002 a refused title turns Done off, and Return keeps what was typed", s.draftRefused && s.submitDraft() && s.draft.count == 501)
        s.adding = false
        s.place = .smart(.today); s.todoID = 2
        s.toggleDone(2)
        check("003 completing leaves the open lists, first in Completed", s.todos(in: .smart(.completed)).first?.id == 2 && !s.todos(in: .smart(.all)).contains { $0.id == 2 })
        check("003 the open todo closes once it leaves the list", s.todoID == nil)
        s.toggleDone(2)
        check("003 restored, it is back in its place", s.todos(in: .list(2)).first?.id == 2)
        check("004 a blank title is not kept", !s.rename(2, " ") && s.todo(2)?.title == "Review the rollout checklist")
        check("005 notes over 2,000 are refused", !s.setNotes(2, String(repeating: "n", count: 2001)))
        s.place = .smart(.flagged); s.todoID = 3
        s.setFlag(3, false)
        check("005 clearing the flag in Flagged closes the todo", s.todoID == nil)
        check("005 a day reads Today, Tomorrow, Yesterday", s.dayText(s.day(0)) == "Today" && s.dayText(s.day(1)) == "Tomorrow" && s.dayText(s.day(-1)) == "Yesterday")
        check("005 a passed day is overdue", s.isOverdue(s.todo(1)!))
        s.delete(4)
        check("006 deleting removes it at once", s.todo(4) == nil)
        s.undoDelete()
        check("006 undo brings it back where it was", s.todos(in: .list(3)).first?.id == 4)
        check("007 the next colour is in turn", s.nextColour == .green)
        check("007 a name used in any case is refused", s.nameProblem("work") == .taken("Work"))
        check("007 a name over 60 is refused", s.nameProblem(String(repeating: "x", count: 61)) == .tooLong)
        check("007 adding opens the new list", s.addList("Garden", colour: .yellow).map { s.place == .list($0.id) } == true)
        check("008 deleting a list takes its todos, then shows All", s.deleteList(3) && s.todos.allSatisfy { $0.listID != 3 } && s.place == .smart(.all))
        let one = Store(); one.loadEmpty(); _ = one.addList("Only", colour: .blue)
        check("008 the last list can't be deleted", !one.deleteList(1))
        check("014 search finds title or notes, any case", s.search("PHOTOS").first?.todos.map(\.id) == [8])
        check("015 a list's name and colour change", s.changeList(2, name: "Office", colour: .red) && s.list(2)?.name == "Office")
        return ok
    }
}
