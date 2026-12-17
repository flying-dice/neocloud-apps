import Foundation

/// Identity of one session. The host may reuse an id for a replacement, so the generation
/// is part of the identity: a late action from generation 1 must never touch generation 2.
struct Token: Equatable, Hashable, CustomStringConvertible {
    let id: String
    let generation: Int
    var description: String { "\(id)#\(generation)" }
}

enum Phase: Equatable {
    case unavailable, starting, running, away
    case exited(Int), signal(String), ended, replaced, revoked
    case failed(String)

    var isLive: Bool { self == .running || self == .away }
    /// Input is accepted (running) or held (away). Starting refuses input (design 003).
    var acceptsTyping: Bool { isLive }
    var isOver: Bool {
        switch self {
        case .exited, .signal, .ended, .replaced, .revoked: return true
        default: return false
        }
    }
    var name: String {
        switch self {
        case .unavailable: return "unavailable"
        case .starting: return "starting"
        case .running: return "running"
        case .away: return "away"
        case .exited(let c): return "exited \(c)"
        case .signal(let s): return "signal \(s)"
        case .ended: return "ended"
        case .replaced: return "replaced"
        case .revoked: return "revoked"
        case .failed: return "failed"
        }
    }
}

/// Deferred work. The app uses the main queue; tests advance a manual clock.
protocol Scheduler: AnyObject {
    func after(_ seconds: Double, _ work: @escaping () -> Void)
}

final class MainScheduler: Scheduler {
    let scale: Double
    init(scale: Double = 1) { self.scale = scale }
    func after(_ seconds: Double, _ work: @escaping () -> Void) {
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds * scale, execute: work)
    }
}

final class ManualScheduler: Scheduler {
    private var now: Double = 0
    private var jobs: [(at: Double, seq: Int, work: () -> Void)] = []
    private var seq = 0
    var pending: Int { jobs.count }

    func after(_ seconds: Double, _ work: @escaping () -> Void) {
        seq += 1
        jobs.append((now + seconds, seq, work))
    }

    func advance(by seconds: Double) {
        let end = now + seconds
        while let next = jobs.filter({ $0.at <= end }).min(by: { ($0.at, $0.seq) < ($1.at, $1.seq) }) {
            jobs.removeAll { $0.seq == next.seq }
            now = next.at
            next.work()
        }
        now = end
    }
}

/// Where accepted input goes. Nothing here leaves the device: the study's sink is a recorder
/// that hands bytes to the synthetic shell.
protocol Sink: AnyObject {
    func write(_ bytes: [UInt8], to token: Token)
    func resize(_ size: GridSize, for token: Token)
    func close(_ token: Token)
}

final class RecordingSink: Sink {
    private(set) var writes: [(token: Token, bytes: [UInt8])] = []
    private(set) var sizes: [(token: Token, size: GridSize)] = []
    private(set) var closed: [Token] = []
    var onWrite: (([UInt8], Token) -> Void)?

    var allBytes: [UInt8] { writes.flatMap(\.bytes) }
    func bytes(for token: Token) -> [UInt8] { writes.filter { $0.token == token }.flatMap(\.bytes) }

    func write(_ bytes: [UInt8], to token: Token) {
        writes.append((token, bytes))
        onWrite?(bytes, token)
    }
    func resize(_ size: GridSize, for token: Token) { sizes.append((token, size)) }
    func close(_ token: Token) { closed.append(token) }
}

/// Something the model refused to do because its identity no longer matched.
struct Suppressed: Equatable {
    enum Kind: String { case input, output, start, drop, reconnect, exit, revoke, replace, paste, newSession, lease }
    let kind: Kind
    let token: Token?
    let bytes: [UInt8]
}
