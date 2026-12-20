import SwiftUI
import Observation

@MainActor @Observable
final class Store {
    var folders: [Folder] = []
    var notes: [Note] = []
    var load: LoadState = .ready
    var place: Place = .all
    var selected: UUID?
    var phonePath: [Route] = []
    var search = ""
    var drafts: [UUID: String] = [:]
    var save: SaveState = .idle
    var toast: Toast?
    var searchToken = 0
    var focusToken = 0
    var drawerOpen = false
    var pendingForever: UUID?
    var pendingFolderDelete: UUID?
    var showNewFolder = false
    var failNextSave = false
    var savedRetry: UUID?
    var slowSaves = false
    /// Agent additions that arrived while the note had unsaved text.
    var heldAgentText: [UUID: String] = [:]

    /// One-shot requests, consumed by the view that acts on them.
    @ObservationIgnored var pendingFocusNote: UUID?
    @ObservationIgnored var pendingSearchFocus = false
    /// Editor state retained across remounts.
    @ObservationIgnored var undoTyping: (() -> Void)?
    @ObservationIgnored var focusedNote: UUID?
    @ObservationIgnored var selections: [UUID: NSRange] = [:]
    @ObservationIgnored private var saveGeneration = 0
    @ObservationIgnored private var debounce: Task<Void, Never>?
    /// Taps that land where Try Saving Again was are ignored briefly.
    @ObservationIgnored private var guardUntil = Date.distantPast

    var firstFolder: Folder { folders[0] }
    var ready: Bool { load == .ready }
    var isFailed: Bool { switch save { case .failed, .retrying: true; default: false } }
    var guarded: Bool { Date() < guardUntil }

    func note(_ id: UUID?) -> Note? { notes.first { $0.id == id } }
    func folder(_ id: UUID) -> Folder? { folders.first { $0.id == id } }
    func text(for id: UUID) -> String { drafts[id] ?? note(id)?.text ?? "" }

    var placeTitle: String {
        switch place {
        case .all: "All Notes"
        case .deleted: "Recently Deleted"
        case .folder(let id): folder(id)?.name ?? "Notes"
        }
    }

    func count(_ p: Place) -> Int { notes.filter { matches($0, p) && !$0.isBlank }.count }

    func matches(_ n: Note, _ p: Place) -> Bool {
        switch p {
        case .all: n.deletedAt == nil
        case .deleted: n.deletedAt != nil
        case .folder(let id): n.deletedAt == nil && n.folderID == id
        }
    }

    var visible: [Note] {
        let words = search.lowercased().split(whereSeparator: \.isWhitespace)
        if !words.isEmpty {
            return notes.filter { n in n.deletedAt == nil && words.allSatisfy { text(for: n.id).lowercased().contains($0) } }
                .sorted { $0.edited > $1.edited }
        }
        return notes.filter { matches($0, place) }.sorted { $0.edited > $1.edited }
    }

    @ObservationIgnored var observeAnnouncement: ((String) -> Void)?
    func announce(_ s: String) {
        observeAnnouncement?(s)
        AccessibilityNotification.Announcement(s).post()
    }

    func refuse() { announce("Your note isn’t saved yet. Try Saving Again first.") }

    func fail(_ id: UUID) {
        failNextSave = false
        save = .failed(id)
        announce("Couldn’t save. Your text is still here.")
    }

    /// Drops any queued or in-flight save so it cannot land later.
    func invalidate() {
        savedRetry = nil
        debounce?.cancel()
        saveGeneration += 1
        if save == .saving { save = .idle }
    }

    // MARK: Navigation, refused while a save has failed

    @discardableResult func leaveCurrent() -> Bool {
        if isFailed { refuse(); return false }
        if let id = selected {
            invalidate()
            if let d = drafts[id] {
                if failNextSave { fail(id); return false }
                commit(id, d)
            }
            if let n = note(id), n.isBlank, n.deletedAt == nil {
                reviewHeld(id)
                notes.removeAll { $0.id == id }
                selected = nil
            }
        }
        pendingForever = nil
        pendingFolderDelete = nil
        return true
    }

    func choose(_ p: Place) {
        guard ready, !guarded, leaveCurrent() else { return }
        place = p; search = ""; selected = nil; drawerOpen = false
        phonePath = [.list]
    }

