import SwiftUI

enum Block: Identifiable {
    case heading(Int, Int, String)   // line, level, text
    case para(Int, String)
    case bullet(Int, String)
    case task(Int, Bool, String)
    case code(Int, String)

    /// Raw line index: unique per block.
    var id: Int {
        switch self {
        case .para(let i, _), .bullet(let i, _), .code(let i, _): return i
        case .task(let i, _, _), .heading(let i, _, _): return i
        }
    }
}

/// Minimal line parser for the fixture subset: headings, paragraphs,
/// bullets, tasks, fenced code, [[links]] and #tags (never inside code).
enum Markdown {
    static let listPrefixRE = try! NSRegularExpression(pattern: #"^\s*- (\[[ xX]\] )?"#)
    static let linkRE = try! NSRegularExpression(pattern: #"\[\[([^\[\]|#^]+?)(?:[#|][^\]]*)?\]\]"#)
    static let tagRE = try! NSRegularExpression(pattern: #"(?<![\w#&])#([A-Za-z][\w/-]*)"#)
    static let inlineRE = try! NSRegularExpression(pattern: linkRE.pattern + "|" + tagRE.pattern)
    static let codeSpanRE = try! NSRegularExpression(pattern: "`[^`]*`")
    static func noCode(_ s: String) -> String { replace(codeSpanRE, s, "") }

    static func lines(_ t: String) -> [String] { t.components(separatedBy: "\n") }
    static func trim(_ s: String) -> String { s.trimmingCharacters(in: .whitespaces) }

    static func proseLines(_ t: String) -> [(Int, String)] {
        var out: [(Int, String)] = []
        var inCode = false
        for (i, l) in lines(t).enumerated() {
            if trim(l).hasPrefix("```") { inCode.toggle(); continue }
            if !inCode { out.append((i, l)) }
        }
        return out
    }

    static func matches(_ re: NSRegularExpression, _ s: String) -> [String] {
        let ns = s as NSString
        return re.matches(in: s, range: NSRange(location: 0, length: ns.length))
            .map { trim(ns.substring(with: $0.range(at: 1))) }
    }

    static func replace(_ re: NSRegularExpression, _ s: String, _ tpl: String) -> String {
        re.stringByReplacingMatches(in: s, range: NSRange(location: 0, length: (s as NSString).length), withTemplate: tpl)
    }

    static func dedup(_ a: [String]) -> [String] {
        var seen = Set<String>()
        return a.filter { seen.insert($0.lowercased()).inserted }
    }

    static func stripLinks(_ s: String) -> String { replace(linkRE, s, "$1") }
    static func links(_ t: String) -> [String] { dedup(proseLines(t).flatMap { matches(linkRE, noCode($0.1)) }) }
    static func tags(_ t: String) -> [String] {
        dedup(proseLines(t).flatMap { matches(tagRE, replace(linkRE, noCode($0.1), "")) }.map { $0.lowercased() }).sorted()
    }

    static func isClosing(_ l: String) -> Bool {
        !trim(l).isEmpty && !l.contains("`") && trim(l).range(of: #"^#+\s"#, options: .regularExpression) == nil
            && trim(replace(tagRE, replace(linkRE, l, ""), "")).isEmpty
    }

    /// The last line, when it only holds plain links to existing notes and tags
    /// (shown as rows and chips instead). Never the only line, never an aliased label.
    static func closingIndex(_ t: String, exists: (String) -> Bool = { _ in true }) -> Int? {
        let all = lines(t)
        let filled = all.indices.filter { !trim(all[$0]).isEmpty }
        guard filled.count > 1, let last = filled.last,
              proseLines(t).contains(where: { $0.0 == last }), isClosing(all[last]), !all[last].contains("|"),
              all[last].range(of: #"\[\[[^\]]*#"#, options: .regularExpression) == nil,
              matches(linkRE, all[last]).allSatisfy(exists) else { return nil }
        return last
    }

    static func blocks(_ t: String, exists: (String) -> Bool = { _ in true }) -> [Block] {
        let closing = closingIndex(t, exists: exists)
        var out: [Block] = [], para: [String] = [], paraStart = 0
        var code: [String]? = nil, codeStart = 0
        func flush() {
            if !para.isEmpty { out.append(.para(paraStart, para.joined(separator: " "))); para = [] }
        }
        for (i, raw) in lines(t).enumerated() {
            let l = trim(raw)
            if l.hasPrefix("```") {
                if let c = code { out.append(.code(codeStart, c.joined(separator: "\n"))); code = nil }
                else { flush(); code = []; codeStart = i }
                continue
            }
            if code != nil { code!.append(raw); continue }
            if l.isEmpty || i == closing { flush(); continue }
            if let sp = l.firstIndex(of: " "), l.hasPrefix("#"), l[..<sp].allSatisfy({ $0 == "#" }) {
                flush(); out.append(.heading(i, l[..<sp].count, trim(String(l[sp...]))))
            } else if l.hasPrefix("- [ ] ") || l.hasPrefix("- [x] ") || l.hasPrefix("- [X] ") {
                flush(); out.append(.task(i, !l.hasPrefix("- [ ]"), String(l.dropFirst(6))))
            } else if l.hasPrefix("- ") || l.hasPrefix("* ") {
                flush(); out.append(.bullet(i, String(l.dropFirst(2))))
            } else {
                if para.isEmpty { paraStart = i }
                para.append(l)
            }
        }
        if let c = code { out.append(.code(codeStart, c.joined(separator: "\n"))) }
        flush()
        return out
    }

    /// Flips one task marker in the raw text, leaving every other byte alone.
    static func toggle(_ t: String, line: Int) -> String? {
        var all = lines(t)
        guard all.indices.contains(line),
              let r = all[line].range(of: #"^\s*- \[( |x|X)\]"#, options: .regularExpression) else { return nil }
        let head = String(all[line][r]), rest = all[line][r.upperBound...]
        all[line] = String(head.dropLast(3)) + (head.hasSuffix("[ ]") ? "[x]" : "[ ]") + rest
        return all.joined(separator: "\n")
    }

    static func insert(_ line: String, into t: String) -> String {
        var all = lines(t)
        if let c = closingIndex(t) { all.insert(contentsOf: [line, ""], at: c) } else { all += ["", line] }
        return all.joined(separator: "\n")
    }

    static func url(_ scheme: String, _ v: String) -> URL? {
        var c = URLComponents()
        c.scheme = scheme; c.host = "open"; c.queryItems = [URLQueryItem(name: "v", value: v)]
        return c.url
    }

    /// Backtick spans stay literal (monospaced, no links or tags).
    static func inline(_ s: String) -> AttributedString {
        var out = AttributedString()
        for (k, part) in s.components(separatedBy: "`").enumerated() {
            if k % 2 == 1 {
                var a = AttributedString(part); a.font = .body.monospaced(); out += a
            } else { out += linked(part) }
        }
        return out
    }

    static func linked(_ s: String) -> AttributedString {
        let ns = s as NSString
        var out = AttributedString(), pos = 0
        for m in inlineRE.matches(in: s, range: NSRange(location: 0, length: ns.length)) {
            out += AttributedString(ns.substring(with: NSRange(location: pos, length: m.range.location - pos)))
            let isLink = m.range(at: 1).location != NSNotFound
            let v = ns.substring(with: m.range(at: isLink ? 1 : 2))
            var a = AttributedString(isLink ? v : "#" + v)
            a.link = url(isLink ? "note" : "tag", v)
            out += a
            pos = m.range.location + m.range.length
        }
        out += AttributedString(ns.substring(from: pos))
        return out
    }

    static func excerpt(_ t: String) -> String {
        for b in blocks(t) { if case .para(_, let p) = b { return String(stripLinks(p).prefix(160)) } }
        return "No text yet"
    }

    /// The sentence that links to `title`, or the paragraph before a closing line.
    static func snippet(_ body: String, to title: String) -> String {
        let prose = proseLines(body).filter { !trim($0.1).isEmpty }
        guard let k = prose.firstIndex(where: { matches(linkRE, noCode($0.1)).contains { $0.lowercased() == title.lowercased() } })
        else { return "" }
        var line = prose[k].1
        if isClosing(line) { line = prose[..<k].last { !trim($0.1).hasPrefix("#") }?.1 ?? "" }
        return trim(replace(listPrefixRE, stripLinks(line), ""))
    }
}
