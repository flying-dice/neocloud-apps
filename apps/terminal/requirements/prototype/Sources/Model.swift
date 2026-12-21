// Terminal's model: the sessions a window holds and the rules the stories set, with no SwiftUI, so `-selftest` can run
// every rule without a window (references/prototypes.md, "The project").
import Foundation
import Observation

/// One of the 16 standard terminal colours (0–7 normal, 8–15 bright); the views pick its shade per appearance.
typealias ANSIColor = Int

/// A run of output in one style.
struct Span: Hashable {
    var text: String
    var color: ANSIColor? = nil
    var bold = false
}

/// One line of output.
struct Line: Identifiable, Hashable {
    let id: Int
    var spans: [Span]
    var text: String { spans.map(\.text).joined() }
}

/// Where a session is: the status words of story 014 and the sentence of stories 005–008.
enum SessionState: Equatable {
    case starting
    case running
    /// The host isn't answering; typing is held (story 007).
    case away
    case exited(code: Int)
    case signalled(String)
    /// Ended by the host after 3 minutes without word (story 008).
    case timedOut
    /// Ended to make room for a newer session (stories 008 and 013).
    case replaced
    /// The shell couldn't be started; the host's sentence when it gave one (story 006).
    case failed(String?)

    /// A shell is there (or coming): typing reaches it, and ending it asks first (story 016).
    var isLive: Bool {
        switch self { case .starting, .running, .away: true; default: false }
    }

    /// The status, in the same words wherever it appears (story 014).
    var word: String {
        switch self {
        case .starting: "Starting"
        case .running: "Running"
        case .away: "Connection away"
        case .exited, .signalled: "Shell exited"
        case .timedOut, .replaced: "Session ended"
        case .failed: "Could not start"
        }
    }

    /// What the person reads about the session, or nil while it simply runs.
    var sentence: String? {
        switch self {
        case .running: nil
        case .starting: "Starting the shell…"
        case .away: "The host isn’t answering. What you type is sent when the connection is back."
        case .exited(let code): code == 0 ? "The shell exited." : "The shell exited with code \(code)."
        case .signalled(let signal): "The shell was ended (\(signal))."
        case .timedOut: "This session has ended: Terminal was away for too long."
        case .replaced: "This session was ended to make room for a new one."
        case .failed(let reason): reason ?? "The shell couldn’t be started."
        }
    }

    /// The one next step, when there is one: start a fresh shell in the session's place (stories 005, 006, 008).
    var action: String? {
        switch self {
        case .exited, .signalled, .timedOut, .replaced: "Restart"
        case .failed: "Try Again"
        default: nil
        }
    }
}

struct Session: Identifiable, Equatable {
    let id: Int
    /// The title the shell set for its window (OSC 0/2), when it set one.
    var shellTitle: String?
    var lines: [Line]
    var state: SessionState
    /// When it last printed, for the list (story 013).
    var lastOutput: Date
    /// When the host last heard from it, for the 8-session rule (story 013).
    var lastHeard: Date
    var columns = 49
    var rows = 38

    var title: String { shellTitle ?? "Session \(id)" }
    /// The last line it printed that has something in it, for the list (story 013). While a shell runs, the line the
    /// cursor is on is its prompt or what is being typed, not something it printed, so it is left out.
    var lastLine: String {
        let printed = state.isLive ? lines.dropLast() : lines[...]
        return printed.last(where: { !$0.text.trimmingCharacters(in: .whitespaces).isEmpty })?.text.trimmingCharacters(in: .whitespaces) ?? ""
    }
}

enum Rules {
    static let shell = "/bin/bash"
    static let folder = "/var/lib/neocloud"
    static let terminalType = "xterm-256color"
    static let scrollback = 5_000
    static let maxSessions = 8
    /// Silent this long, a session may be replaced by a new one when 8 are open (story 013).
    static let replaceAfter: TimeInterval = 90
    static let full = "8 sessions are open already. End one first."

    /// The size the shell is told, from the room there is and the size of one character cell (story 004).
    static func size(width: Double, height: Double, cell: (width: Double, height: Double)) -> (columns: Int, rows: Int) {
        let columns = Int((width / cell.width).rounded(.down)), rows = Int((height / cell.height).rounded(.down))
        return (min(max(columns, 2), 500), min(max(rows, 2), 200))
    }

