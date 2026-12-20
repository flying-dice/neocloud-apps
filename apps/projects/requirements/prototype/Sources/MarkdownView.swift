// A page's Markdown, read: headings, paragraphs with emphasis and links, bullet lists and code blocks. Prose wraps
// wherever it must, a long word or address included; a code block keeps its lines and scrolls sideways inside its own
// box, so the page itself never scrolls sideways (story 011).
import SwiftUI

enum Block: Equatable {
    case heading(Int, String), paragraph(String), bullets([String]), code(String)
}

/// A small Markdown block parser: headings, bullet lists, fenced code, paragraphs.
func blocks(of markdown: String) -> [Block] {
    var out: [Block] = [], paragraph: [String] = [], items: [String] = [], code: [String] = [], inCode = false
    func flush() {
        if !paragraph.isEmpty { out.append(.paragraph(paragraph.joined(separator: " "))); paragraph = [] }
        if !items.isEmpty { out.append(.bullets(items)); items = [] }
    }
    for line in markdown.components(separatedBy: "\n") {
        if line.hasPrefix("```") {
            if inCode { out.append(.code(code.joined(separator: "\n"))); code = [] } else { flush() }
            inCode.toggle()
            continue
        }
        if inCode { code.append(line); continue }
        let text = line.trimmingCharacters(in: .whitespaces)
        if text.isEmpty { flush(); continue }
        if text.hasPrefix("#"), let end = text.firstIndex(where: { $0 != "#" }), text[end] == " " {
            flush()
            out.append(.heading(min(text.distance(from: text.startIndex, to: end), 3), String(text[text.index(after: end)...])))
            continue
        }
        if text.hasPrefix("- ") || text.hasPrefix("* ") {
            if !paragraph.isEmpty { out.append(.paragraph(paragraph.joined(separator: " "))); paragraph = [] }
            items.append(String(text.dropFirst(2)))
            continue
        }
        if !items.isEmpty { out.append(.bullets(items)); items = [] }
        paragraph.append(text)
    }
    if inCode { out.append(.code(code.joined(separator: "\n"))) }
    flush()
    return out
}

struct MarkdownView: View {
    let text: String
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            ForEach(Array(blocks(of: text).enumerated()), id: \.offset) { _, block in
                switch block {
                case .heading(let level, let title):
                    Text(title).font(level == 1 ? .title3.bold() : .headline).padding(.top, 6)
                case .paragraph(let text):
                    Text(inline(text)).fixedSize(horizontal: false, vertical: true)
                case .bullets(let items):
                    VStack(alignment: .leading, spacing: 6) {
                        ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                            HStack(alignment: .firstTextBaseline, spacing: 8) {
                                Text("•")
                                Text(inline(item)).fixedSize(horizontal: false, vertical: true)
                            }
                        }
                    }
                case .code(let code):
                    ScrollView(.horizontal) {
                        Text(code).font(.system(.callout, design: .monospaced)).fixedSize().padding(12)
                    }
                    .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 8, style: .continuous))
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// Emphasis, code and links within a line. A long word or address breaks wherever it must: SwiftUI's Text wraps
    /// inside a word when the word alone is wider than the line.
    private func inline(_ text: String) -> AttributedString {
        (try? AttributedString(markdown: text, options: .init(interpretedSyntax: .inlineOnlyPreservingWhitespace))) ?? AttributedString(text)
    }
}
