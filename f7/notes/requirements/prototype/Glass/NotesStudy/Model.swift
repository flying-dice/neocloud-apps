import Foundation

struct Folder: Identifiable, Equatable {
    let id: UUID
    var name: String
}

struct Note: Identifiable, Equatable {
    let id: UUID
    var text: String
    var folderID: UUID
    var pinned = false
    var edited: Date
    var deletedAt: Date?

    static let limit = 20_000

    static func titleRange(_ text: String) -> NSRange? {
        guard let first = text.rangeOfCharacter(from: CharacterSet.whitespacesAndNewlines.inverted) else { return nil }
        return (text as NSString).lineRange(for: NSRange(first, in: text))
    }

    /// Preserve the unselected suffix and never split a grapheme cluster.
    static func fitting(_ text: String, in current: String, replacing range: Range<String.Index>) -> String {
        let room = limit - (current.count - current[range].count)
        return String(text.prefix(max(0, room)))
    }

    var title: String {
        let line = lines.first ?? ""
        return line.isEmpty ? "New Note" : String(line.prefix(120))
    }
    var preview: String { lines.dropFirst().first ?? "No additional text" }
    var isBlank: Bool { text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }
    private var lines: [String] {
        text.split(whereSeparator: \.isNewline)
            .map { $0.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty }
    }
}

enum Place: Hashable {
    case all, folder(UUID), deleted
}

enum Route: Hashable {
    case list, note(UUID)
}

enum LoadState: Equatable { case loading, failed, ready }

enum SaveState: Equatable { case idle, saving, failed(UUID), retrying(UUID) }

struct Toast: Equatable {
    let id = UUID()
    var message: String
    var undoNoteID: UUID?
    var undoPinned = false
}

/// The fixture clock starts at the reference time and advances in real time.
enum Clock {
    static let launch = Date()
    static let fixture: Date = {
        var c = DateComponents()
        c.year = 2026; c.month = 12; c.day = 3; c.hour = 9; c.minute = 41
        return Calendar.current.date(from: c)!
    }()
    static var now: Date { fixture.addingTimeInterval(Date().timeIntervalSince(launch)) }
}