    func open(_ id: UUID) {
        guard ready, !guarded, note(id) != nil else { return }
        if id == selected { phonePath = [.list, .note(id)]; return }
        guard leaveCurrent() else { return }
        selected = id
        phonePath = [.list, .note(id)]
    }

    func compose() {
        guard ready, place != .deleted, !guarded, leaveCurrent() else { return }
        drawerOpen = false
        let folderID: UUID = if case .folder(let f) = place { f } else { firstFolder.id }
        let n = Note(id: UUID(), text: "", folderID: folderID, edited: Clock.now)
        notes.append(n)
        search = ""; selected = n.id
        pendingFocusNote = n.id
        focusToken += 1
        phonePath = [.list, .note(n.id)]
    }

    func requestSearch() {
        guard ready, leaveCurrent() else { return }
        if place == .deleted { place = .all; selected = nil }
        drawerOpen = false
        if phonePath != [.list] { phonePath = [.list] }
        pendingSearchFocus = true
        searchToken += 1
    }

    // MARK: Saving (simulated, async, stale-guarded)

    func edit(_ id: UUID, _ text: String) {
        guard id == selected else { return }
        drafts[id] = text
        if case .failed = save { return }
        let retrying = save == .retrying(id)
        invalidate()
        let gen = saveGeneration
        debounce = Task { [weak self] in
            try? await Task.sleep(for: .milliseconds(600))
            guard !Task.isCancelled else { return }
            await self?.persist(id, gen: gen, retrying: retrying)
        }
    }

    func retry(_ id: UUID) {
        guard save == .failed(id), !guarded else { return }
        guardUntil = Date().addingTimeInterval(0.6)
        invalidate()
        save = .retrying(id)
        let gen = saveGeneration
        Task { await persist(id, gen: gen, retrying: true) }
    }

    func flushOnInactive() {
        pendingForever = nil
        pendingFolderDelete = nil
        guard let id = selected, drafts[id] != nil, !isFailed else { return }
        invalidate()
        let gen = saveGeneration
        Task { await persist(id, gen: gen) }
    }

    private func persist(_ id: UUID, gen: Int, retrying: Bool = false) async {
        guard gen == saveGeneration, let draft = drafts[id] else {
            if retrying, gen == saveGeneration { save = .idle }
            return
        }
        if !retrying { save = .saving }
        try? await Task.sleep(for: .milliseconds(slowSaves ? 2500 : 250))
        // Stale: a newer edit, a switch or a delete happened meanwhile.
        guard gen == saveGeneration, selected == id, note(id) != nil else { return }
        if failNextSave { fail(id); return }
        commit(id, draft)
        save = .idle
        if retrying {
            announce("Saved")
            savedRetry = id
            try? await Task.sleep(for: .milliseconds(1600))
            if gen == saveGeneration { savedRetry = nil }
        }
    }

    func commit(_ id: UUID, _ draft: String) {
        if let i = notes.firstIndex(where: { $0.id == id }), notes[i].text != draft {
            notes[i].text = draft
            notes[i].edited = Clock.now
        }
        if drafts[id] == draft { drafts[id] = nil }
    }

    /// Simulated agent append. Unsaved typing is never replaced and the
    /// addition is never lost. It is held for review instead.
    func externalAppend() {
        guard ready, let id = selected,
              let i = notes.firstIndex(where: { $0.id == id }), notes[i].deletedAt == nil else { return }
        let line = "Added by an agent at \(Clock.now.formatted(date: .omitted, time: .shortened))"
        if drafts[id] != nil || isFailed || notes[i].text.count + line.count + 1 > 20_000 {
            heldAgentText[id, default: ""] += line + "\n"
            announce("An agent added to this note. Your text is kept.")
            return
        }
        notes[i].text += (notes[i].text.hasSuffix("\n") ? "" : "\n") + line
        notes[i].edited = Clock.now
        show("An agent added to “\(notes[i].title)”.")
    }

    func reviewHeld(_ id: UUID) {
        guard let t = heldAgentText.removeValue(forKey: id), let n = note(id) else { return }
        notes.append(Note(id: UUID(), text: "Agent addition to \(n.title)\n" + t, folderID: n.folderID, edited: Clock.now))
        show("Agent addition kept as a separate note")
    }

    func externalCreate() {
        guard ready else { return }
        notes.append(Note(id: UUID(), text: "Agent summary\nThree notes mention the launch.", folderID: firstFolder.id, edited: Clock.now))
        show("An agent created “Agent summary”.")
    }

}