    static func sizeText(columns: Int, rows: Int) -> String {
        "\(columns) \(columns == 1 ? "column" : "columns"), \(rows) \(rows == 1 ? "row" : "rows")"
    }

    /// How many lines a paste types: CRLF or CR is one break, and a trailing break adds no line (story 017).
    static func lineCount(_ text: String) -> Int {
        if text.isEmpty { return 0 }
        var parts = text.replacingOccurrences(of: "\r\n", with: "\n").replacingOccurrences(of: "\r", with: "\n")
            .components(separatedBy: "\n")
        if parts.count > 1, parts.last == "" { parts.removeLast() }
        return parts.count
    }

    /// Room for a new session among those open on the host (story 013): nil when there is room, the session to replace
    /// when one has been silent long enough, or the sentence the new one fails with.
    enum Admission: Equatable { case room, replace(Int), refuse(String) }
    static func admit(_ open: [Session], now: Date) -> Admission {
        let live = open.filter(\.state.isLive)
        guard live.count >= maxSessions else { return .room }
        if let quietest = live.min(by: { $0.lastHeard < $1.lastHeard }), now.timeIntervalSince(quietest.lastHeard) >= replaceAfter {
            return .replace(quietest.id)
        }
        return .refuse(full)
    }
}

/// The window's sessions and which is open.
@Observable final class Store {
    var sessions: [Session] = []
    var selection: Int?
    /// Keep a new session starting, for the screen that shows it (`-state starting`).
    var holdStarting = false
    private var nextID = 1
    let launched = Date()

    func session(_ id: Int?) -> Session? { sessions.first { $0.id == id } }

    func update(_ id: Int, _ change: (inout Session) -> Void) {
        if let index = sessions.firstIndex(where: { $0.id == id }) { change(&sessions[index]) }
    }

    /// A new session, opened ready to type into (story 013), or the host's refusal (story 006).
    @discardableResult func newSession() -> Int {
        let id = nextID
        nextID += 1
        var session = Session(id: id, lines: [], state: .starting, lastOutput: .now, lastHeard: .now)
        switch Rules.admit(sessions, now: .now) {
        case .room: break
        case .replace(let old): update(old) { $0.state = .replaced }
        case .refuse(let reason): session.state = .failed(reason)
        }
        sessions.append(session)
        selection = id
        if session.state == .starting { start(id) }
        return id
    }

    /// A fresh shell in the session's place: its output cleared (stories 005, 006, 008).
    func restart(_ id: Int) {
        update(id) { $0.lines = []; $0.state = .starting; $0.shellTitle = nil }
        start(id)
    }

    private func start(_ id: Int) {
        guard !holdStarting else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { [weak self] in
            self?.update(id) { session in
                guard session.state == .starting else { return }
                session.state = .running; session.lines = [Sample.prompt(0)]; session.lastOutput = .now
            }
        }
    }

    /// End a session for good: it leaves the list (story 019). The open one gives way to the next, as Messages does.
    func end(_ id: Int) {
        guard let index = sessions.firstIndex(where: { $0.id == id }) else { return }
        sessions.remove(at: index)
        if selection == id { selection = nil }
    }

    // Launch arguments.
    func loadSamples() {
        sessions = Sample.sessions(now: launched)
        nextID = sessions.count + 1
    }
}

/// The sample data: three sessions, as one window holds them after a while. The web UI's tests/spec/fixtures.js holds
/// the same output, in the API's shapes.
enum Sample {
    static let host = "neocloud@vos-dev"
    /// A title too long for any bar or row: only a cut in the middle keeps the folder (decisions/008).
    static let deepTitle = "\(host): ~/projects/neocloud-apps-mono/apps/terminal"

    /// The shell's prompt, coloured as bash's default on Debian: user@host in bold green, the folder in bold blue.
    static func prompt(_ id: Int, folder: String = "~", command: String = "") -> Line {
        Line(id: id, spans: [Span(text: host, color: 2, bold: true), Span(text: ":"), Span(text: folder, color: 4, bold: true),
                             Span(text: "$ " + command)])
    }

