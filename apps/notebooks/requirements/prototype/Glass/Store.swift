import SwiftUI

/// All fixture state and the save, tick, conflict and load simulations.
@MainActor @Observable
final class Store {
    var notes: [Note]
    var load: LoadState
    var filter: Filter = .all
    var query = ""
    var selected: UUID?
    var pane: Pane = .library
    var mode: Mode = .read
    private(set) var draft = ""
    var saveState: SaveState = .saved
    var theirs: String?
    var message: String?
    var messageIsError = false
    var toast: String?
    var libraryOpen = false
    var detailVisible = false
    var failNextSave = false
    var failNextTick = false
    var pendingTick: Int?
    var searchPending = false

    let installed: Bool
    let slowTick: Bool
    @ObservationIgnored private var saveToken = 0
    @ObservationIgnored private var tickToken = 0
    @ObservationIgnored private var loadToken = 0
    private(set) var attempts = 0
    @ObservationIgnored private var toastToken = 0

    init(args: [String]) {
        installed = args.contains("-installed")
        slowTick = args.contains("-slowTick")
        notes = args.contains("-empty") ? [] : Fixtures.notes()
        load = args.contains("-failed") ? .failed : .loaded
        if let n = notes.first { selected = n.id; draft = n.body }
        if notes.isEmpty { pane = .list }
        if args.contains("-note"), selected != nil { pane = .note }
    }

    // MARK: Derived

    var index: Int? { notes.firstIndex { $0.id == selected } }
    var current: Note? { index.map { notes[$0] } }
    var dirty: Bool { current.map { $0.body != draft } ?? false }
    static let limit = 200_000
    var overLimit: Bool { draft.count > Store.limit }
    var locked: Bool { theirs != nil || saveState == .failed || overLimit }
    @ObservationIgnored var keepVisible: UUID?   // Unstarred note stays in Bookmarked until you move on.

    func inFilter(_ n: Note, _ f: Filter) -> Bool {
        switch f {
        case .all: return true
        case .bookmarked: return n.bookmarked || n.id == keepVisible
        case .tag(let t): return Markdown.tags(n.body).contains(t)
        }
    }

    private var lockReason: String {
        let t = current?.title ?? "This note"
        if theirs != nil { return "“\(t)” changed somewhere else. Choose Keep Mine or Use Theirs first." }
        if overLimit { return "“\(t)” is \(draft.count - Store.limit) characters over the \(Store.limit.formatted()) limit. Shorten it to save." }
        return "“\(t)” hasn’t saved. Stay here and keep typing to try again."
    }

    var visible: [Note] {
        let q = query.trimmingCharacters(in: .whitespaces).lowercased()
        return notes.filter { !q.isEmpty || inFilter($0, filter) }
            .filter { q.isEmpty || $0.title.lowercased().contains(q) || $0.body.lowercased().contains(q) }
            .sorted { $0.bookmarked != $1.bookmarked ? $0.bookmarked : $0.rank > $1.rank }
    }

    var tagCounts: [(String, Int)] {
        Dictionary(grouping: notes.flatMap { Markdown.tags($0.body) }) { $0 }
            .map { ($0.key, $0.value.count) }.sorted { $0.0 < $1.0 }
    }

    var filterTitle: String {
        switch filter {
        case .all: return "Studio"
        case .bookmarked: return "Bookmarked"
        case .tag(let t): return "#" + t
        }
    }

    func note(titled t: String) -> Note? { notes.first { $0.title.lowercased() == t.lowercased() } }

    func backlinks(_ n: Note) -> [(Note, String)] {
        notes.filter { $0.id != n.id && Markdown.links($0.body).contains { $0.lowercased() == n.title.lowercased() } }
            .sorted { $0.rank > $1.rank }
            .map { ($0, Markdown.snippet($0.body, to: n.title)) }
    }

    // MARK: Navigation (every exit passes the guard)

