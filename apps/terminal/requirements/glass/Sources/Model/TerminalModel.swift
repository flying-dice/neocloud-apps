import Foundation
import Combine

enum StartError: Error, Equatable { case unavailable, refused(String) }

/// The provider: the operator-installed thing that opens a PTY. The study's only provider is synthetic.
protocol Provider: AnyObject {
    func open(_ completion: @escaping (Result<Token, StartError>) -> Void)
}

/// A question asked for one session. `action` makes every ask distinct, so an old answer cannot match a new ask.
struct PendingPaste: Equatable { let action: Int; let token: Token; let text: String; var lines: Int { Paste.lines(text) } }
struct PendingNew: Equatable { let action: Int; let token: Token }

/// One window, one session. Every delayed, confirmed or user-originated action carries the identity it was made for.
final class TerminalModel: ObservableObject {
    @Published private(set) var phase: Phase = .unavailable { didSet { if phase != oldValue { epoch += 1 } } }
    /// Bumped on every phase change. UI events capture it where they start; a stale one is refused.
    @Published private(set) var epoch = 0
    @Published private(set) var lines: [Line] = []
    @Published private(set) var echo = ""
    @Published private(set) var token: Token?
    @Published private(set) var held: [UInt8] = []
    /// Typing was refused because the held queue reached its bound during this outage.
    @Published private(set) var heldFull = false
    @Published private(set) var sentBytes = 0
    @Published private(set) var unseenBatches = 0
    @Published private(set) var size = GridSize(cols: 80, rows: 24)
    @Published private(set) var pendingPaste: PendingPaste?
    @Published private(set) var pendingNew: PendingNew?
    @Published private(set) var clipboard: String?
    @Published var following = true
    @Published var ctrlLatched = false
    @Published var selection: Int?
    @Published var notice: String?
    let prompt: [Span] = Transcript.promptSpans

    private(set) var suppressed: [Suppressed] = []
    private(set) var ignoredCompletions = 0
    /// Every byte submission from any input route, counted before any guard.
    private(set) var submitted = 0
    var heldLimit = 1 << 20
    let sink: Sink
    let provider: Provider
    let scheduler: Scheduler
    let scrollbackLimit = 5000
    private var attempt = 0
    private var actions = 0
    private var sentSize: GridSize?

    init(provider: Provider, sink: Sink, scheduler: Scheduler) {
        self.provider = provider
        self.sink = sink
        self.scheduler = scheduler
    }

    private func refuse(_ kind: Suppressed.Kind, _ t: Token?, _ bytes: [UInt8] = []) {
        suppressed.append(Suppressed(kind: kind, token: t, bytes: bytes))
    }

    // MARK: Starting

    var canRetry: Bool {
        if case .failed = phase { return true }
        return phase == .unavailable
    }

    /// Try Again, for the state the person saw when they tapped.
    func retry(epoch seen: Int) {
        guard seen == epoch, canRetry else { return refuse(.start, token) }
        open()
    }

    /// New Session from the bar, the menu or a state line. Asks first while a shell is live.
    func requestNewSession(epoch seen: Int) {
        guard seen == epoch, phase != .starting else { return refuse(.newSession, token) }
        if phase.isLive, let t = token {
            actions += 1
            pendingNew = PendingNew(action: actions, token: t)
        } else {
            open()
        }
    }

    /// Opens a session. A completion for an older attempt, or a second completion, is ignored.
    func open() {
        guard phase != .starting, !phase.isLive else { return }
        attempt += 1
        let mine = attempt
        lines = []; echo = ""; selection = nil; unseenBatches = 0; following = true
        token = nil; held = []; heldFull = false; sentSize = nil; pendingNew = nil; pendingPaste = nil
        ctrlLatched = false; notice = nil
        phase = .starting
        provider.open { [weak self] result in
            guard let self else { return }
            guard mine == self.attempt, self.phase == .starting else {
                self.ignoredCompletions += 1
                if case .success(let t) = result { self.refuse(.start, t) }
                return
            }
            switch result {
            case .success(let t):
                self.token = t
                self.phase = .running
                self.sendSize()
            case .failure(.unavailable): self.phase = .unavailable
            case .failure(.refused(let why)): self.phase = .failed(why)
            }
        }
    }

    // MARK: Input

    /// A key from any route. `expecting` is the session the route was showing when the key arrived.
    /// The Ctrl latch is consumed only by a key bound to the current live session. A stale key is counted and refused.
    func press(_ key: Key, expecting: Token?) {
        var key = key
        if ctrlLatched, expecting != nil, expecting == token, phase.isLive {
            ctrlLatched = false
            if case .text(let s) = key, s.count == 1, let c = s.first { key = .ctrl(c) }
        }
        send(key.bytes, expecting: expecting)
    }

    /// The strip's Ctrl key, for the session the strip was showing.
    func toggleCtrl(expecting: Token?) {
        guard expecting != nil, expecting == token, phase.isLive else { return refuse(.input, expecting) }
        ctrlLatched.toggle()
    }

