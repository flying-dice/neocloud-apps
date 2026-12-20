// The model: skills, their files and front matter, the rules a name, path or text must meet, and the store that holds
// them. No SwiftUI here, so `-selftest` can check every story's rules without a window.
import Foundation
import Observation

/// One file of a skill. SKILL.md is the skill's instructions; every other file is something it refers to.
struct SkillFile: Identifiable, Hashable {
    let id: Int
    var path: String
    var text: String
    var isMain: Bool { path == "SKILL.md" }
    var isMarkdown: Bool { path.lowercased().hasSuffix(".md") }
    var lines: Int { text.isEmpty ? 0 : text.components(separatedBy: "\n").count - (text.hasSuffix("\n") ? 1 : 0) }
    /// What a file row says it holds: its kind and size (Files lists a document's kind and size under its name).
    var summary: String {
        let kind = isMain ? "Instructions" : isMarkdown ? "Markdown" : "Text"
        return "\(kind) · \(lines == 1 ? "1 line" : "\(lines) lines")"
    }
}

struct Skill: Identifiable, Hashable {
    let id: Int
    var name: String
    var files: [SkillFile]

    var main: SkillFile { files.first(where: \.isMain)! }
    /// SKILL.md first, then the rest by path.
    var ordered: [SkillFile] { [main] + files.filter { !$0.isMain }.sorted { $0.path.localizedStandardCompare($1.path) == .orderedAscending } }
    var frontMatter: FrontMatter { FrontMatter.parse(main.text) }
    var description: String { frontMatter.fields["description"] ?? "" }
    var version: String? { frontMatter.fields["version"] }
    var tags: [String] { frontMatter.tags }
    /// Front matter beyond name, description and tags (version first), as the skill's details show it.
    var details: [(key: String, value: String)] {
        let fields = frontMatter.fields.filter { !["name", "description"].contains($0.key) }
        return fields.keys.sorted { a, b in a == "version" ? true : b == "version" ? false : a < b }.map { ($0, fields[$0]!) }
    }
}

/// A SKILL.md's front matter: the lines between two `---` at its top.
struct FrontMatter {
    var present = false
    var fields: [String: String] = [:]
    var tags: [String] = []
    /// The text after the front matter: what Preview renders.
    var body = ""

    static func parse(_ text: String) -> FrontMatter {
        var result = FrontMatter(body: text)
        let lines = text.components(separatedBy: "\n")
        guard lines.first?.trimmingCharacters(in: .whitespaces) == "---",
              let end = lines.dropFirst().firstIndex(where: { $0.trimmingCharacters(in: .whitespaces) == "---" })
        else { return result }
        result.present = true
        result.body = lines[(end + 1)...].joined(separator: "\n").trimmingCharacters(in: .newlines)
        var key: String?
        for raw in lines[1..<end] {
            let line = raw.trimmingCharacters(in: .whitespaces)
            if line.hasPrefix("- "), key == "tags" { result.tags.append(bare(String(line.dropFirst(2)))); continue }
            guard let colon = line.firstIndex(of: ":") else { continue }
            let k = String(line[..<colon]).lowercased()
            let v = String(line[line.index(after: colon)...]).trimmingCharacters(in: .whitespaces)
            key = k
            if k == "tags" {
                // A flow list ([a, b]), a comma-separated line, or a block list on the lines that follow.
                result.tags += v.trimmingCharacters(in: CharacterSet(charactersIn: "[]")).split(separator: ",").map { bare(String($0)) }
            } else { result.fields[k] = scalar(v) }
        }
        result.tags = Array(Set(result.tags.map { $0.lowercased() }.filter { !$0.isEmpty })).sorted()
        return result
    }
    static func scalar(_ v: String) -> String {
        if v.count >= 2, v.hasPrefix("\""), v.hasSuffix("\"") {
            return (try? JSONDecoder().decode(String.self, from: Data(v.utf8))) ?? String(v.dropFirst().dropLast())
        }
        if v.count >= 2, v.hasPrefix("'"), v.hasSuffix("'") { return String(v.dropFirst().dropLast()).replacingOccurrences(of: "''", with: "'") }
        return v
    }
    /// A description saved safely: a JSON string escapes quotes and newlines, so it can't add a field or a tag.
    static func quoted(_ s: String) -> String { String(decoding: try! JSONEncoder().encode(s), as: UTF8.self) }
    private static func bare(_ s: String) -> String { s.trimmingCharacters(in: CharacterSet(charactersIn: "\"' ").union(.whitespaces)) }
}