    @discardableResult
    func leave(_ action: () -> Void) -> Bool {
        if current != nil, !flushNow() {
            say(lockReason, error: true)
            return false
        }
        action()
        return true
    }

    func open(_ id: UUID) {
        if id == selected { pane = .note; return }
        leave {
            guard let next = notes.first(where: { $0.id == id }) else { return }
            keepVisible = nil
            if query.isEmpty && !inFilter(next, filter) { filter = .all }
            select(id)
            mode = current?.body.isEmpty == true ? .write : .read
            pane = .note
        }
    }

    func follow(_ title: String) {
        guard let n = note(titled: title) else { leave { create(title) }; return }   // A missing note is a link to be made.
        if !inFilter(n, filter) || !query.isEmpty {
            guard leave({ filter = .all; query = "" }) else { return }
        }
        open(n.id)
    }

    func choose(_ f: Filter) {
        leave {
            keepVisible = nil; filter = f; query = ""; pane = .list; libraryOpen = false
            if let n = current, !inFilter(n, f) { select(nil) }
        }
    }

    func back() {
        switch pane {
        case .note: leave { keepVisible = nil; pane = .list }
        case .list: pane = .library
        case .library: break
        }
    }

    func requestSearch() {
        guard load == .loaded else { return }
        leave {
            libraryOpen = false
            pane = .list
            searchPending = true
        }
    }

    func compose() {
        leave {
            var t = "Untitled", k = 2
            while note(titled: t) != nil { t = "Untitled \(k)"; k += 1 }
            create(t)
        }
    }

    private func create(_ title: String) {
        let n = Note(title: title, body: "", changed: "Just now", stamp: "Now", symbol: "doc", hue: 0, rank: topRank + 1)
        notes.append(n)
        filter = .all
        query = ""
        select(n.id); mode = .write; pane = .note
    }

    private func select(_ id: UUID?) {
        selected = id
        draft = notes.first { $0.id == id }?.body ?? ""
        saveState = .saved; message = nil; pendingTick = nil; theirs = nil
        toast = nil; failNextSave = false; failNextTick = false
        tickToken += 1; saveToken += 1
    }

    /// Read only after the draft is safely written; otherwise stay in Write and say why.
    func setMode(_ m: Mode) {
        guard current != nil, m != mode else { return }
        if m == .read, !flushNow() { say(lockReason, error: true); return }
        mode = m
    }
    func toggleMode() { setMode(mode == .read ? .write : .read) }

    func handle(_ url: URL) {
        guard let v = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems?.first?.value else { return }
        if url.scheme == "note" { follow(v) } else { choose(.tag(v)) }
    }

    func toggleBookmark() {
        guard let i = index else { return }
        notes[i].bookmarked.toggle()
        keepVisible = notes[i].bookmarked ? nil : notes[i].id
        flash(notes[i].bookmarked ? "Bookmarked “\(notes[i].title)”" : "Removed bookmark")
    }

    // MARK: Autosave (0.8 s after typing stops)

    private var topRank: Int { notes.map(\.rank).max() ?? 0 }

    private func write(_ i: Int) {
        notes[i].body = draft; notes[i].changed = "Just now"; notes[i].stamp = "Now"
        notes[i].rank = topRank + 1; saveState = .saved
    }

    /// `target` is the note the editor was showing; a late keystroke for another note is dropped.
    func type(_ text: String, for target: UUID? = nil) {
        if let target, target != selected { return }
        draft = text                                  // Never truncated.
        guard theirs == nil else { return }           // Paused while a choice is waiting.
        saveToken += 1
        if overLimit { saveState = .failed; say(lockReason, error: true); return }
        if saveState == .failed { message = nil }
        guard dirty else { saveState = .saved; return }
        saveState = .pending
        let t = saveToken, id = selected
        Task {
            try? await Task.sleep(for: .milliseconds(800))
            await commit(t, id)
        }
    }

