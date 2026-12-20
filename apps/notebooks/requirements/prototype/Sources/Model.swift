// The notebooks, their notes and the rules the stories set, with no SwiftUI: what a note's tags, links, excerpt and
// backlinks are, how search and Go to Note rank, what a title may be, and what renaming rewrites. `-selftest` runs the
// rules (SelfTest.swift) without a window.
import Foundation
import Observation

struct Notebook: Identifiable, Hashable {
    let id: Int
    var name: String
}

struct Note: Identifiable, Hashable {
    let id: Int
    var notebook: Int
    var title: String
    var body: String
    var updated: Date
    var bookmarked = false
}

/// A place in the open notebook: what the notes column shows.
enum Place: Hashable {
    case all, bookmarked, graph
    case tag(String)

    var title: String {
        switch self {
        case .all: "All Notes"
        case .bookmarked: "Bookmarked"
        case .graph: "Graph"
        case .tag(let tag): "#" + tag
        }
    }
}

/// A question the person must answer before anything changes.
enum Question: Hashable { case deleteNote(Int), deleteNotebook(Int) }

/// A column the person is taken to on iPhone, where one column shows at a time.
enum Reveal: Hashable { case places, notes }

/// Whether what the person wrote is kept (stories/002 and 016).
enum SaveState: Hashable { case saved, saving, failed }

/// A group of notes as the list shows them: Bookmarked first, then by when they changed, as iOS 18 Notes groups.
struct NoteSection: Identifiable {
    let title: String
    let notes: [Note]
    var id: String { title }
}

/// A note that links to another, and the line that mentions it (stories/005).
struct Backlink: Identifiable {
    let note: Note
    let line: String
    var id: Int { note.id }
}

/// A search result: the note and the line that matched, or its excerpt when only the title did (stories/007).
struct SearchHit: Identifiable {
    let note: Note
    let line: String
    let titleMatch: Bool
    var id: Int { note.id }
}

enum Rules {
    static let maxTitle = 120
    static let maxBody = 200_000
    static let warnBody = 190_000
    static let maxNotebookName = 60
    static let maxQuery = 200
    static let forbidden = CharacterSet(charactersIn: "[]|#^")

    // MARK: Tags (stories/006)

    /// The note's tags: `#tag` outside code, headings, link headings and URL fragments; lower-cased; not all digits.
    static func tags(_ body: String) -> [String] {
        var found: [String] = []
        for line in prose(body) {
            let trimmed = line.trimmingCharacters(in: .whitespaces)
            if trimmed.hasPrefix("#") && trimmed.drop(while: { $0 == "#" }).first == " " { continue }   // a heading
            let text = stripInlineCode(stripLinks(line))
            let chars = Array(text)
            var i = 0
            while i < chars.count {
                if chars[i] == "#", i == 0 || chars[i - 1].isWhitespace || chars[i - 1] == "(" {
                    var j = i + 1
                    while j < chars.count, chars[j].isLetter || chars[j].isNumber || "_-/".contains(chars[j]) { j += 1 }
                    let tag = String(chars[(i + 1)..<j]).lowercased()
                    if !tag.isEmpty, !tag.allSatisfy(\.isNumber), !found.contains(tag) { found.append(tag) }
                    i = j
                } else { i += 1 }
            }
        }
        return found
    }

    /// The lines outside fenced code.
    static func prose(_ body: String) -> [String] {
        var inFence = false
        var lines: [String] = []
        for line in body.components(separatedBy: "\n") {
            if line.trimmingCharacters(in: .whitespaces).hasPrefix("```") { inFence.toggle(); continue }
            if !inFence { lines.append(line) }
        }
        return lines
    }

    static func stripInlineCode(_ line: String) -> String {
        line.replacingOccurrences(of: "`[^`]*`", with: " ", options: .regularExpression)
    }

    static func stripLinks(_ line: String) -> String {
        line.replacingOccurrences(of: "\\[\\[[^\\]]*\\]\\]", with: " ", options: .regularExpression)
            .replacingOccurrences(of: "https?://\\S+", with: " ", options: .regularExpression)
    }

