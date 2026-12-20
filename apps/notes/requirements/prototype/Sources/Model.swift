// The prototype's data and rules, apart from the views: no SwiftUI here, so `-selftest` (SelfTest.swift) runs every
// story's rules without a window. The same sample notes are the web UI's tests/spec/fixtures.js, in the API's shapes.
// Nothing is contacted: a save always succeeds unless `-save-failed` says otherwise.
import Foundation
import Observation

struct Folder: Identifiable, Hashable {
    let id: Int
    var name: String
}

struct Note: Identifiable, Hashable {
    let id: Int
    var folder: Int
    var text: String
    var pinned = false
    var edited: Date
    /// When it was deleted; nil while it is in a folder.
    var deleted: Date? = nil
}

/// What the notes list shows: every note, one folder's, or the deleted ones.
enum Place: Hashable {
    case all, folder(Int), deleted
}

/// A list's notes in their groups: Pinned first, then by when they were last edited.
struct NoteGroup: Identifiable {
    let title: String
    let notes: [Note]
    var id: String { title }
}

@Observable
final class Store {
    static let limit = 20_000          // characters a note may hold (story 002)
    static let warnFrom = 19_000       // from here the note says how many are used
    static let folderNameLimit = 60    // characters a folder's name may have (story 005)
    static let keepDeleted: TimeInterval = 30 * 86_400
    static let firstFolder = 1         // Notes: always there, can't be deleted

    var folders: [Folder]
    var notes: [Note]
    /// The place the list shows. nil only on iPhone, at Folders.
    var place: Place? = .all
    /// The open note.
    var selection: Int?
    var query = ""
    /// The notes didn't load (story 009).
    var failed = false
    /// The open note's last save failed (story 009).
    var saveFailed = false
    /// The note deleted last, for Command-Z (story 007).
    var lastDeleted: Note?
    private var nextID = 100
    /// The clock: sample times count back from launch, as the web's fixtures do.
    var now: () -> Date = { Date() }

    init(folders: [Folder] = Sample.folders, notes: [Note] = Sample.notes()) {
        self.folders = folders
        self.notes = notes
    }

    // MARK: Reading

    static func title(_ text: String) -> String {
        let line = text.split(separator: "\n", omittingEmptySubsequences: true)
            .first { !$0.trimmingCharacters(in: .whitespaces).isEmpty }
        guard let line else { return "New Note" }
        return String(line.trimmingCharacters(in: .whitespaces).prefix(120))
    }

    static func preview(_ text: String) -> String {
        let lines = text.split(separator: "\n").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
        return lines.count > 1 ? lines[1] : "No additional text"
    }

    func note(_ id: Int?) -> Note? { notes.first { $0.id == id } }
    func folder(_ id: Int) -> Folder? { folders.first { $0.id == id } }
    func folderName(_ id: Int) -> String { folder(id)?.name ?? "Notes" }

    func title(of place: Place) -> String {
        switch place {
        case .all: "All Notes"
        case .deleted: "Recently Deleted"
        case .folder(let id): folderName(id)
        }
    }

    /// The notes a place holds, newest edit first. Deleted notes older than 30 days are gone.
    func notes(in place: Place) -> [Note] {
        let cutoff = now().addingTimeInterval(-Self.keepDeleted)
        return notes.filter { note in
            switch place {
            case .all: note.deleted == nil
            case .folder(let id): note.deleted == nil && note.folder == id
            case .deleted: (note.deleted ?? .distantPast) > cutoff
            }
        }
        .sorted { $0.edited > $1.edited }
    }

    /// Every note outside Recently Deleted whose text holds every word, in any order, ignoring case (story 003).
    func search(_ query: String) -> [Note] {
        let words = query.lowercased().split(whereSeparator: \.isWhitespace)
        guard !words.isEmpty else { return [] }
        return notes(in: .all).filter { note in
            let text = note.text.lowercased()
            return words.allSatisfy { text.contains($0) }
        }
    }

    /// Pinned, Today, Yesterday, Previous 7 Days, Previous 30 Days, then the month (this year) or the year (story 001).
    func groups(_ list: [Note], pinnedFirst: Bool = true) -> [NoteGroup] {
        var groups: [NoteGroup] = []
        let pinned = pinnedFirst ? list.filter(\.pinned) : []
        if !pinned.isEmpty { groups.append(NoteGroup(title: "Pinned", notes: pinned)) }
        var order: [String] = []
        var byTitle: [String: [Note]] = [:]
        for note in list where !(pinnedFirst && note.pinned) {
            let title = groupTitle(note.edited)
            if byTitle[title] == nil { order.append(title) }
            byTitle[title, default: []].append(note)
        }
        groups += order.map { NoteGroup(title: $0, notes: byTitle[$0]!) }
        return groups
    }

