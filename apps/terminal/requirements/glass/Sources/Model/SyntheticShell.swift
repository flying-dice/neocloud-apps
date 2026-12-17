import Foundation

/// The study's provider. It never touches the network or a real shell.
final class SyntheticProvider: Provider {
    enum Outcome: Equatable { case ok, unavailable, refused(String) }
    var next: Outcome = .unavailable
    var delay: Double = 0.8
    var duplicateCompletion = false
    var reuseID: String?
    private(set) var opened = 0
    private var generation = 0
    let scheduler: Scheduler

    init(scheduler: Scheduler) { self.scheduler = scheduler }

    func open(_ completion: @escaping (Result<Token, StartError>) -> Void) {
        opened += 1
        generation += 1
        let token = Token(id: reuseID ?? String(format: "pty-%04X", 0x3A00 + generation * 7), generation: generation)
        let result: Result<Token, StartError>
        switch next {
        case .ok: result = .success(token)
        case .unavailable: result = .failure(.unavailable)
        case .refused(let why): result = .failure(.refused(why))
        }
        scheduler.after(delay) { completion(result) }
        if duplicateCompletion { scheduler.after(delay * 1.5) { completion(result) } }
    }
}

/// A stand-in shell: line editing, history and a handful of commands with realistic colour.
/// Its state belongs to one session identity and is cleared when a new one (even with a reused id) writes.
final class SyntheticShell {
    weak var model: TerminalModel?
    private var owner: Token?
    private var buffer: [UInt8] = []
    private var history: [[UInt8]] = []
    private var recall = 0
    private var escape: [UInt8] = []
    private(set) var received: [UInt8] = []

    init(model: TerminalModel, sink: RecordingSink) {
        self.model = model
        sink.onWrite = { [weak self] bytes, token in self?.feed(bytes, token) }
    }

    var line: String { String(decoding: buffer, as: UTF8.self) }
    var historyCount: Int { history.count }

    func feed(_ bytes: [UInt8], _ token: Token) {
        if owner != token { owner = token; buffer = []; history = []; recall = 0; escape = [] }
        received.append(contentsOf: bytes)
        var out: [Line] = []
        for b in bytes {
            if escape == [0x1B], b != 0x5B { escape = [] }     // a lone Escape: the next byte is ordinary
            if !escape.isEmpty || b == 0x1B {
                escape.append(b)
                if escape.count == 3 { arrow(escape); escape = [] }
                continue
            }
            switch b {
            case 0x0D:
                out.append(Transcript.prompt(line))
                out += run(line, token)
                if !buffer.isEmpty { history.append(buffer) }
                recall = history.count
                buffer = []
            case 0x7F:
                while let last = buffer.popLast(), last & 0xC0 == 0x80 {}
            case 0x03:
                out.append(Transcript.prompt(line + "^C")); buffer = []
            case 0x09: if line.hasPrefix("cd") { buffer += Array(" fleet/".utf8) }
            case 0x04 where buffer.isEmpty:
                model?.exited(token, code: 0); return
            case 0x20..<0x7F, 0x80...: buffer.append(b)
            default: break
            }
        }
        if !out.isEmpty { model?.receive(out, from: token) }
        model?.setEcho(line, from: token)
    }

    private func arrow(_ seq: [UInt8]) {
        if seq == [0x1B, 0x5B, 0x41], !history.isEmpty {
            recall = max(0, recall - 1); buffer = history[recall]
        } else if seq == [0x1B, 0x5B, 0x42] {
            recall = min(history.count, recall + 1)
            buffer = recall < history.count ? history[recall] : []
        }
    }