    // MARK: Links (stories/004 and 005)

    /// The titles a line links to: `[[Title]]`, `[[Title|shown]]`, `[[Title#Heading]]`, outside inline code.
    static func links(inLine line: String) -> [String] {
        let text = stripInlineCode(line)
        guard let regex = try? NSRegularExpression(pattern: "\\[\\[([^\\]|#]+)(#[^\\]|]*)?(\\|[^\\]]*)?\\]\\]") else { return [] }
        return regex.matches(in: text, range: NSRange(text.startIndex..., in: text)).compactMap {
            Range($0.range(at: 1), in: text).map { String(text[$0]).trimmingCharacters(in: .whitespaces) }
        }
    }

    static func links(_ body: String) -> [String] {
        prose(body).flatMap(links(inLine:))
    }

    static func same(_ a: String, _ b: String) -> Bool {
        a.trimmingCharacters(in: .whitespaces).lowercased() == b.trimmingCharacters(in: .whitespaces).lowercased()
    }

    /// A leading `# Title` that repeats the note's title, with the blank lines around it: the part of the Markdown the
    /// title line stands for while writing, so the title shows once (decisions/004). Empty when the text has none.
    static func head(_ body: String, title: String) -> String {
        let lines = body.components(separatedBy: "\n")
        var n = 0
        while n < lines.count && lines[n].trimmingCharacters(in: .whitespaces).isEmpty { n += 1 }
        guard n < lines.count, same(lines[n], "# " + title) else { return "" }
        n += 1
        while n < lines.count && lines[n].trimmingCharacters(in: .whitespaces).isEmpty { n += 1 }
        return lines[..<n].joined(separator: "\n") + (n < lines.count ? "\n" : "")
    }

    // MARK: Excerpts and times (stories/001)

    /// The first line that isn't a heading, Markdown marks removed, cut at 160 characters; else the first heading.
    static func excerpt(_ body: String) -> String {
        let lines = prose(body).map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
        let line = lines.first { !$0.hasPrefix("#") } ?? lines.first.map { String($0.drop(while: { $0 == "#" })) } ?? ""
        return String(plain(line).prefix(160))
    }

    /// A line without its Markdown marks: list and quote marks, task boxes, emphasis, code ticks, link brackets.
    static func plain(_ line: String) -> String {
        var text = line.trimmingCharacters(in: .whitespaces)
        for pattern in ["^#+\\s*", "^>\\s*", "^[-*+]\\s+\\[[ xX]\\]\\s*", "^[-*+]\\s+", "^\\d+\\.\\s+"] {
            text = text.replacingOccurrences(of: pattern, with: "", options: .regularExpression)
        }
        text = text.replacingOccurrences(of: "\\[\\[([^\\]|]+)\\|([^\\]]+)\\]\\]", with: "$2", options: .regularExpression)
            .replacingOccurrences(of: "\\[\\[([^\\]#|]+)[^\\]]*\\]\\]", with: "$1", options: .regularExpression)
            .replacingOccurrences(of: "\\[([^\\]]+)\\]\\([^)]*\\)", with: "$1", options: .regularExpression)
        for mark in ["**", "__", "~~", "==", "`", "*"] { text = text.replacingOccurrences(of: mark, with: "") }
        return text.trimmingCharacters(in: .whitespaces)
    }

    /// `14:05` today, `Yesterday`, else `9 Jun 2026`.
    static func time(_ date: Date, now: Date) -> String {
        let calendar = Calendar.current
        if calendar.isDate(date, inSameDayAs: now) { return date.formatted(.dateTime.hour(.twoDigits(amPM: .omitted)).minute(.twoDigits)) }
        if let yesterday = calendar.date(byAdding: .day, value: -1, to: now), calendar.isDate(date, inSameDayAs: yesterday) { return "Yesterday" }
        return date.formatted(.dateTime.day().month(.abbreviated).year())
    }