/// What a name, a path or a file's text must be. Each refusal is one sentence that says the rule and gives an example.
enum Rules {
    static let nameLimit = 64, descriptionLimit = 1000, pathLimit = 500, textLimit = 200_000
    static let nameRule = "Use up to 64 letters, digits, dots, underscores or hyphens, starting with a letter or digit, like release-check."

    static func nameError(_ name: String, taken: [String]) -> String? {
        if name.isEmpty { return nil }
        let allowed = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-")
        let first = name.unicodeScalars.first.map { CharacterSet.alphanumerics.contains($0) && allowed.contains($0) } ?? false
        if name.count > nameLimit || !first || name.unicodeScalars.contains(where: { !allowed.contains($0) }) { return nameRule }
        if taken.contains(name) { return "A skill named \u{201C}\(name)\u{201D} already exists." }
        return nil
    }
    static func descriptionError(_ text: String) -> String? {
        text.count > descriptionLimit ? "Use at most 1,000 characters; this has \(text.count.formatted())." : nil
    }
    static func pathError(_ path: String, taken: [String]) -> String? {
        if path.isEmpty { return nil }
        if path.hasPrefix("/") || path.split(separator: "/").contains("..") { return "Use a path inside the skill, without \u{201C}..\u{201D}, like notes/checks.md." }
        if path == "SKILL.md" { return "Every skill has its SKILL.md already; choose another name, like notes/checks.md." }
        if path.count > pathLimit { return "Use a path of at most 500 characters." }
        if taken.contains(path) { return "This skill already has a file at \u{201C}\(path)\u{201D}." }
        return nil
    }
    static func textError(_ text: String, isMain: Bool) -> String? {
        if text.count > textLimit { return "Over 200,000 characters. Shorten it to save." }
        if isMain && text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return "SKILL.md can\u{2019}t be blank." }
        return nil
    }
}

/// A Markdown file read rendered (Preview) or as its exact text with line numbers (Source).
enum ReadMode: String, CaseIterable { case preview = "Preview", source = "Source" }

/// Where the list looks: every skill, or the skills carrying one tag.
enum Place: Hashable {
    case all
    case tag(String)
    var title: String { if case .tag(let t) = self { return t }; return "All Skills" }
}

@Observable
final class Store {
    var skills: [Skill] = []
    var failed = false
    var place: Place? = .all
    /// The open skill. Opening another closes the files opened from the last.
    var selection: Int? { didSet { if selection != oldValue { files = [] } } }
    var query = ""
    /// The files opened from the open skill, in order (the detail column's stack).
    var files: [Int] = []
    /// How each file was last read: rendered or as source. A file not read before opens rendered.
    var modes: [Int: ReadMode] = [:]
    /// The Library is showing (iPad: as a third column; iPhone: the first screen).
    var showLibrary = false
    /// The open skill's deletion is waiting on the person's answer.
    var confirmingDelete = false
    private var nextID = 100

    init(skills: [Skill] = Fixtures.skills) { self.skills = skills }

    func skill(_ id: Int?) -> Skill? { skills.first { $0.id == id } }
    var names: [String] { skills.map(\.name) }

    /// Each tag in use, by name, with how many skills carry it.
    var tags: [(tag: String, count: Int)] {
        var counts: [String: Int] = [:]
        for skill in skills { for tag in skill.tags { counts[tag, default: 0] += 1 } }
        return counts.keys.sorted().map { ($0, counts[$0]!) }
    }
    func count(_ place: Place) -> Int { skills.filter { matches($0, place) }.count }
    private func matches(_ skill: Skill, _ place: Place) -> Bool {
        if case .tag(let t) = place { return skill.tags.contains(t) }
        return true
    }
    /// The list: the place's skills whose name or description holds the search, ignoring case, by name.
    var visible: [Skill] {
        let q = query.trimmingCharacters(in: .whitespaces)
        return skills.filter { matches($0, place ?? .all) && (q.isEmpty || $0.name.localizedCaseInsensitiveContains(q) || $0.description.localizedCaseInsensitiveContains(q)) }
            .sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }

    func choose(_ place: Place) { self.place = place; reconcile() }
    /// Keeps the place and the open skill consistent: a tag no skill carries any more returns to All Skills, and a skill
    /// outside the chosen tag closes.
    func reconcile() {
        if case .tag(let t) = place, !skills.contains(where: { $0.tags.contains(t) }) { place = .all }
        if let open = skill(selection), let place, !matches(open, place) { selection = nil }
        if selection != nil, skill(selection) == nil { selection = nil }
    }

