import Foundation

extension Store {
    // MARK: Note actions. Each checks it still targets the open note.

    func show(_ message: String, undo: UUID? = nil, pinned: Bool = false) {
        let t = Toast(message: message, undoNoteID: undo, undoPinned: pinned)
        toast = t
        announce(message)
        Task { [weak self] in
            try? await Task.sleep(for: .seconds(5))
            if self?.toast?.id == t.id { self?.toast = nil }
        }
    }

    func togglePin(_ id: UUID) {
        guard id == selected, let i = notes.firstIndex(where: { $0.id == id }), notes[i].deletedAt == nil else { return }
        notes[i].pinned.toggle()
        announce(notes[i].pinned ? "Pinned" : "Unpinned")
    }

    func move(_ id: UUID, to f: Folder) {
        guard id == selected, folder(f.id) != nil,
              let i = notes.firstIndex(where: { $0.id == id }), notes[i].deletedAt == nil else { return }
        notes[i].folderID = f.id
        show("Moved to \(f.name)")
    }

    func delete(_ id: UUID) {
        if isFailed { refuse(); return }
        guard id == selected, !guarded, let i = notes.firstIndex(where: { $0.id == id }) else { return }
        invalidate()
        if let d = drafts[id] {
            if failNextSave { fail(id); return }
            commit(id, d)
        }
        let wasPinned = notes[i].pinned
        selected = nil
        phonePath = [.list]
        if notes[i].isBlank { reviewHeld(id); notes.remove(at: i); return }
        notes[i].pinned = false
        notes[i].deletedAt = Clock.now
        show("Note deleted", undo: id, pinned: wasPinned)
    }

    private func restore(at index: Int) -> Folder {
        let destination = folder(notes[index].folderID) ?? firstFolder
        notes[index].folderID = destination.id
        notes[index].deletedAt = nil
        return destination
    }

    func undoDelete() {
        guard ready, let t = toast, let id = t.undoNoteID,
              let i = notes.firstIndex(where: { $0.id == id }), notes[i].deletedAt != nil else { return }
        let destination = restore(at: i)
        notes[i].pinned = t.undoPinned
        toast = nil
        announce("Note restored to \(destination.name)")
    }

    func recover(_ id: UUID) {
        guard id == selected, let i = notes.firstIndex(where: { $0.id == id }), notes[i].deletedAt != nil else { return }
        let destination = restore(at: i)
        selected = nil
        phonePath = [.list]
        show("Recovered to \(destination.name)")
    }

    /// Confirms against the id captured when the alert opened.
    func deleteForever(_ id: UUID) {
        pendingForever = nil
        guard selected == id, note(id)?.deletedAt != nil else { return }
        notes.removeAll { $0.id == id }
        selected = nil
        phonePath = [.list]
        announce("Note deleted forever")
    }

    func folderError(_ name: String) -> String? {
        let n = name.trimmingCharacters(in: .whitespaces)
        if n.isEmpty { return nil }
        if n.count > 60 { return "A folder name can be 60 characters at most." }
        if ["all notes", "recently deleted"].contains(n.lowercased()) || folders.contains(where: { $0.name.lowercased() == n.lowercased() }) {
            return "There is already a folder called “\(n)”."
        }
        return nil
    }

    func addFolder(_ name: String) {
        let n = name.trimmingCharacters(in: .whitespaces)
        guard ready, !n.isEmpty, folderError(n) == nil, !guarded, leaveCurrent() else { return }
        let f = Folder(id: UUID(), name: n)
        folders.append(f)
        showNewFolder = false
        choose(.folder(f.id))
        announce("Folder \(n) added")
    }

    func notesWithText(in f: UUID) -> Int { notes.filter { $0.folderID == f && $0.deletedAt == nil && !$0.isBlank }.count }

    func deleteFolder(_ id: UUID) {
        pendingFolderDelete = nil
        guard id != firstFolder.id, folder(id) != nil, leaveCurrent() else { return }
        notes.removeAll { $0.folderID == id && $0.deletedAt == nil && $0.isBlank }
        for i in notes.indices where notes[i].folderID == id && notes[i].deletedAt == nil {
            notes[i].deletedAt = Clock.now; notes[i].pinned = false
        }
        folders.removeAll { $0.id == id }
        place = .all; selected = nil; phonePath = [.list]
        announce("Folder deleted. Its notes are in Recently Deleted.")
    }

    func retryLoad() {
        load = .loading
        Task {
            try? await Task.sleep(for: .milliseconds(500))
            let (f, n) = Fixture.sample()
            folders = f; notes = n; load = .ready; phonePath = [.list]
        }
    }
}