    private func commit(_ t: Int, _ id: UUID?) async {
        guard t == saveToken, id == selected, theirs == nil, !overLimit, index != nil else { return }
        saveState = .saving
        try? await Task.sleep(for: .milliseconds(450))
        guard t == saveToken, id == selected, theirs == nil, let i = index else { return }
        if consumeSaveFailure(i) { return }
        write(i)
    }

    /// Commits a pending draft at once (leaving, Read, backgrounding, ⌘S).
    /// Returns false when the note must not be left.
    @discardableResult
    func flushNow() -> Bool {
        guard let i = index else { return true }
        if theirs != nil || overLimit || saveState == .failed { return false }
        guard notes[i].body != draft else { return true }
        saveToken += 1
        if consumeSaveFailure(i) { return false }
        write(i); message = nil
        return true
    }

    private func consumeSaveFailure(_ i: Int) -> Bool {
        guard failNextSave else { return false }
        failNextSave = false
        saveState = .failed
        say("Couldn’t save “\(notes[i].title)”. VOS did not answer. Your text is kept here. Type to try again.", error: true)
        return true
    }

    // MARK: Outside change and conflict

    func outsideChange(stage: Bool) {
        guard let i = index, theirs == nil, saveState != .failed else { return }
        if stage && !dirty { draft = Markdown.insert("My unsaved line: check owners with Sam.", into: draft) }
        let incoming = Markdown.insert("Agent update: owners confirmed for Friday.", into: notes[i].body)
        if dirty {
            saveToken += 1; theirs = incoming; saveState = .pending; mode = .write
            say("“\(notes[i].title)” changed somewhere else. Autosave is paused and your text is kept.", error: false)
        } else {
            notes[i].body = incoming; notes[i].changed = "Just now"; draft = incoming; saveState = .saved
            flash("“\(notes[i].title)” was updated somewhere else")
        }
    }

    func keepMine() {
        guard theirs != nil else { return }
        guard !overLimit else { say("Shorten this draft to \(Store.limit.formatted()) characters before keeping it.", error: true); return }
        theirs = nil; message = nil; saveState = .pending; saveToken += 1
        let t = saveToken, id = selected
        Task { await commit(t, id) }
    }

    func useTheirs() {
        guard let i = index, let th = theirs else { return }
        notes[i].body = th; notes[i].changed = "Just now"; draft = th
        theirs = nil; message = nil; saveState = .saved; saveToken += 1
    }

    // MARK: Ticks

    func tick(line: Int) {
        guard theirs == nil, saveState != .failed, pendingTick == nil, let id = selected,
              let after = Markdown.toggle(draft, line: line) else { return }
        let before = draft
        tickToken += 1
        let t = tickToken
        pendingTick = line
        Task {
            try? await Task.sleep(for: .milliseconds(slowTick ? 2500 : 500))
            guard t == tickToken, id == selected else { return }   // Stale: another note is open.
            pendingTick = nil
            guard draft == before, theirs == nil, let i = index else {
                say("The note changed before the tick finished, so nothing was changed.", error: true); return
            }
            if failNextTick {
                failNextTick = false
                say("Couldn’t tick that task. VOS did not answer, so nothing changed.", error: true); return
            }
            message = nil
            let wasClean = notes[i].body == before
            if wasClean { draft = after; write(i) } else { type(after) }
        }
    }

    // MARK: Loading and messages

    func retry() {
        guard load == .failed else { return }        // One request at a time.
        attempts += 1; load = .loading; loadToken += 1
        let t = loadToken
        Task {
            try? await Task.sleep(for: .seconds(2))
            guard t == loadToken, load == .loading else { return }
            load = .loaded
        }
    }

    func cancelLoad() { loadToken += 1; load = .failed }

    func say(_ s: String, error: Bool) { message = s; messageIsError = error }

    func flash(_ s: String) {
        toast = s; toastToken += 1
        let t = toastToken
        Task {
            try? await Task.sleep(for: .seconds(2))
            if t == toastToken { toast = nil }
        }
    }
}
