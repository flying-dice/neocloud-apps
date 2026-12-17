import Foundation
import Observation

enum LoadState: Equatable { case loading, failed(String), loaded }
enum Library: Hashable { case all, tag(String) }

/// A write names its target by stable IDs and the saved revision the editor opened on.
/// Each attempt has a fresh token; a token settles on its first terminal reply.
struct SaveRequest: Hashable {
    let token: UUID
    let skillID: UUID
    let fileID: UUID
    let baseRevision: Int
    let text: String
}

enum SaveResult: Equatable { case saved, refused(String), ignored }

@Observable @MainActor
final class Store {
    var state: LoadState = .loading
    var skills: [Skill] = []
    var library: Library = .all
    var query = ""
    var selectedSkillID: UUID?
    var selectedFileID: UUID?
    var toast: String?
    /// Fixture: refuse the next N saves (default 1 → deterministic first refusal).
    var refusalsRemaining = 1
    // Count every invocation before deduplication so a repeated tap cannot hide behind a stale reply.
    private(set) var sendAttempts = 0
    private var inFlight: Set<UUID> = []
    private(set) var settled: Set<UUID> = []

    init(fixture: Fixture) {
        switch fixture {
        case .loading: state = .loading
        case .failed: state = .failed("The skills host didn\u{2019}t answer. Check the connection, then try again.")
        case .empty: state = .loaded
        default: skills = Fixtures.skills; state = .loaded
        }
        if fixture == .reader { selectedSkillID = skills.first(where: { $0.name == "release-check" })?.id }
    }

    func retryLoad() { skills = Fixtures.skills; state = .loaded }

    // MARK: Library
    var tagCounts: [(tag: String, count: Int)] {
        var c: [String: Int] = [:]
        for s in skills { for t in s.tags { c[t, default: 0] += 1 } }
        return c.keys.sorted().map { ($0, c[$0]!) }
    }
    var libraryTitle: String { if case .tag(let t) = library { return t }; return "All Skills" }
    var visible: [Skill] {
        let q = query.trimmingCharacters(in: .whitespaces).lowercased()
        return skills.filter { s in
            if case .tag(let t) = library, !s.tags.contains(t) { return false }
            return q.isEmpty || s.name.lowercased().contains(q) || s.description.lowercased().contains(q)
        }.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }
    func choose(_ lib: Library) { library = lib; reconcile() }
    /// Keeps the library and the open skill consistent after any change.
    func reconcile() {
        if case .tag(let t) = library, !skills.contains(where: { $0.tags.contains(t) }) { library = .all }
        if let s = selected, case .tag(let t) = library, !s.tags.contains(t) { select(nil) }
        if selectedSkillID != nil, selected == nil { select(nil) }
    }

    // MARK: Selection
    var selected: Skill? { skills.first { $0.id == selectedSkillID } }
    var selectedFile: SkillFile? {
        guard let s = selected else { return nil }
        return s.files.first { $0.id == selectedFileID } ?? s.main
    }
    func select(_ id: UUID?) { selectedSkillID = id; selectedFileID = nil }
    func file(_ skillID: UUID, _ fileID: UUID) -> SkillFile? {
        skills.first { $0.id == skillID }?.files.first { $0.id == fileID }
    }
    private func index(_ id: UUID) -> Int? { skills.firstIndex { $0.id == id } }

    // MARK: Writes
    func addSkill(name: String, description: String) -> UUID {
        var text = "---\nname: \(name)\n"
        if !description.isEmpty { text += "description: \(FrontMatter.quoted(description))\n" }
        text += "---\n\n# \(name)\n"
        let s = Skill(id: UUID(), name: name, files: [SkillFile(id: UUID(), path: "SKILL.md", text: text, revision: 1)])
        skills.append(s)
        query = ""; library = .all
        select(s.id)
        return s.id
    }
    func addFile(skillID: UUID, path: String) -> UUID? {
        guard let i = index(skillID) else { return nil }
        let f = SkillFile(id: UUID(), path: path, text: "", revision: 1)
        skills[i].files.append(f)
        if selectedSkillID == skillID { selectedFileID = f.id }
        return f.id
    }
    @discardableResult
    func deleteFile(skillID: UUID, fileID: UUID) -> Bool {
        guard let i = index(skillID), let f = skills[i].files.firstIndex(where: { $0.id == fileID }),
              !skills[i].files[f].isMain else { return false }
        let path = skills[i].files[f].path
        skills[i].files.remove(at: f)
        if selectedFileID == fileID { selectedFileID = nil }
        announce("Deleted \(path) from \(skills[i].name).")
        return true
    }
    @discardableResult
    func deleteSkill(id: UUID) -> Bool {
        guard let i = index(id) else { return false }
        let name = skills.remove(at: i).name
        if selectedSkillID == id { select(nil) }
        reconcile()
        announce("Deleted \(name).")
        return true
    }

    /// Simulated host round trip.
    func send(_ r: SaveRequest) async -> SaveResult {
        sendAttempts += 1
        guard !inFlight.contains(r.token), !settled.contains(r.token) else { return .ignored }
        inFlight.insert(r.token)
        try? await Task.sleep(for: .milliseconds(350))
        inFlight.remove(r.token)
        guard !settled.contains(r.token) else { return .ignored }   // a reply landed during the wait
        if refusalsRemaining > 0 {
            refusalsRemaining -= 1
            settled.insert(r.token)
            return .refused("Save refused: the host is busy. Your text is kept.")
        }
        return apply(r)
    }

    /// Settles the token on any terminal reply; writes only to the exact ID and base revision.
    func apply(_ r: SaveRequest) -> SaveResult {
        guard !settled.contains(r.token) else { return .ignored }
        settled.insert(r.token)
        guard let i = index(r.skillID) else { return .refused("There is no such skill.") }
        guard let f = skills[i].files.firstIndex(where: { $0.id == r.fileID }) else { return .refused("That file was removed.") }
        if let e = Rules.textError(r.text, isMain: skills[i].files[f].isMain) { return .refused(e) }
        guard skills[i].files[f].revision == r.baseRevision else {
            return .refused("The file changed since you opened it. Your text is kept.")
        }
        skills[i].files[f].text = r.text
        skills[i].files[f].revision += 1
        reconcile()
        announce("Saved \(skills[i].files[f].path).")
        return .saved
    }

    func announce(_ s: String) { toast = s }
}