    static func sessions(now: Date) -> [Session] {
        var n = 0
        func next() -> Int { n += 1; return n }
        func plain(_ text: String, _ color: ANSIColor? = nil, bold: Bool = false) -> Line { Line(id: next(), spans: [Span(text: text, color: color, bold: bold)]) }

        let build: [Line] = [
            prompt(next(), command: "cd notes"),
            prompt(next(), folder: "~/notes", command: "git status --short"),
            Line(id: next(), spans: [Span(text: " M", color: 1), Span(text: " src/App.svelte")]),
            Line(id: next(), spans: [Span(text: " M", color: 1), Span(text: " src/store.svelte.ts")]),
            Line(id: next(), spans: [Span(text: "??", color: 1), Span(text: " src/Toolbar.svelte")]),
            prompt(next(), folder: "~/notes", command: "bun run build"),
            plain("$ vite build", 8),
            Line(id: next(), spans: [Span(text: "vite v8.4.0", color: 6, bold: true), Span(text: " building for production...", color: 2)]),
            Line(id: next(), spans: [Span(text: "✓", color: 2), Span(text: " 214 modules transformed.")]),
            Line(id: next(), spans: [Span(text: "dist/", color: 8), Span(text: "index.html", color: 2), Span(text: "          0.62 kB", bold: true)]),
            Line(id: next(), spans: [Span(text: "dist/", color: 8), Span(text: "assets/index.css", color: 5), Span(text: "   18.40 kB", bold: true)]),
            Line(id: next(), spans: [Span(text: "dist/", color: 8), Span(text: "assets/index.js", color: 6), Span(text: "   142.77 kB", bold: true)]),
            Line(id: next(), spans: [Span(text: "✓ built in 3.21s", color: 2)]),
            prompt(next(), folder: "~/notes"),
        ]
        n = 0
        let levels: [(String, ANSIColor)] = [("INFO ", 2), ("INFO ", 2), ("WARN ", 3), ("INFO ", 2), ("ERROR", 1), ("INFO ", 2)]
        let messages = ["listener 8443 ready", "notes: revision 41 served", "dns: slow answer (812 ms)", "pages: 3 sites synced",
                        "keychain: token expired", "keychain: token renewed"]
        var logs: [Line] = [prompt(next(), command: "cd /var/log"), prompt(next(), folder: "/var/log", command: "tail -f neocloud.log")]
        // A long log, so scrolling back has somewhere to go (story 003).
        for i in 0..<60 {
            let seconds = 9 * 3600 + 20 * 60 + i * 20
            let time = String(format: "%02d:%02d:%02d", seconds / 3600, seconds / 60 % 60, seconds % 60)
            let (level, color) = levels[i % levels.count]
            logs.append(Line(id: next(), spans: [Span(text: time + " ", color: 8), Span(text: level, color: color, bold: true),
                                                 Span(text: " " + messages[i % messages.count])]))
        }
        logs.append(Line(id: next(), spans: [Span(text: "")]))
        n = 0
        let ping: [Line] = [
            prompt(next(), command: "ping -c 3 10.0.0.1"),
            plain("PING 10.0.0.1 56(84) bytes of data."),
            plain("64 bytes from 10.0.0.1: seq=1 time=0.41 ms"),
            plain("64 bytes from 10.0.0.1: seq=2 time=0.38 ms"),
            plain("64 bytes from 10.0.0.1: seq=3 time=0.40 ms"),
            plain(""),
            plain("--- 10.0.0.1 ping statistics ---"),
            plain("3 packets transmitted, 3 received, 0% loss"),
            prompt(next(), command: "exit"),
            plain("logout"),
        ]
        return [
            Session(id: 1, shellTitle: "\(host): ~/notes", lines: build, state: .running,
                    lastOutput: now.addingTimeInterval(-40), lastHeard: now),
            Session(id: 2, shellTitle: "\(host): /var/log", lines: logs, state: .running,
                    lastOutput: now.addingTimeInterval(-3 * 60), lastHeard: now),
            Session(id: 3, shellTitle: nil, lines: ping, state: .exited(code: 0),
                    lastOutput: now.addingTimeInterval(-26 * 60), lastHeard: now),
        ]
    }