    func send(_ bytes: [UInt8], expecting: Token?) {
        guard !bytes.isEmpty else { return }
        submitted += bytes.count
        guard let t = token, expecting == t else { return refuse(.input, expecting, bytes) }
        switch phase {
        case .running:
            following = true; unseenBatches = 0
            sentBytes += bytes.count
            sink.write(bytes, to: t)
        case .away where heldFull:
            refuse(.input, t, bytes)   // after the first overflow, every key is dropped until the outage ends
        case .away where held.count + bytes.count <= heldLimit:
            following = true; unseenBatches = 0
            held.append(contentsOf: bytes)
        case .away:
            heldFull = true
            refuse(.input, t, bytes)
        default:
            refuse(.input, t, bytes)
        }
    }

    // MARK: From the host (each checked against the current identity)

    private func current(_ t: Token, _ kind: Suppressed.Kind, _ bytes: [UInt8] = []) -> Bool {
        guard t == token, phase.isLive else { refuse(kind, t, bytes); return false }
        return true
    }

    func receive(_ batch: [Line], from t: Token) {
        guard current(t, .output, Array(batch.map(\.plain).joined(separator: "\n").utf8)) else { return }
        lines.append(contentsOf: batch)
        if lines.count > scrollbackLimit {
            let drop = lines.count - scrollbackLimit
            lines.removeFirst(drop)
            if let s = selection { selection = s >= drop ? s - drop : nil }
        }
        if !following { unseenBatches += 1 }
    }

    func setEcho(_ text: String, from t: Token) {
        guard current(t, .output) else { return }
        echo = text
    }

    func dropped(_ t: Token) {
        guard current(t, .drop) else { return }
        guard phase == .running else { return refuse(.drop, t) }
        phase = .away
    }

    /// Reconnect is delayed; it must not revive a session that ended or was revoked meanwhile.
    func scheduleReconnect(_ t: Token, after seconds: Double) {
        scheduler.after(seconds) { [weak self] in self?.reconnected(t) }
    }

    func reconnected(_ t: Token) {
        guard current(t, .reconnect) else { return }
        guard phase == .away else { return refuse(.reconnect, t) }
        phase = .running
        heldFull = false
        sendSize()
        if !held.isEmpty {
            let bytes = held
            held = []
            sentBytes += bytes.count
            sink.write(bytes, to: t)
        }
    }

    func exited(_ t: Token, code: Int) { finish(t, .exited(code), .exit) }
    func signalled(_ t: Token, _ name: String) { finish(t, .signal(name), .exit) }
    func revoked(_ t: Token) { finish(t, .revoked, .revoke) }
    func leaseEnded(_ t: Token) { finish(t, .ended, .lease) }
    func replaced(_ t: Token) { finish(t, .replaced, .replace) }

    private func finish(_ t: Token, _ end: Phase, _ kind: Suppressed.Kind) {
        guard current(t, kind) else { return }
        if !held.isEmpty { refuse(.input, t, held) }
        held = []; heldFull = false; echo = ""
        ctrlLatched = false; notice = nil
        pendingPaste = nil; pendingNew = nil
        phase = end
    }

    func providerWentAway() {
        guard !phase.isLive, phase != .starting else { return }
        token = nil; lines = []; echo = ""
        phase = .unavailable
    }

    // MARK: Size (held during an outage, the latest sent once on reconnect)

    func resize(_ new: GridSize) {
        size = new
        if phase == .running { sendSize() }
    }

    private func sendSize() {
        guard let t = token, sentSize != size else { return }
        sentSize = size
        sink.resize(size, for: t)
    }

    // MARK: Confirmations (each consumed once, for the ask still pending and the session still live)

    func cancel(_ ask: PendingNew) { if pendingNew == ask { pendingNew = nil } }
    func cancel(_ ask: PendingPaste) { if pendingPaste == ask { pendingPaste = nil } }

    func confirmNewSession(_ ask: PendingNew) {
        guard pendingNew == ask, ask.token == token, phase.isLive else { return refuse(.newSession, ask.token) }
        pendingNew = nil
        sink.close(ask.token)
        phase = .exited(0)
        open()
    }

    func requestPaste(_ text: String, epoch seen: Int) {
        guard seen == epoch, phase.isLive, let t = token else { return refuse(.paste, token, Paste.bytes(text)) }
        if Paste.lines(text) > 1 {
            actions += 1
            pendingPaste = PendingPaste(action: actions, token: t, text: text)
        } else {
            send(Paste.bytes(text), expecting: t)
        }
    }

    func confirmPaste(_ ask: PendingPaste) {
        guard pendingPaste == ask, ask.token == token, phase.isLive else {
            return refuse(.paste, ask.token, Paste.bytes(ask.text))
        }
        pendingPaste = nil
        send(Paste.bytes(ask.text), expecting: ask.token)
    }

    // MARK: Selection, copy and scroll

    var selectedText: String? { selection.flatMap { $0 < lines.count ? lines[$0].plain : nil } }

    /// Copy goes to a local synthetic clipboard; the study never writes the system pasteboard.
    @discardableResult func copySelection() -> String? {
        guard let text = selectedText else { return nil }
        clipboard = text
        selection = nil
        return text
    }

    func jumpToLatest() { following = true; unseenBatches = 0 }
    func scrolledBack() { following = false }
}
