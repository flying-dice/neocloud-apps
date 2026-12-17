import Foundation

/// The twelve foreground tones the synthetic output uses, as RGB hex. A subset of the sixteen-colour palette.
/// The canvas is always near-black (decision 004).
enum Tone: Int, CaseIterable {
    case fg, dim, red, green, yellow, blue, magenta, cyan, white, brightGreen, brightBlue, orange

    var hex: UInt32 {
        switch self {
        case .fg: return 0xE6EDF3
        case .dim: return 0x8B949E
        case .red: return 0xFF7B72
        case .green: return 0x56D364
        case .yellow: return 0xE3B341
        case .blue: return 0x79C0FF
        case .magenta: return 0xD2A8FF
        case .cyan: return 0x56D4DD
        case .white: return 0xF0F6FC
        case .brightGreen: return 0x7EE787
        case .brightBlue: return 0xA5D6FF
        case .orange: return 0xFFA657
        }
    }
    static let canvas: UInt32 = 0x0A0D12
    static let cursor: UInt32 = 0x7EE7C7
}

struct Span: Equatable {
    var text: String
    var tone: Tone = .fg
    var bold = false
}

/// One logical output line. It wraps onto as many grid rows as the column count needs.
struct Line: Equatable {
    var spans: [Span]
    var plain: String { spans.map(\.text).joined() }
    init(_ spans: [Span]) { self.spans = spans }
    init(_ text: String, _ tone: Tone = .fg) { self.spans = [Span(text: text, tone: tone)] }
}

/// A row as drawn: exactly `cols` cells or fewer, with the logical line it came from.
struct Row: Equatable {
    var spans: [Span]
    var source: Int
    var cursorColumn: Int?
    var plain: String { spans.map(\.text).joined() }
}

enum Wrap {
    /// Splits a line into rows of at most `cols` characters, keeping colour runs.
    static func rows(_ line: Line, cols: Int, source: Int) -> [Row] {
        let width = max(2, cols)
        var out: [Row] = []
        var current: [Span] = []
        var used = 0
        for span in line.spans {
            var rest = Substring(span.text)
            while !rest.isEmpty {
                let take = min(width - used, rest.count)
                let piece = rest.prefix(take)
                current.append(Span(text: String(piece), tone: span.tone, bold: span.bold))
                used += take
                rest = rest.dropFirst(take)
                if used == width {
                    out.append(Row(spans: current, source: source))
                    current = []
                    used = 0
                }
            }
        }
        if !current.isEmpty || out.isEmpty { out.append(Row(spans: current, source: source)) }
        return out
    }

    /// The prompt line with typed input, wrapped, with the cursor cell placed after the input.
    /// When the input exactly fills a row, the cursor starts a fresh row so it never falls off the grid.
    static func promptRows(prompt: [Span], input: String, cols: Int, source: Int, showCursor: Bool) -> [Row] {
        let width = max(2, cols)
        var line = Line(prompt)
        line.spans.append(Span(text: input, tone: .white))
        var rows = Wrap.rows(line, cols: width, source: source)
        guard showCursor else { return rows }
        let length = line.plain.count
        let col = length % width
        if col == 0 && length > 0 {
            rows.append(Row(spans: [], source: source, cursorColumn: 0))
        } else {
            rows[rows.count - 1].cursorColumn = col
        }
        return rows
    }
}

/// How many columns and rows fit, from measured cell size. Clamped to provider bounds 2–500 × 2–200.
struct GridSize: Equatable, CustomStringConvertible {
    var cols: Int
    var rows: Int
    var description: String { "\(cols)x\(rows)" }

    static func fit(width: Double, height: Double, cell: Double, line: Double, inset: Double) -> GridSize {
        guard cell > 0, line > 0 else { return GridSize(cols: 2, rows: 2) }
        let c = Int(((width - inset * 2) / cell).rounded(.down))
        let r = Int(((height - inset * 2) / line).rounded(.down))
        return GridSize(cols: min(500, max(2, c)), rows: min(200, max(2, r)))
    }
}

/// Bytes a key press sends to the shell.
enum Key: Equatable {
    case text(String), enter, backspace, esc, tab, up, down, left, right, ctrl(Character)

    var bytes: [UInt8] {
        switch self {
        case .text(let s): return Array(s.utf8)
        case .enter: return [0x0D]
        case .backspace: return [0x7F]
        case .esc: return [0x1B]
        case .tab: return [0x09]
        case .up: return [0x1B, 0x5B, 0x41]
        case .down: return [0x1B, 0x5B, 0x42]
        case .right: return [0x1B, 0x5B, 0x43]
        case .left: return [0x1B, 0x5B, 0x44]
        case .ctrl(let c):
            guard let a = c.lowercased().unicodeScalars.first?.value, a >= 0x61, a <= 0x7A else {
                return c == "[" ? [0x1B] : []
            }
            return [UInt8(a - 0x60)]
        }
    }
}

enum Paste {
    /// Lines a paste would run: CRLF and CR count once; a trailing break adds no line.
    static func lines(_ text: String) -> Int {
        let unified = text.replacingOccurrences(of: "\r\n", with: "\n").replacingOccurrences(of: "\r", with: "\n")
        var parts = unified.components(separatedBy: "\n")
        if parts.count > 1, parts.last == "" { parts.removeLast() }
        return parts.count
    }
    /// The bytes sent: line breaks become carriage returns, as a terminal sends Return.
    static func bytes(_ text: String) -> [UInt8] {
        let unified = text.replacingOccurrences(of: "\r\n", with: "\n").replacingOccurrences(of: "\r", with: "\n")
        return Array(unified.replacingOccurrences(of: "\n", with: "\r").utf8)
    }
}