    /// The date a note last changed, as iOS 18 Notes shows it above the text: `20 December 2026 at 09:12`.
    static func edited(_ date: Date) -> String {
        date.formatted(.dateTime.day().month(.wide).year()) + " at " + date.formatted(.dateTime.hour(.twoDigits(amPM: .omitted)).minute(.twoDigits))
    }

    /// iOS 18 Notes' date groups: Today, Yesterday, Previous 7 Days, Previous 30 Days, then each month.
    static func group(_ date: Date, now: Date) -> String {
        let calendar = Calendar.current
        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: date), to: calendar.startOfDay(for: now)).day ?? 0
        switch days {
        case ..<1: return "Today"
        case 1: return "Yesterday"
        case 2...7: return "Previous 7 Days"
        case 8...30: return "Previous 30 Days"
        default: return date.formatted(.dateTime.month(.wide).year())
        }
    }

    static func dayTitle(_ date: Date) -> String {
        let c = Calendar.current.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!)
    }

    // MARK: Titles (stories/010)

    /// Why a title can't be used, or nil.
    static func titleProblem(_ title: String, others: [String]) -> String? {
        let name = title.trimmingCharacters(in: .whitespaces)
        if name.isEmpty { return "A note needs a title." }
        if name.count > maxTitle { return "A title can be at most \(maxTitle) characters." }
        if name.rangeOfCharacter(from: forbidden) != nil { return "A title can’t contain [ ] | # or ^." }
        if let other = others.first(where: { same($0, name) }) { return "Another note is called “\(other)”." }
        return nil
    }

    /// Every link to `old` in `body` rewritten to `new`, keeping its shown text and heading, outside code.
    static func rewrite(_ body: String, from old: String, to new: String) -> String {
        var inFence = false
        let escaped = NSRegularExpression.escapedPattern(for: old.trimmingCharacters(in: .whitespaces))
        let pattern = "\\[\\[\\s*(?i:\(escaped))\\s*((#[^\\]|]*)?(\\|[^\\]]*)?)\\]\\]"
        return body.components(separatedBy: "\n").map { line in
            if line.trimmingCharacters(in: .whitespaces).hasPrefix("```") { inFence.toggle(); return line }
            if inFence { return line }
            // Outside inline code only: split on backticks and rewrite the even parts.
            return line.components(separatedBy: "`").enumerated().map { index, part in
                index % 2 == 1 ? part : part.replacingOccurrences(of: pattern, with: "[[\(new)$1]]", options: .regularExpression)
            }.joined(separator: "`")
        }.joined(separator: "\n")
    }

    // MARK: Notebooks (stories/013)

    static func notebookProblem(_ name: String, others: [String]) -> String? {
        let trimmed = name.trimmingCharacters(in: .whitespaces)
        if trimmed.isEmpty { return "A notebook needs a name." }
        if trimmed.count > maxNotebookName { return "A name can be at most \(maxNotebookName) characters." }
        if let other = others.first(where: { same($0, trimmed) }) { return "There is already a notebook called “\(other)”." }
        return nil
    }

    // MARK: Go to Note (stories/008)

    /// Exact, then prefix, then contains, then the letters in order; at most 8. Blank: the most recent 8.
    static func goto(_ query: String, in notes: [Note]) -> [Note] {
        let q = query.trimmingCharacters(in: .whitespaces).lowercased()
        let recent = notes.sorted { $0.updated > $1.updated }
        if q.isEmpty { return Array(recent.prefix(8)) }
        func score(_ title: String) -> Int? {
            let t = title.lowercased()
            if t == q { return 0 }
            if t.hasPrefix(q) { return 1 }
            if t.contains(q) { return 2 }
            var rest = Substring(t)
            for c in q {
                guard let i = rest.firstIndex(of: c) else { return nil }
                rest = rest[rest.index(after: i)...]
            }
            return 3
        }
        return Array(recent.compactMap { note in score(note.title).map { (note, $0) } }
            .sorted { $0.1 < $1.1 }.map(\.0).prefix(8))
    }

    // MARK: The graph (stories/014)

    /// Each note's place in a unit square, the same every time for the same notes: Fruchterman and Reingold's force
    /// layout, started from a circle in title order, with a pull to the centre so notes nothing links to stay near, and
    /// a fixed number of steps. Places are kept inside the square.
    static func layout(_ notes: [Note], edges: [(Int, Int)]) -> [Int: (x: Double, y: Double)] {
        let ordered = notes.sorted { $0.title.lowercased() < $1.title.lowercased() }
        let n = ordered.count
        guard n > 1 else { return Dictionary(uniqueKeysWithValues: ordered.map { ($0.id, (0.5, 0.5)) }) }
        var pos: [Int: (x: Double, y: Double)] = [:]
        for (i, note) in ordered.enumerated() {
            let a = Double(i) / Double(n) * 2 * .pi
            pos[note.id] = (0.5 + 0.35 * cos(a), 0.5 + 0.35 * sin(a))
        }
        let k = 0.75 / Double(n).squareRoot()
        let steps = 300
        for step in 0..<steps {
            var move: [Int: (x: Double, y: Double)] = Dictionary(uniqueKeysWithValues: ordered.map { ($0.id, (0, 0)) })
            for a in ordered { for b in ordered where a.id != b.id {
                let dx = pos[a.id]!.x - pos[b.id]!.x, dy = pos[a.id]!.y - pos[b.id]!.y
                let d = max((dx * dx + dy * dy).squareRoot(), 0.01)
                let f = k * k / d
                move[a.id]!.x += dx / d * f; move[a.id]!.y += dy / d * f
            } }
            for (a, b) in edges {
                guard let pa = pos[a], let pb = pos[b] else { continue }
                let dx = pa.x - pb.x, dy = pa.y - pb.y
                let d = max((dx * dx + dy * dy).squareRoot(), 0.01)
                let f = d * d / k
                move[a]!.x -= dx / d * f; move[a]!.y -= dy / d * f
                move[b]!.x += dx / d * f; move[b]!.y += dy / d * f
            }
            let t = 0.08 * (1 - Double(step) / Double(steps)) + 0.002
            for note in ordered {
                var m = move[note.id]!
                let p = pos[note.id]!
                m.x += (0.5 - p.x) * 0.6 * k; m.y += (0.5 - p.y) * 0.6 * k   // the pull to the centre
                let d = max((m.x * m.x + m.y * m.y).squareRoot(), 0.0001)
                pos[note.id] = (min(max(p.x + m.x / d * min(d, t), 0), 1), min(max(p.y + m.y / d * min(d, t), 0), 1))
            }
        }
        // Fill the square.
        let xs = pos.values.map(\.x), ys = pos.values.map(\.y)
        let (x0, x1, y0, y1) = (xs.min()!, xs.max()!, ys.min()!, ys.max()!)
        return pos.mapValues { p in
            ((x1 - x0) < 0.001 ? 0.5 : (p.x - x0) / (x1 - x0), (y1 - y0) < 0.001 ? 0.5 : (p.y - y0) / (y1 - y0))
        }
    }
}

