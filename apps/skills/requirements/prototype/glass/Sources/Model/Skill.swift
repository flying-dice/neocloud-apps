import Foundation

/// IDs are stable for an item's lifetime; a same-name replacement gets a new ID.
struct SkillFile: Identifiable, Hashable {
    let id: UUID
    var path: String
    var text: String
    var revision: Int
    var isMain: Bool { path == "SKILL.md" }
    var isMarkdown: Bool { path.lowercased().hasSuffix(".md") }
}

struct Skill: Identifiable, Hashable {
    let id: UUID
    var name: String
    var files: [SkillFile]

    var main: SkillFile { files.first(where: \.isMain)! }
    var others: [SkillFile] { files.filter { !$0.isMain }.sorted { $0.path < $1.path } }
    /// Strict order: SKILL.md, then the rest by path.
    var ordered: [SkillFile] { [main] + others }
    var frontMatter: FrontMatter { FrontMatter.parse(main.text) }
    var description: String { frontMatter.fields["description"] ?? "" }
    var version: String? { frontMatter.fields["version"] }
    var tags: [String] { frontMatter.tags }
}

struct FrontMatter {
    var present = false
    var fields: [String: String] = [:]
    var tags: [String] = []
    var body = ""

    static func parse(_ text: String) -> FrontMatter {
        var fm = FrontMatter(body: text)
        let lines = text.components(separatedBy: "\n")
        guard lines.first?.trimmingCharacters(in: .whitespaces) == "---",
              let end = lines.dropFirst().firstIndex(where: { $0.trimmingCharacters(in: .whitespaces) == "---" })
        else { return fm }
        fm.present = true
        fm.body = lines[(end + 1)...].joined(separator: "\n").trimmingCharacters(in: .newlines)
        var key: String?
        for raw in lines[1..<end] {
            let t = raw.trimmingCharacters(in: .whitespaces)
            if t.hasPrefix("- "), key == "tags" { fm.tags.append(bare(String(t.dropFirst(2)))); continue }
            guard let c = t.firstIndex(of: ":") else { continue }
            let k = String(t[..<c]).lowercased(), v = String(t[t.index(after: c)...]).trimmingCharacters(in: .whitespaces)
            key = k
            if k == "tags" {
                fm.tags += v.trimmingCharacters(in: CharacterSet(charactersIn: "[]"))
                    .split(separator: ",").map { bare(String($0)) }
            } else { fm.fields[k] = scalar(v) }
        }
        fm.tags = Array(Set(fm.tags.map { $0.lowercased() }.filter { !$0.isEmpty })).sorted()
        return fm
    }
    /// YAML-style scalar: keeps quotes typed inside the value.
    static func scalar(_ v: String) -> String {
        if v.count >= 2, v.hasPrefix("\""), v.hasSuffix("\"") {
            return (try? JSONDecoder().decode(String.self, from: Data(v.utf8))) ?? String(v.dropFirst().dropLast())
        }
        if v.count >= 2, v.hasPrefix("'"), v.hasSuffix("'") {
            return String(v.dropFirst().dropLast()).replacingOccurrences(of: "''", with: "'")
        }
        return v
    }
    static func quoted(_ s: String) -> String {
        // JSON double-quoted scalars also escape newlines, so a description cannot inject a tag.
        String(decoding: try! JSONEncoder().encode(s), as: UTF8.self)
    }
    private static func bare(_ s: String) -> String {
        s.trimmingCharacters(in: CharacterSet(charactersIn: "\"' ").union(.whitespaces))
    }
}

enum Rules {
    static let nameLimit = 64, textLimit = 200_000, pathLimit = 500, descLimit = 1000
    static func nameError(_ n: String, taken: [String]) -> String? {
        let ok = CharacterSet.alphanumerics.union(CharacterSet(charactersIn: "._-"))
        if n.count > nameLimit || n.first.map({ !$0.isLetter && !$0.isNumber }) ?? true
            || n.unicodeScalars.contains(where: { !ok.contains($0) }) {
            return "Use up to 64 letters, digits, dots, underscores or hyphens, starting with a letter or digit, like release-check."
        }
        if taken.contains(n) { return "A skill named \u{201C}\(n)\u{201D} already exists." }
        return nil
    }
    static func pathError(_ p: String, taken: [String]) -> String? {
        if p.trimmingCharacters(in: .whitespaces).isEmpty { return "Enter a path, like notes/checks.md." }
        if p.hasPrefix("/") || p.split(separator: "/").contains("..") { return "Use a relative path without \u{201C}..\u{201D}, like notes/checks.md." }
        if p == "SKILL.md" { return "SKILL.md is already part of every skill." }
        if p.count > pathLimit { return "Use a path of at most 500 characters." }
        if taken.contains(p) { return "A file at \u{201C}\(p)\u{201D} already exists." }
        return nil
    }
    static func textError(_ t: String, isMain: Bool) -> String? {
        if t.count > textLimit { return "Over 200,000 characters. Shorten it to save." }
        if isMain && t.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return "SKILL.md can\u{2019}t be blank." }
        return nil
    }
}