    /// What the person pastes in the paste screen (story 017): three lines, the last with a trailing break.
    static let paste = "cd ~/notes\r\ngit pull\nbun run build\n"
}

/// `-selftest`: every rule the stories set, PASS or FAIL, then exit.
enum SelfTest {
    static func run() -> Bool {
        var ok = true
        func check(_ story: String, _ what: String, _ pass: Bool) {
            print("\(pass ? "PASS" : "FAIL") \(story) \(what)")
            ok = ok && pass
        }
        check("005", "exit 0 reads \"The shell exited.\"", SessionState.exited(code: 0).sentence == "The shell exited.")
        check("005", "exit 2 reads its code", SessionState.exited(code: 2).sentence == "The shell exited with code 2.")
        check("005", "a signal is named", SessionState.signalled("SIGHUP").sentence == "The shell was ended (SIGHUP).")
        check("005", "an exited shell restarts in one step", SessionState.exited(code: 0).action == "Restart")
        check("005", "typing into an ended shell does nothing", !SessionState.exited(code: 0).isLive)
        check("006", "no host sentence reads the default", SessionState.failed(nil).sentence == "The shell couldn’t be started.")
        check("006", "the host's sentence is shown", SessionState.failed(Rules.full).sentence == Rules.full)
        check("006", "a failed start offers Try Again", SessionState.failed(nil).action == "Try Again")
        check("007", "connection away has nothing to do", SessionState.away.action == nil && SessionState.away.isLive)
        check("008", "away too long", SessionState.timedOut.sentence == "This session has ended: Terminal was away for too long.")
        check("008", "replaced", SessionState.replaced.sentence == "This session was ended to make room for a new one.")
        check("004", "never below 2 × 2", Rules.size(width: 3, height: 3, cell: (8, 18)) == (2, 2))
        check("004", "never above 500 × 200", Rules.size(width: 10_000, height: 10_000, cell: (8, 18)) == (500, 200))
        check("004", "iPhone 16 Pro portrait", Rules.size(width: 386, height: 690, cell: (7.83, 18)) == (49, 38))
        check("014", "size reads in columns and rows", Rules.sizeText(columns: 123, rows: 32) == "123 columns, 32 rows")
        check("014", "status words", [SessionState.starting, .running, .away, .exited(code: 0), .timedOut, .failed(nil)].map(\.word)
              == ["Starting", "Running", "Connection away", "Shell exited", "Session ended", "Could not start"])
        check("016", "ending a running shell asks", SessionState.running.isLive && SessionState.away.isLive)
        check("016", "ending an exited shell doesn't ask", !SessionState.exited(code: 1).isLive && !SessionState.replaced.isLive)
        check("017", "one line", Rules.lineCount("ls -la") == 1)
        check("017", "a trailing break adds no line", Rules.lineCount("ls\n") == 1)
        check("017", "CRLF and CR are one break each", Rules.lineCount("a\r\nb\rc") == 3)
        check("017", "the sample paste is 3 lines", Rules.lineCount(Sample.paste) == 3)
        let now = Date()
        func open(_ count: Int, heard: TimeInterval) -> [Session] {
            (1...count).map { Session(id: $0, lines: [], state: .running, lastOutput: now, lastHeard: now.addingTimeInterval($0 == 3 ? -heard : 0)) }
        }
        let built = Sample.sessions(now: now)
        check("013", "the list shows what was printed, not the prompt", built[0].lastLine == "✓ built in 3.21s")
        check("013", "an ended session's last line is its own", built[2].lastLine == "logout")
        check("013", "room under 8", Rules.admit(open(7, heard: 0), now: now) == .room)
        check("013", "8 open, one silent 90 s: it is replaced", Rules.admit(open(8, heard: 90), now: now) == .replace(3))
        check("013", "8 open, none silent long enough: refused", Rules.admit(open(8, heard: 89), now: now) == .refuse(Rules.full))
        check("013", "ended sessions don't count", Rules.admit(open(8, heard: 0).map { var s = $0; if s.id == 1 { s.state = .exited(code: 0) }; return s }, now: now) == .room)
        return ok
    }
}