@Observable
final class Store {
    var notebooks: [Notebook]
    var notes: [Note]
    /// The open notebook.
    var notebook: Int = 1
    /// The place the notes column shows: nil on iPhone while the places are on top (All Notes is shown for it).
    var place: Place?
    /// The open note.
    var selection: Int?
    var query = ""
    /// Whether the open note is being written (else it is being read).
    var writing = false
    /// A note made just now: its title is offered first.
    var fresh: Int?
    /// A note made just now with its title (today's, a followed link, Go to Note's Make): its text is offered first.
    var ready: Int?
    var save = SaveState.saved
    var failed = false
    /// The open note's text, as the person has it while writing (the store's copy is the saved one), without the leading
    /// `# Title` the title line stands for (draftHead, decisions/004).
    var draft = ""
    /// The leading `# Title` of the open note's Markdown, folded into the title line while writing: kept in the text as
    /// it is stored, not shown twice.
    var draftHead = ""
    /// The title while writing it (stories/010): renamed when committed.
    var draftTitle = ""
    /// An agent changed the open note while the person had unsaved text (stories/016).
    var conflict = false
    /// The open note was deleted elsewhere; its title, while the person decides (stories/016).
    var deletedElsewhere: String?
    /// A question waiting for the person's answer.
    var asking: Question?
    /// Bring a column into view (a launch argument, or a tag chosen from a note on iPhone).
    var reveal: Reveal?
    let now: Date