    // MARK: Changes

    @discardableResult
    func addSkill(name: String, description: String) -> Int {
        var text = "---\nname: \(name)\n"
        if !description.isEmpty { text += "description: \(FrontMatter.quoted(description))\n" }
        text += "---\n\n# \(name)\n"
        nextID += 1
        let skill = Skill(id: nextID, name: name, files: [SkillFile(id: nextID * 100, path: "SKILL.md", text: text)])
        skills.append(skill)
        // The new skill is shown: a search or tag that would hide it is cleared.
        query = ""; place = .all
        selection = skill.id
        return skill.id
    }
    func renameSkill(_ id: Int, to name: String) { update(id) { $0.name = name } }
    func deleteSkill(_ id: Int) {
        skills.removeAll { $0.id == id }
        if selection == id { selection = nil }
        reconcile()
    }
    @discardableResult
    func addFile(_ skillID: Int, path: String) -> Int {
        nextID += 1
        update(skillID) { $0.files.append(SkillFile(id: nextID * 100, path: path, text: "")) }
        return nextID * 100
    }
    func renameFile(_ skillID: Int, _ fileID: Int, to path: String) {
        update(skillID) { skill in if let i = skill.files.firstIndex(where: { $0.id == fileID }), !skill.files[i].isMain { skill.files[i].path = path } }
    }
    func deleteFile(_ skillID: Int, _ fileID: Int) { update(skillID) { $0.files.removeAll { $0.id == fileID && !$0.isMain } } }
    /// Saves one file's text. Nil when saved; otherwise the reason, and nothing changes.
    func save(_ skillID: Int, _ fileID: Int, text: String) -> String? {
        guard let skill = skill(skillID) else { return "There is no such skill. It may have been deleted in another window." }
        guard let file = skill.files.first(where: { $0.id == fileID }) else { return "This file was removed in another window." }
        if let error = Rules.textError(text, isMain: file.isMain) { return error }
        update(skillID) { skill in if let i = skill.files.firstIndex(where: { $0.id == fileID }) { skill.files[i].text = text } }
        reconcile()
        return nil
    }
    private func update(_ id: Int, _ change: (inout Skill) -> Void) {
        guard let i = skills.firstIndex(where: { $0.id == id }) else { return }
        change(&skills[i])
    }

    // MARK: For agents (no interface): what list_skills and get_skill return.

    func agentList() -> [(name: String, description: String)] {
        skills.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }.map { ($0.name, $0.description) }
    }
    func agentGet(_ name: String) -> Result<(skill: String, files: [(path: String, text: String)]), AgentError> {
        guard let skill = skills.first(where: { $0.name == name }) else { return .failure(.noSuchSkill(name)) }
        return .success((skill.main.text, skill.ordered.dropFirst().map { ($0.path, $0.text) }))
    }
    enum AgentError: Error, Equatable { case noSuchSkill(String) }
}

enum Fixtures {
    static let longLine = "Record https://releases.example.invalid/very/long/verification/path/that/never/breaks/naturally/and/must/wrap/inside/its/box/v1.2.0/evidence.json in the handover."