    func groupTitle(_ date: Date) -> String {
        let calendar = Calendar.current, today = calendar.startOfDay(for: now())
        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: date), to: today).day ?? 0
        switch days {
        case ..<1: return "Today"
        case 1: return "Yesterday"
        case 2...7: return "Previous 7 Days"
        case 8...30: return "Previous 30 Days"
        default:
            if calendar.component(.year, from: date) == calendar.component(.year, from: today) {
                return date.formatted(.dateTime.month(.wide))
            }
            return date.formatted(.dateTime.year())
        }
    }

    /// The time as a list shows it: the clock today, Yesterday, the weekday this week, then the date (story 001).
    func listTime(_ date: Date) -> String {
        let calendar = Calendar.current
        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: date), to: calendar.startOfDay(for: now())).day ?? 0
        switch days {
        case ..<1: return date.formatted(date: .omitted, time: .shortened)
        case 1: return "Yesterday"
        case 2...6: return date.formatted(.dateTime.weekday(.wide))
        default: return date.formatted(date: .numeric, time: .omitted)
        }
    }

    func count(_ n: Int) -> String { n == 1 ? "1 Note" : "\(n) Notes" }

    /// How much of the limit a note uses, from 19,000 characters (story 002).
    func usage(_ note: Note) -> String? {
        let n = note.text.count
        guard n >= Self.warnFrom else { return nil }
        let used = "\(n.formatted()) of \(Self.limit.formatted()) characters"
        return n >= Self.limit ? used + ". Text beyond this isn’t kept." : used
    }

    // MARK: Changing

    /// A blank note in the folder shown (Notes when all notes are shown), open. Not offered in Recently Deleted.
    @discardableResult
    func compose() -> Int? {
        if place == .deleted { return nil }
        let folder: Int
        if case .folder(let id) = place { folder = id } else { folder = Self.firstFolder }
        nextID += 1
        notes.append(Note(id: nextID, folder: folder, text: "", edited: now()))
        query = ""
        selection = nextID
        return nextID
    }

    /// Typing: the text up to the limit; the edited time moves only when the text changes.
    func edit(_ id: Int, _ text: String) {
        guard let i = notes.firstIndex(where: { $0.id == id }), notes[i].deleted == nil else { return }
        let kept = String(text.prefix(Self.limit))
        guard kept != notes[i].text else { return }
        notes[i].text = kept
        notes[i].edited = now()
    }

    /// Leaving a note: a blank one is gone for good, never in Recently Deleted.
    func leave(_ id: Int) {
        if let note = note(id), note.deleted == nil, note.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            notes.removeAll { $0.id == id }
        }
    }

    /// Delete: to Recently Deleted, unpinned, asking nothing; a blank note goes for good.
    func delete(_ id: Int) {
        guard let i = notes.firstIndex(where: { $0.id == id }), notes[i].deleted == nil else { return }
        if notes[i].text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            notes.remove(at: i)
        } else {
            lastDeleted = notes[i]
            notes[i].deleted = now()
            notes[i].pinned = false
        }
        if selection == id { selection = nil }
    }

    /// Command-Z after a delete: the note back as it was, pinned or not.
    func undoDelete() {
        guard let before = lastDeleted, let i = notes.firstIndex(where: { $0.id == before.id }) else { return }
        notes[i] = before
        lastDeleted = nil
    }

    /// Recover: back to its folder, or to Notes when its folder has gone. Returns the folder's name.
    @discardableResult
    func recover(_ id: Int) -> String? {
        guard let i = notes.firstIndex(where: { $0.id == id }), notes[i].deleted != nil else { return nil }
        if folder(notes[i].folder) == nil { notes[i].folder = Self.firstFolder }
        notes[i].deleted = nil
        return folderName(notes[i].folder)
    }

    /// Delete forever: only a note already in Recently Deleted.
    func deleteForever(_ id: Int) {
        guard note(id)?.deleted != nil else { return }
        notes.removeAll { $0.id == id }
        if selection == id { selection = nil }
    }

    func togglePin(_ id: Int) {
        guard let i = notes.firstIndex(where: { $0.id == id }), notes[i].deleted == nil else { return }
        notes[i].pinned.toggle()
    }

    func move(_ id: Int, to folder: Int) {
        guard let i = notes.firstIndex(where: { $0.id == id }), notes[i].deleted == nil, self.folder(folder) != nil else { return }
        notes[i].folder = folder
    }

    /// Why a new folder's name can't be used, in Files' words (measured on iOS 18.6); nil when it can.
    func nameProblem(_ raw: String) -> String? {
        let name = raw.trimmingCharacters(in: .whitespaces)
        if name.isEmpty { return "A folder needs a name." }
        if name.count > Self.folderNameLimit { return "A folder’s name can be at most \(Self.folderNameLimit) characters." }
        if ["all notes", "recently deleted"].contains(name.lowercased()) {
            return "The name “\(name)” is already taken. Please choose a different name."
        }
        if let taken = folders.first(where: { $0.name.lowercased() == name.lowercased() }) {
            return "The name “\(taken.name)” is already taken. Please choose a different name."
        }
        return nil
    }

    /// A new folder, shown at once and empty, and opened.
    @discardableResult
    func addFolder(_ raw: String) -> Int? {
        guard nameProblem(raw) == nil else { return nil }
        nextID += 1
        folders.append(Folder(id: nextID, name: raw.trimmingCharacters(in: .whitespaces)))
        place = .folder(nextID)
        return nextID
    }

    /// How many of a folder's notes would wait in Recently Deleted (blank ones go for good).
    func notesWithText(in folder: Int) -> Int {
        notes(in: .folder(folder)).filter { !$0.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }.count
    }

    /// Delete a folder (not Notes): its notes to Recently Deleted, blank ones gone, then All Notes is shown.
    func deleteFolder(_ id: Int) {
        guard id != Self.firstFolder, folder(id) != nil else { return }
        for i in notes.indices.reversed() where notes[i].folder == id && notes[i].deleted == nil {
            if notes[i].text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { notes.remove(at: i) }
            else { notes[i].deleted = now(); notes[i].pinned = false }
        }
        folders.removeAll { $0.id == id }
        place = .all
        if let open = note(selection), open.deleted != nil { selection = nil }
    }
}

