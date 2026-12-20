// A note's Markdown, formatted (stories/003): headings, paragraphs, nested lists, tasks that tick (stories/015),
// quotes, fenced code and tables that scroll sideways in their own box, rules, and inline bold, italic, strikethrough,
// ==highlight==, code and links. [[Links]] go to notes (dotted underneath when the note doesn't exist yet, stories/004),
// #tags to their notes, web links to the browser. SwiftUI's Text renders the inline Markdown; this lays out the blocks.
import SwiftUI

struct MarkdownView: View {
    @Environment(Store.self) private var store
    let note: Note

    enum Block: Hashable {
        case heading(Int, String)
        case paragraph(String)
        case bullet(Int, String)
        case numbered(Int, String, String)
        case task(Int, Bool, String, line: Int)
        case quote(String)
        case code(String)
        case table([[String]])
        case rule
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            ForEach(Array(Self.blocks(note).enumerated()), id: \.offset) { _, block in view(block) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder private func view(_ block: Block) -> some View {
        switch block {
        case .heading(let level, let line):
            inline(line).font(level <= 1 ? .title2.bold() : level == 2 ? .title3.bold() : .headline)
                .padding(.top, 6).accessibilityAddTraits(.isHeader)
        case .paragraph(let line):
            inline(line)
        case .bullet(let depth, let line):
            HStack(alignment: .firstTextBaseline, spacing: 8) { Text("•"); inline(line).frame(maxWidth: .infinity, alignment: .leading) }
                .padding(.leading, CGFloat(depth) * 20)
        case .numbered(let depth, let number, let line):
            HStack(alignment: .firstTextBaseline, spacing: 8) { Text(number).monospacedDigit(); inline(line).frame(maxWidth: .infinity, alignment: .leading) }
                .padding(.leading, CGFloat(depth) * 20)
        case .task(let depth, let done, let line, let index):
            // A task ticks where it is, as Reminders' circles do, and is read as done or not done with its words.
            HStack(alignment: .firstTextBaseline, spacing: 10) {
                Button { store.toggleTask(note.id, line: index) } label: {
                    Image(systemName: done ? "checkmark.circle.fill" : "circle")
                        .font(.title3).foregroundStyle(done ? Color.accentColor : Color.secondary)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(Text(Rules.plain(line)))
                .accessibilityValue(done ? "Done" : "Not done")
                inline(line).foregroundStyle(done ? .secondary : .primary).frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(.leading, CGFloat(depth) * 20)
        case .quote(let line):
            inline(line).foregroundStyle(.secondary)
                .padding(.leading, 12)
                .overlay(alignment: .leading) { Capsule().fill(Color(.tertiaryLabel)).frame(width: 3) }
        case .code(let code):
            ScrollView(.horizontal, showsIndicators: false) {
                Text(code).font(.footnote.monospaced()).padding(12).fixedSize()
            }
            .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
        case .table(let rows):
            ScrollView(.horizontal, showsIndicators: false) {
                Grid(alignment: .leading, horizontalSpacing: 16, verticalSpacing: 8) {
                    ForEach(Array(rows.enumerated()), id: \.offset) { index, row in
                        GridRow {
                            ForEach(Array(row.enumerated()), id: \.offset) { _, cell in
                                inline(cell).font(index == 0 ? .subheadline.weight(.semibold) : .subheadline).fixedSize()
                            }
                        }
                        if index == 0 { Divider().gridCellUnsizedAxes(.horizontal) }
                    }
                }
                .padding(12)
            }
            .background(RoundedRectangle(cornerRadius: 10, style: .continuous).stroke(Color(.separator)))
        case .rule:
            Divider().padding(.vertical, 6)
        }
    }

    /// A line's inline Markdown, with [[links]], #tags and ==highlight== made into what they are.
    private func inline(_ line: String) -> Text {
        let options = AttributedString.MarkdownParsingOptions(interpretedSyntax: .inlineOnlyPreservingWhitespace)
        var result = AttributedString()
        // ==highlight==: the odd parts between the marks.
        for (index, part) in line.components(separatedBy: "==").enumerated() {
            var piece = (try? AttributedString(markdown: Self.linked(part), options: options)) ?? AttributedString(part)
            if index % 2 == 1 { piece.backgroundColor = Color.yellow.opacity(0.35) }
            result += piece
        }
        for run in result.runs {
            guard let url = run.link, url.scheme == "note" else { continue }
            if store.note(titled: url.host(percentEncoded: false) ?? "") == nil {
                // A note that doesn't exist yet: dotted underneath. Not fainter: at 55 % the tint measured 2.1:1 on white,
                // under the 4.5:1 text needs, so the difference is drawn, not dimmed.
                result[run.range].underlineStyle = Text.LineStyle(pattern: .dot, color: Color.accentColor)
            }
        }
        return Text(result)
    }

    /// [[Title]], [[Title|shown]], [[Title#Heading]] and #tag as Markdown links, outside inline code.
    static func linked(_ text: String) -> String {
        text.components(separatedBy: "`").enumerated().map { index, part in
            guard index % 2 == 0 else { return "`" + part + "`" }
            var out = replace(part, /\[\[([^\]|#]+)(#[^\]|]*)?(\|([^\]]+))?\]\]/) { match in
                let title = String(match.1).trimmingCharacters(in: .whitespaces)
                return "[\(match.4.map(String.init) ?? title)](note://\(encode(title)))"
            }
            out = replace(out, /(^|\s)#([\p{L}\p{N}_\-\/]+)/) { match in
                let tag = String(match.2)
                return tag.allSatisfy(\.isNumber) ? String(match.0) : "\(match.1)[#\(tag)](tag://\(encode(tag.lowercased())))"
            }
            return out
        }.joined()
    }

    private static func encode(_ text: String) -> String {
        text.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? text
    }

    private static func replace<Output>(_ text: String, _ regex: Regex<Output>, with make: (Output) -> String) -> String {
        var out = ""
        var rest = text[...]
        while let match = rest.firstMatch(of: regex) {
            out += rest[..<match.range.lowerBound] + make(match.output)
            rest = rest[match.range.upperBound...]
            if match.range.isEmpty { break }
        }
        return out + rest
    }

    /// The note as blocks. A leading `# Title` that repeats the title is left out, and so is a closing line of bare
    /// links and tags, which Linked From and the tags already show (stories/003).
    static func blocks(_ note: Note) -> [Block] {
        var lines = note.body.components(separatedBy: "\n").enumerated().map { ($0.offset, $0.element) }
        while let first = lines.first, first.1.trimmingCharacters(in: .whitespaces).isEmpty { lines.removeFirst() }
        if let first = lines.first, Rules.same(first.1, "# " + note.title) { lines.removeFirst() }
        while let last = lines.last, last.1.trimmingCharacters(in: .whitespaces).isEmpty { lines.removeLast() }
        if let last = lines.last {
            let bare = last.1.replacingOccurrences(of: "\\[\\[[^\\]]*\\]\\]", with: "", options: .regularExpression)
                .replacingOccurrences(of: "#[\\p{L}\\p{N}_\\-/]+", with: "", options: .regularExpression)
            if bare.trimmingCharacters(in: .whitespaces).isEmpty { lines.removeLast() }
        }
        var blocks: [Block] = []
        var i = 0
        while i < lines.count {
            let (index, raw) = lines[i]
            let line = raw.trimmingCharacters(in: .whitespaces)
            let depth = (raw.prefix { $0 == " " }.count) / 2
            if line.hasPrefix("```") {
                var code: [String] = []
                i += 1
                while i < lines.count, !lines[i].1.trimmingCharacters(in: .whitespaces).hasPrefix("```") { code.append(lines[i].1); i += 1 }
                blocks.append(.code(code.joined(separator: "\n")))
            } else if line.hasPrefix("|") {
                var rows: [[String]] = []
                while i < lines.count, lines[i].1.trimmingCharacters(in: .whitespaces).hasPrefix("|") {
                    let cells = lines[i].1.trimmingCharacters(in: .whitespaces).trimmingCharacters(in: CharacterSet(charactersIn: "|"))
                        .components(separatedBy: "|").map { $0.trimmingCharacters(in: .whitespaces) }
                    if !cells.allSatisfy({ $0.allSatisfy { "-: ".contains($0) } }) { rows.append(cells) }
                    i += 1
                }
                i -= 1
                blocks.append(.table(rows))
            } else if line.isEmpty {
            } else if line == "---" || line == "***" {
                blocks.append(.rule)
            } else if let match = line.firstMatch(of: /^(#{1,6})\s+(.*)$/) {
                blocks.append(.heading(match.1.count, String(match.2)))
            } else if let match = line.firstMatch(of: /^[-*+]\s+\[([ xX])\]\s*(.*)$/) {
                blocks.append(.task(depth, match.1 != " ", String(match.2), line: index))
            } else if let match = line.firstMatch(of: /^[-*+]\s+(.*)$/) {
                blocks.append(.bullet(depth, String(match.1)))
            } else if let match = line.firstMatch(of: /^(\d+\.)\s+(.*)$/) {
                blocks.append(.numbered(depth, String(match.1), String(match.2)))
            } else if line.hasPrefix(">") {
                blocks.append(.quote(String(line.dropFirst()).trimmingCharacters(in: .whitespaces)))
            } else if case .paragraph(let previous) = blocks.last, i > 0, !lines[i - 1].1.trimmingCharacters(in: .whitespaces).isEmpty {
                blocks[blocks.count - 1] = .paragraph(previous + "\n" + line)
            } else {
                blocks.append(.paragraph(line))
            }
            i += 1
        }
        return blocks
    }
}