    init(now: Date = Date()) {
        self.now = now
        let sample = Sample(now: now)
        notebooks = sample.notebooks
        notes = sample.notes
    }

    // MARK: Reading the notebook

    var openNotebook: Notebook { notebooks.first { $0.id == notebook } ?? notebooks[0] }
    var notebookNotes: [Note] { notes.filter { $0.notebook == notebook } }
    func count(_ notebook: Notebook) -> Int { notes.filter { $0.notebook == notebook.id }.count }
    func note(_ id: Int?) -> Note? { id.flatMap { id in notes.first { $0.id == id } } }
    var openNote: Note? { note(selection) }
    /// While a save is failing, a conflict waits for a choice, or text is being rescued from a deleted note, the person
    /// stays with the note, so nothing typed is lost (stories/016).
    var locked: Bool { save == .failed || conflict || deletedElsewhere != nil }

    /// Every tag in the open notebook with how many notes carry it, in name order.
    var tags: [(tag: String, count: Int)] {
        var counts: [String: Int] = [:]
        for note in notebookNotes { for tag in Rules.tags(note.body) { counts[tag, default: 0] += 1 } }
        return counts.map { ($0.key, $0.value) }.sorted { $0.tag < $1.tag }
    }

    func notes(in place: Place) -> [Note] {
        let all = notebookNotes
        let chosen: [Note]
        switch place {
        case .all, .graph: chosen = all
        case .bookmarked: chosen = all.filter(\.bookmarked)
        case .tag(let tag): chosen = all.filter { Rules.tags($0.body).contains(tag) }
        }
        return chosen.sorted { ($0.bookmarked ? 1 : 0, $0.updated) > ($1.bookmarked ? 1 : 0, $1.updated) }
    }

    /// Bookmarked first (except where bookmarks are the place), then iOS 18 Notes' date groups.
    func sections(in place: Place) -> [NoteSection] {
        let list = notes(in: place)
        var sections: [NoteSection] = []
        let bookmarked = place == .bookmarked ? [] : list.filter(\.bookmarked)
        if !bookmarked.isEmpty { sections.append(NoteSection(title: "Bookmarked", notes: bookmarked)) }
        var groups: [(String, [Note])] = []
        for note in list where place == .bookmarked || !note.bookmarked {
            let group = Rules.group(note.updated, now: now)
            if groups.last?.0 == group { groups[groups.count - 1].1.append(note) } else { groups.append((group, [note])) }
        }
        sections += groups.map { NoteSection(title: $0.0, notes: $0.1) }
        return sections
    }

    /// Title matches first, then the most recent; at most 50; plain text, ignoring capitals.
    func search(_ query: String) -> [SearchHit] {
        let q = String(query.prefix(Rules.maxQuery)).trimmingCharacters(in: .whitespaces)
        guard !q.isEmpty else { return [] }
        let hits = notebookNotes.compactMap { note -> SearchHit? in
            let inTitle = note.title.localizedCaseInsensitiveContains(q)
            let line = note.body.components(separatedBy: "\n").first { $0.localizedCaseInsensitiveContains(q) }
            guard inTitle || line != nil else { return nil }
            return SearchHit(note: note, line: line.map(Rules.plain) ?? Rules.excerpt(note.body), titleMatch: inTitle)
        }
        return Array(hits.sorted { ($0.titleMatch ? 1 : 0, $0.note.updated) > ($1.titleMatch ? 1 : 0, $1.note.updated) }.prefix(50))
    }