/// The sample notes: every story's states (pinned, each date group, long names, near the limit, deleted).
enum Sample {
    static let longFolder = "Receipts, warranties and the manuals for things in the house"   // 60 characters

    static let folders = [
        Folder(id: 1, name: "Notes"),
        Folder(id: 2, name: "Work"),
        Folder(id: 3, name: "Recipes"),
        Folder(id: 4, name: "Ideas"),
        Folder(id: 5, name: longFolder),
    ]

    static let minute: TimeInterval = 60, hour = 3600.0, day = 86_400.0

    /// Meeting notes long enough to be near the 20,000-character limit (19,240 characters).
    static let nearLimit: String = {
        let line = "Agreed to move every app onto the shell before the release, one at a time, each checked against its prototype. "
        var text = "Planning meeting transcript\n"
        while text.count + line.count <= 19_240 { text += line }
        return text + String(repeating: ".", count: 19_240 - text.count)
    }()

    /// Today's notes are minutes old, so they are Today whenever the baselines are captured (bar the first minutes after midnight).
    static func notes(_ now: Date = Date()) -> [Note] {
        func ago(_ seconds: TimeInterval) -> Date { now.addingTimeInterval(-seconds) }
        // Yesterday at 23:00, so a note is in Yesterday at any hour of capture.
        let lateYesterday = Calendar.current.startOfDay(for: now).addingTimeInterval(-hour)
        return [
            Note(id: 1, folder: 1, text: "Shopping\nMilk, eggs, coffee beans\nBatteries for the remote\nWrapping paper", pinned: true, edited: ago(1 * minute)),
            Note(id: 2, folder: 2, text: "Shell rollout\nOne set of elements for every app: nc-app, nc-stack, nc-screen, nc-list.\nThe install configuration is one Vite plugin.", pinned: true, edited: ago(2 * day)),
            Note(id: 3, folder: 1, text: "Christmas cards\nStill to send: Grandma, the neighbours, the team at work.", edited: ago(3 * minute)),
            Note(id: 4, folder: 1, text: "Call the plumber about the boiler", edited: ago(5 * minute)),
            Note(id: 5, folder: 2, text: "Review notes\nMove Chats and Assistants onto the shell elements.\nCheck the bar on iOS 18.", edited: lateYesterday),
            Note(id: 6, folder: 3, text: "Mince pies\n250 g flour, 125 g butter, 1 egg, a jar of mincemeat.\n200 °C for 20 minutes.", edited: ago(3 * day)),
            Note(id: 7, folder: 4, text: "App ideas\nA timer that knows about the oven.\nA shared shopping list.", edited: ago(4 * day)),
            Note(id: 8, folder: 1, text: "A first line that goes on well past the width of any list, so that it has to be cut short with an ellipsis\nAnd a second line that is just as long, and is cut short in the same way where it runs out of room.", edited: ago(5 * day)),
            Note(id: 9, folder: 4, text: "Gift list\nA good torch for Dad, the new Le Guin collection for Sam.", edited: ago(6 * day)),
            Note(id: 10, folder: 2, text: "Deploy checklist\nBuild, seal, upload, wait for the listener.", edited: ago(9 * day)),
            Note(id: 11, folder: 5, text: "Boiler service\nNext one due in March. The engineer’s number is in the folder.", edited: ago(15 * day)),
            Note(id: 12, folder: 3, text: "Mulled wine\nRed wine, orange, cloves, cinnamon, a little sugar. Warm, never boil.", edited: ago(40 * day)),
            Note(id: 13, folder: 1, text: nearLimit, edited: ago(400 * day)),
            Note(id: 20, folder: 2, text: "Old standup notes\nMonday: the bar’s hairline. Tuesday: the search field’s place.", edited: ago(12 * day), deleted: ago(3 * day)),
            Note(id: 21, folder: 1, text: "Parking\nLevel 3, bay 42", edited: ago(2 * day), deleted: ago(day)),
        ]
    }
}
