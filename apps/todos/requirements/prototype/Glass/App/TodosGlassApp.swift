import SwiftUI

/// Launch fixtures. These flags are the only fixed state; everything else is live.
///
/// -state ready|loading|empty|failed|noLists   -board sample|long   -entry floating|inline
/// -latency <seconds>   -failSaves <n>   -agent "arrive@4,complete:Title@3"
/// -frame 360x420   -open today|all|scheduled|flagged|completed|lists|list:<Name>
/// -detail <Todo title>   -uitest YES (exposes the diagnostics element)
struct LaunchOptions {
    enum Entry: String { case floating, inline }
    var state = "ready"
    var board = "sample"
    var entry = Entry.floating
    var latency = 0.15
    var failSaves = 0
    var agent = ""
    var frame: CGSize?
    var open = "today"
    var detail: String?
    var uitest = false

    static var current: LaunchOptions {
        let d = UserDefaults.standard
        var o = LaunchOptions()
        o.state = d.string(forKey: "state") ?? o.state
        o.board = d.string(forKey: "board") ?? o.board
        o.entry = Entry(rawValue: d.string(forKey: "entry") ?? "") ?? .floating
        if d.object(forKey: "latency") != nil { o.latency = d.double(forKey: "latency") }
        o.failSaves = d.integer(forKey: "failSaves")
        o.agent = d.string(forKey: "agent") ?? ""
        if let f = d.string(forKey: "frame")?.split(separator: "x"), f.count == 2,
           let w = Double(f[0]), let h = Double(f[1]) { o.frame = CGSize(width: w, height: h) }
        o.open = d.string(forKey: "open") ?? o.open
        o.detail = d.string(forKey: "detail")
        o.uitest = d.bool(forKey: "uitest")
        return o
    }
}

@main
struct TodosGlassApp: App {
    @State private var board = Board()
    private let options = LaunchOptions.current
    private static let listPrefix = "list:"
    private static let completePrefix = "complete:"

    var body: some Scene {
        // The host owns the window menu. The prototype adds no commands to it.
        WindowGroup {
            RootView(options: options)
                .environment(board)
                .task { await start() }
        }
    }

    private func start() async {
        board.failNextSaves = options.failSaves
        switch options.state {
        case "loading": board.phase = .loading
        case "failed": board.phase = .failed
        case "empty": board.loadEmpty(noLists: false)
        case "noLists": board.loadEmpty(noLists: true)
        default: board.loadSample(long: options.board == "long")
        }
        applyOpen()
        await runAgentScript()
    }

    private func applyOpen() {
        switch options.open {
        case "lists": board.selection = nil
        case let s where s.hasPrefix(Self.listPrefix):
            let name = String(s.dropFirst(Self.listPrefix.count))
            board.selection = board.lists.first { $0.name == name }.map { .list($0.id) } ?? .smart(.today)
        default: board.selection = .smart(SmartList(rawValue: options.open) ?? .today)
        }
        if let title = options.detail {
            board.selectedTodo = board.todos.first { $0.title == title }?.ref
        }
    }

    /// Simulated agent changes: comma separated `arrive@sec` or `complete:Title@sec`.
    /// A completion resolves its todo at launch, as an agent acts on what it last listed.
    private func runAgentScript() async {
        let events = options.agent.split(separator: ",").compactMap { item -> (String, Double)? in
            let parts = item.split(separator: "@")
            guard parts.count == 2, let at = Double(parts[1]) else { return nil }
            return (String(parts[0]), at)
        }.sorted { $0.1 < $1.1 }
        let targets = events.map { kind, _ in
            kind.hasPrefix(Self.completePrefix)
                ? board.todos.first { $0.title == String(kind.dropFirst(Self.completePrefix.count)) && !$0.done }?.ref
                : nil
        }
        var elapsed = 0.0
        var arrivalNumber = 0
        for (index, (kind, at)) in events.enumerated() {
            try? await Task.sleep(for: .seconds(max(0, at - elapsed)))
            elapsed = at
            if kind.hasPrefix(Self.completePrefix) {
                board.agentComplete(targets[index])
            } else {
                arrivalNumber += 1
                board.agentAdd("Agent todo \(arrivalNumber)")
            }
        }
    }
}

/// Shared helpers for views.
extension ListColour {
    var color: Color {
        switch self {
        case .blue: .blue
        case .red: .red
        case .orange: .orange
        case .yellow: .yellow
        case .green: .green
        case .purple: .purple
        case .brown: .brown
        }
    }
    var name: String { String(describing: self).capitalized }
}

extension SmartList {
    var symbol: String {
        switch self {
        case .today: "calendar"
        case .scheduled: "calendar.badge.clock"
        case .all: "tray"
        case .flagged: "flag"
        case .completed: "checkmark.circle"
        }
    }
    var color: Color {
        switch self {
        case .today: .blue
        case .scheduled: .red
        case .all: .indigo
        case .flagged: .orange
        case .completed: .green
        }
    }
}

extension Board {
    func dayText(_ date: Date) -> String {
        let diff = calendar.dateComponents([.day], from: today, to: calendar.startOfDay(for: date)).day ?? 0
        switch diff {
        case 0: return "Today"
        case -1: return "Yesterday"
        case 1: return "Tomorrow"
        default:
            // Story 005: "9 Jun 2026".
            let f = DateFormatter()
            f.locale = Locale(identifier: "en_GB")
            f.calendar = calendar
            f.timeZone = calendar.timeZone
            f.dateFormat = "d MMM yyyy"
            return f.string(from: date)
        }
    }

    func symbol(_ d: Destination) -> (String, Color) {
        switch d {
        case .smart(let s): (s.symbol, s.color)
        case .list(let id): ("list.bullet", list(id)?.colour.color ?? .gray)
        }
    }
}