    /// The note a title names in the open notebook.
    func note(titled title: String) -> Note? { notebookNotes.first { Rules.same($0.title, title) } }

    func backlinks(_ note: Note) -> [Backlink] {
        notebookNotes.filter { $0.id != note.id }.compactMap { other in
            let line = Rules.prose(other.body).first { Rules.links(inLine: $0).contains { Rules.same($0, note.title) } }
            return line.map { Backlink(note: other, line: Rules.plain($0)) }
        }.sorted { $0.note.updated > $1.note.updated }
    }

    /// Each linked pair once, between notes that exist.
    var edges: [(Int, Int)] {
        var pairs = Set<[Int]>()
        for note in notebookNotes {
            for title in Rules.links(note.body) {
                if let target = self.note(titled: title), target.id != note.id { pairs.insert([note.id, target.id].sorted()) }
            }
        }
        return pairs.map { ($0[0], $0[1]) }.sorted { $0 < $1 }
    }

    // MARK: Changing it

    private var nextID: Int { (notes.map(\.id).max() ?? 0) + 1 }

    /// A free title: `Untitled`, then `Untitled 2`, `Untitled 3`.
    func freeTitle(_ base: String = "Untitled") -> String {
        if note(titled: base) == nil { return base }
        var n = 2
        while note(titled: "\(base) \(n)") != nil { n += 1 }
        return "\(base) \(n)"
    }

    /// New Note: made, listed at once (any search cleared), and open ready for its title and text.
    @discardableResult
    func newNote(titled title: String? = nil, body: String = "") -> Note {
        let note = Note(id: nextID, notebook: notebook, title: title ?? freeTitle(), body: body, updated: now)
        notes.append(note)
        query = ""
        if case .tag = place { place = .all }
        if place == .bookmarked || place == .graph || place == nil { place = .all }
        fresh = title == nil ? note.id : nil
        ready = title == nil ? nil : note.id
        open(note.id)
        return note
    }

    /// Open a note: empty ones ready to write, the rest ready to read.
    func open(_ id: Int) {
        guard let note = note(id) else { return }
        selection = id
        beginDraft(note)
        draftTitle = fresh == id ? "" : note.title
        writing = note.body.isEmpty
        save = .saved
    }

    /// The note's Markdown as the writer shows it: a leading `# Title` folded into the title line (decisions/004).
    func beginDraft(_ note: Note) {
        draftHead = Rules.head(note.body, title: note.title)
        draft = String(note.body.dropFirst(draftHead.count))
        draftTitle = note.title
    }

    /// The Markdown as written: the folded heading (naming `title` when given) and the text under it.
    func draftBody(titled title: String? = nil) -> String {
        guard let title, !draftHead.isEmpty else { return draftHead + draft }
        let lines = draftHead.components(separatedBy: "\n")
        let at = lines.firstIndex { !$0.trimmingCharacters(in: .whitespaces).isEmpty } ?? 0
        var renamed = lines
        renamed[at] = "# " + title
        return renamed.joined(separator: "\n") + draft
    }

    /// Today's note: made if missing (ready to write), else opened.
    func openToday() {
        let title = Rules.dayTitle(now)
        place = .all
        if let note = note(titled: title) { open(note.id) } else { newNote(titled: title) }
    }

    func follow(_ title: String) {
        if let note = note(titled: title) { open(note.id) }
        else if title.count <= Rules.maxTitle { newNote(titled: title) }
    }

    func chooseNotebook(_ id: Int) {
        guard !locked else { return }
        notebook = id
        selection = nil
        query = ""
        writing = false
        // On iPhone, with the places on top, they stay there showing the new notebook's places.
        if place != nil { place = .all }
    }

    /// A tag chosen from a note: its notes, with the note still open (the note carries the tag).
    func showTag(_ tag: String) {
        query = ""
        place = .tag(tag)
        reveal = .notes
    }