    private func run(_ command: String, _ token: Token) -> [Line] {
        let words = command.split(separator: " ").map(String.init)
        guard let first = words.first else { return [] }
        switch first {
        case "ls": return Transcript.ls
        case "git": return Transcript.gitStatus
        case "stty": return [Line("\(model?.size.rows ?? 0) \(model?.size.cols ?? 0)")]
        case "echo": return [Line(words.dropFirst().joined(separator: " "))]
        case "make": return Transcript.batch(1, of: 2) + Transcript.batch(2, of: 2)
        case "exit":
            let code = Int(words.dropFirst().first ?? "0") ?? 0
            DispatchQueue.main.async { [weak self] in self?.model?.exited(token, code: code) }
            return []
        default:
            return [Line([Span(text: "zsh: command not found: ", tone: .red), Span(text: first, tone: .red, bold: true)])]
        }
    }
}

enum Transcript {
    static let promptSpans = [Span(text: "ops@vos", tone: .brightGreen, bold: true), Span(text: ":", tone: .dim),
                              Span(text: "~/fleet", tone: .blue, bold: true), Span(text: " $ ", tone: .dim)]

    static func prompt(_ cmd: String) -> Line { Line(promptSpans + [Span(text: cmd, tone: .white)]) }

    private static func entry(_ mode: String, _ size: String, _ name: Span, _ extra: Span? = nil) -> Line {
        Line([Span(text: mode + " ", tone: .dim), Span(text: "ops ", tone: .fg), Span(text: size + " ", tone: .dim), name]
             + (extra.map { [$0] } ?? []))
    }

    static let ls: [Line] = [
        entry("drwxr-xr-x", "4.0K", Span(text: "apps/", tone: .blue, bold: true)),
        entry("drwxr-xr-x", "4.0K", Span(text: "deploy/", tone: .blue, bold: true)),
        entry("-rwxr-xr-x", "2.1K", Span(text: "rollout.sh", tone: .green, bold: true)),
        entry("-rw-r--r--", " 812", Span(text: "fleet.toml", tone: .fg)),
        entry("lrwxr-xr-x", "  18", Span(text: "current", tone: .cyan), Span(text: " -> 0.42.1", tone: .dim)),
    ]

    static let gitStatus: [Line] = [
        Line([Span(text: "On branch "), Span(text: "main", tone: .cyan, bold: true)]),
        Line("Ahead of 'origin/main' by 2 commits."),
        Line("Changes not staged for commit:"),
        Line([Span(text: "  modified: ", tone: .red), Span(text: "deploy/terminal.yml", tone: .red)]),
        Line([Span(text: "  new file: ", tone: .green), Span(text: "apps/term/app.json", tone: .green)]),
    ]

    /// A synthetic output batch: a build log with realistic colour, long enough to scroll.
    static func batch(_ n: Int, of total: Int) -> [Line] {
        let units = ["session", "relay", "pty", "lease", "resize", "scroll", "keymap", "palette", "toolbar", "strip",
                     "sheet", "alerts", "queue", "identity", "paste", "copy", "latest", "status", "launcher", "focus"]
        var out = [Line([Span(text: "==> ", tone: .blue, bold: true), Span(text: "batch \(n)/\(total)", tone: .white, bold: true),
                         Span(text: " build", tone: .dim)])]
        for (i, u) in units.enumerated() {
            let pct = String(format: "%3d", (i + 1) * 100 / units.count)
            let ms = 40 + (i * 37 + n * 11) % 400
            out.append(Line([Span(text: "[\(pct)%] ", tone: .dim), Span(text: "CC ", tone: .green),
                             Span(text: "\(u)_\(n).swift", tone: .fg), Span(text: " \(ms)ms", tone: .dim)]))
            if i == 7 { out.append(Line([Span(text: "warning: ", tone: .yellow, bold: true),
                                          Span(text: "'\(u)' is deprecated", tone: .yellow)])) }
        }
        out.append(Line([Span(text: "✓ ", tone: .brightGreen, bold: true),
                         Span(text: "batch \(n): 20 units, 1 warning", tone: .brightGreen)]))
        return out
    }

    static var demo: [Line] {
        [Line("Last login: Wed Dec 16 09:41", .dim), prompt("ls -l")] + ls + [prompt("git status")] + gitStatus
    }
}
