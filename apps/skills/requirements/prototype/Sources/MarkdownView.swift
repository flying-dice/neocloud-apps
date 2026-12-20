// Markdown as Skills renders it, in Preview and in the editor's Preview (Chats' renderer). SwiftUI's Text renders inline
// Markdown (bold, italic, code, links) but not blocks, so this lays out headings, lists, code blocks and paragraphs.
import SwiftUI

struct MarkdownView: View {
    let text: String

    enum Block: Hashable {
        case heading(Int, String)
        case paragraph(String)
        case bullet(String)
        case numbered(String, String)
        case code(String)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            ForEach(Array(Self.blocks(text).enumerated()), id: \.offset) { _, block in
                switch block {
                case .heading(let level, let line):
                    inline(line).font(level <= 1 ? .title2.bold() : level == 2 ? .title3.bold() : .headline)
                        .padding(.top, 4)
                case .paragraph(let line):
                    inline(line)
                case .bullet(let line):
                    // The text takes the rest of the line (left to itself, SwiftUI wraps it short in a LazyVStack).
                    HStack(alignment: .firstTextBaseline, spacing: 8) { Text("•"); inline(line).frame(maxWidth: .infinity, alignment: .leading) }
                case .numbered(let number, let line):
                    HStack(alignment: .firstTextBaseline, spacing: 8) { Text(number).monospacedDigit(); inline(line).frame(maxWidth: .infinity, alignment: .leading) }
                case .code(let code):
                    ScrollView(.horizontal, showsIndicators: false) {
                        Text(code).font(.footnote.monospaced()).padding(12)
                    }
                    .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                }
            }
        }
    }

    /// A line's inline Markdown: bold, italic, `code` and links.
    private func inline(_ line: String) -> Text {
        let options = AttributedString.MarkdownParsingOptions(interpretedSyntax: .inlineOnlyPreservingWhitespace)
        return Text((try? AttributedString(markdown: line, options: options)) ?? AttributedString(line))
    }

    /// The text as plain words for a preview: the blocks' text in order, inline markers removed (`**`, `*`, backticks,
    /// link syntax), heading marks and list bullets dropped, all on one line.
    static func plain(_ text: String) -> String {
        let options = AttributedString.MarkdownParsingOptions(interpretedSyntax: .inlineOnlyPreservingWhitespace)
        func strip(_ line: String) -> String {
            String(((try? AttributedString(markdown: line, options: options)) ?? AttributedString(line)).characters)
        }
        return blocks(text).map { block -> String in
            switch block {
            case .heading(_, let line), .paragraph(let line), .bullet(let line): return strip(line)
            case .numbered(let number, let line): return number + " " + strip(line)
            case .code(let code): return code.replacingOccurrences(of: "\n", with: " ")
            }
        }
        .joined(separator: " ")
    }

    /// The text's blocks, line by line: # headings, - and * bullets, 1. numbered items, ``` code fences, and paragraphs
    /// (consecutive lines joined).
    static func blocks(_ text: String) -> [Block] {
        var blocks: [Block] = []
        var paragraph: [String] = []
        var code: [String]? = nil
        func flush() { if !paragraph.isEmpty { blocks.append(.paragraph(paragraph.joined(separator: " "))); paragraph = [] } }
        for raw in text.components(separatedBy: "\n") {
            let line = raw.trimmingCharacters(in: .whitespaces)
            if line.hasPrefix("```") {
                if let lines = code { blocks.append(.code(lines.joined(separator: "\n"))); code = nil } else { flush(); code = [] }
                continue
            }
            if code != nil { code!.append(raw); continue }
            if line.isEmpty { flush(); continue }
            if let hashes = line.firstIndex(where: { $0 != "#" }), line.hasPrefix("#"), line[hashes] == " " {
                flush(); blocks.append(.heading(line.distance(from: line.startIndex, to: hashes), String(line[hashes...]).trimmingCharacters(in: .whitespaces)))
            } else if line.hasPrefix("- ") || line.hasPrefix("* ") {
                flush(); blocks.append(.bullet(String(line.dropFirst(2))))
            } else if let dot = line.firstIndex(of: "."), line[..<dot].allSatisfy(\.isNumber), !line[..<dot].isEmpty,
                      line[line.index(after: dot)...].hasPrefix(" ") {
                flush(); blocks.append(.numbered(String(line[...dot]), String(line[line.index(dot, offsetBy: 2)...])))
            } else {
                paragraph.append(line)
            }
        }
        flush()
        if let lines = code { blocks.append(.code(lines.joined(separator: "\n"))) }
        return blocks
    }
}