    func toggleBookmark(_ id: Int) {
        guard let i = notes.firstIndex(where: { $0.id == id }) else { return }
        notes[i].bookmarked.toggle()
    }

    func delete(_ id: Int) {
        notes.removeAll { $0.id == id }
        if selection == id { selection = nil; writing = false }
        if case .tag(let tag) = place, !tags.contains(where: { $0.tag == tag }) { place = .all }
    }

    /// The links in other notes that a rename of `id` would change.
    func linksChanging(_ id: Int) -> Int {
        guard let note = note(id) else { return 0 }
        return notebookNotes.filter { $0.id != id && Rules.links($0.body).contains { Rules.same($0, note.title) } }.count
    }

    func titleProblem(_ title: String, for id: Int) -> String? {
        Rules.titleProblem(title, others: notebookNotes.filter { $0.id != id }.map(\.title))
    }

    /// Rename: unsaved text is kept first, then every link to the note and its own leading `# Old` take the new title
    /// (stories/010), so the title line and the heading it stands for never part (decisions/004).
    func rename(_ id: Int, to title: String) {
        guard let old = note(id)?.title, titleProblem(title, for: id) == nil, !locked else { return }
        let new = title.trimmingCharacters(in: .whitespaces)
        if selection == id, writing, let i = notes.firstIndex(where: { $0.id == id }), draftBody().count <= Rules.maxBody {
            notes[i].body = draftBody()
        }
        for i in notes.indices where notes[i].notebook == notebook {
            notes[i].body = Rules.rewrite(notes[i].body, from: old, to: new)
            if notes[i].id == id {
                notes[i].title = new
                let head = Rules.head(notes[i].body, title: old)
                if !head.isEmpty {
                    let lines = head.components(separatedBy: "\n")
                    let at = lines.firstIndex { !$0.trimmingCharacters(in: .whitespaces).isEmpty } ?? 0
                    var renamed = lines
                    renamed[at] = "# " + new
                    notes[i].body = renamed.joined(separator: "\n") + notes[i].body.dropFirst(head.count)
                }
            }
        }
        if selection == id, let note = note(id) { beginDraft(note) }
    }

    /// Done: the title committed (when it is valid and changed), the text kept, back to reading.
    func finishWriting() {
        guard let id = selection else { return }
        let title = draftTitle.trimmingCharacters(in: .whitespaces)
        if !title.isEmpty, title != note(id)?.title, titleProblem(title, for: id) == nil { rename(id, to: title) }
        if let i = notes.firstIndex(where: { $0.id == id }), draftBody().count <= Rules.maxBody { notes[i].body = draftBody() }
        if let note = note(id) { beginDraft(note) }
        fresh = nil
        writing = false
    }

    func toggleTask(_ id: Int, line index: Int) {
        guard let i = notes.firstIndex(where: { $0.id == id }) else { return }
        var lines = notes[i].body.components(separatedBy: "\n")
        guard lines.indices.contains(index) else { return }
        if lines[index].contains("[ ]") { lines[index] = lines[index].replacingOccurrences(of: "[ ]", with: "[x]") }
        else { lines[index] = lines[index].replacingOccurrences(of: "[x]", with: "[ ]").replacingOccurrences(of: "[X]", with: "[ ]") }
        notes[i].body = lines.joined(separator: "\n")
        beginDraft(notes[i])
    }

    func addNotebook(_ name: String) {
        let notebook = Notebook(id: (notebooks.map(\.id).max() ?? 0) + 1, name: name.trimmingCharacters(in: .whitespaces))
        notebooks.append(notebook)
        chooseNotebook(notebook.id)
    }

    func deleteNotebook(_ id: Int) {
        guard notebooks.count > 1 else { return }
        notebooks.removeAll { $0.id == id }
        notes.removeAll { $0.notebook == id }
        if notebook == id { chooseNotebook(notebooks[0].id) }
    }
}