    static var skills: [Skill] { [
        Skill(id: 1, name: "release-check", files: [
            SkillFile(id: 101, path: "SKILL.md", text: """
            ---
            name: release-check
            description: Verify the evidence for a release before it is published, so nothing ships on a broken link.
            version: 1.2.0
            tags: [release, quality]
            author: Platform team
            ---

            # Release check

            Confirm the version, the evidence and the published link before a release goes out.

            ## Before publishing

            1. Confirm the tag matches the release.
            2. Open each verification link.
            3. Read `checks.md` and tick every check.

            ```
            git tag --list 'v1.2.*'
            ```

            If any check fails, **stop** and say which one.
            """),
            SkillFile(id: 102, path: "checks.md", text: "# Checks\n\n- The archive is signed.\n- \(longLine)\n- The changelog names every change.\n"),
            SkillFile(id: 103, path: "rollout.md", text: "# Rollout\n\nStage the release, then widen it.\n"),
            SkillFile(id: 104, path: "scripts/verify-links.sh", text: "#!/bin/sh\n# Checks every link in the release notes answers.\nfor url in $(grep -o 'https://[^ )]*' notes.md); do\n  curl -fsI \"$url\" > /dev/null || echo \"broken: $url\"\ndone\n"),
        ]),
        Skill(id: 2, name: "release-notes", files: [
            SkillFile(id: 201, path: "SKILL.md", text: "---\ndescription: Draft release notes from merged changes, grouped by who they matter to, with evidence links.\nversion: 0.4.0\ntags:\n  - release\n  - writing\n---\n\n# Release notes\n\nGroup changes by audience.\n"),
        ]),
        Skill(id: 3, name: "review-changes", files: [
            SkillFile(id: 301, path: "SKILL.md", text: "---\ndescription: Review a change against its story's acceptance criteria and say what is missing.\nversion: 1.0.0\ntags: quality\n---\n\n# Review\n\nRead the story first.\n"),
            SkillFile(id: 302, path: "rubric.txt", text: "correctness\nclarity\ntests\n"),
        ]),
        Skill(id: 4, name: "summarise-incident-for-the-weekly-operations-review-and-handover", files: [
            SkillFile(id: 401, path: "SKILL.md", text: "---\ndescription: Summarise an incident for the weekly review.\ntags: [operations, writing]\n---\n\n# Incident summary\n"),
        ]),
        Skill(id: 5, name: "write-handover", files: [
            SkillFile(id: 501, path: "SKILL.md", text: "---\ndescription: Summarise work so another person can pick it up tomorrow.\ntags: [writing]\n---\n\n# Handover\n\nSay what is done, what is next, and what is blocked.\n"),
        ]),
        Skill(id: 6, name: "scratch", files: [SkillFile(id: 601, path: "SKILL.md", text: "# Scratch\n\nNo front matter yet.\n")]),
    ] }
}

/// `-selftest`: each story's rules, checked on the model alone. Prints PASS or FAIL per criterion.
enum SelfTest {
    static func run() -> Bool {
        var ok = true
        func check(_ name: String, _ condition: Bool) { print((condition ? "PASS " : "FAIL ") + name); ok = ok && condition }
        let store = Store()
        check("001 skills by name", store.visible.map(\.name) == store.visible.map(\.name).sorted())
        check("012 tags in use with counts", store.tags.map(\.tag) == ["operations", "quality", "release", "writing"] && store.count(.tag("release")) == 2)
        check("012 block, flow and comma tags", store.skill(2)!.tags == ["release", "writing"] && store.skill(3)!.tags == ["quality"])
        store.query = "EVIDENCE"
        check("003 search name or description, any case", Set(store.visible.map(\.name)) == ["release-check", "release-notes"])
        store.choose(.tag("writing"))
        check("003 search within a tag", store.visible.map(\.name) == ["release-notes"])
        store.query = ""
        store.selection = 1; store.choose(.tag("writing"))
        check("012 a tag the open skill lacks closes it", store.selection == nil)
        check("004 name rule", Rules.nameError("Release Check!", taken: []) == Rules.nameRule && Rules.nameError("release-check", taken: []) == nil)
        check("004 name clash", Rules.nameError("scratch", taken: store.names) != nil)
        check("004 description limit", Rules.descriptionError(String(repeating: "a", count: 1001)) != nil)
        check("004 path rules", ["/etc", "a/../b", "SKILL.md", "checks.md"].allSatisfy { Rules.pathError($0, taken: ["checks.md"]) != nil })
        let id = store.addSkill(name: "new-one", description: "Line one\ntags: [evil]")
        check("004 new skill shown, filters cleared", store.selection == id && store.place == .all && store.query.isEmpty)
        check("004 description saved safely", store.skill(id)!.tags.isEmpty && store.skill(id)!.description == "Line one\ntags: [evil]")
        store.choose(.tag("operations")); store.deleteSkill(4)
        check("012 last skill of a tag gone: All Skills", store.place == .all)
        check("011 blank SKILL.md refused", store.save(1, 101, text: "  \n") != nil)
        check("008 over 200,000 refused", store.save(1, 102, text: String(repeating: "a", count: 200_001)) != nil)
        check("008 saving into a removed skill", store.save(999, 1, text: "x") != nil && store.skill(999) == nil)
        store.deleteFile(1, 101)
        check("005 SKILL.md can't be deleted", store.skill(1)!.files.contains { $0.isMain })
        check("009 agents list by name", store.agentList().map(\.name) == store.agentList().map(\.name).sorted())
        check("010 unknown skill", { if case .failure(.noSuchSkill) = store.agentGet("nope") { return true }; return false }())
        return ok
    }
}
