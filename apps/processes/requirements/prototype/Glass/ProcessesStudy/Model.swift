import Foundation

/// Boot, PID and start time: the provider's stable identity (decision 004).
struct Identity: Hashable {
    let boot: String
    let pid: Int
    let start: Int
}

struct Proc: Identifiable, Hashable {
    var identity: Identity
    var name: String
    var symbol: String
    var uid: Int
    var state: String
    var rssKB: Int
    var threads: Int
    var ticks: Int
    var rate: Int          // fixture only: ticks added per reading
    var parent: Int?
    var managed: Bool
    var id: Identity { identity }
    var pid: Int { identity.pid }
}

struct Machine {
    let logical: Int
    let load: (Double, Double, Double)
    let memTotalKB: Int
    let memAvailKB: Int
    let uptime: TimeInterval
    let kernel: String
    let arch: String
    let bootID: String?
}

enum Pane: String, CaseIterable, Identifiable, Hashable {
    case processes, machine
    var id: Self { self }
    var title: String { self == .processes ? "Processes" : "This Machine" }
    var symbol: String { self == .processes ? "list.bullet.rectangle" : "cpu" }
}

enum Route: Hashable { case pane(Pane), process(Identity) }

enum SortKey: String, CaseIterable, Identifiable {
    case cpu = "CPU Ticks", memory = "Memory", name = "Name", pid = "PID"
    var id: Self { self }
    var short: String { self == .cpu ? "CPU" : rawValue }
    func less(_ a: Proc, _ b: Proc) -> Bool {
        switch self {
        case .cpu: return a.ticks != b.ticks ? a.ticks > b.ticks : a.pid < b.pid
        case .memory: return a.rssKB != b.rssKB ? a.rssKB > b.rssKB : a.pid < b.pid
        case .name:
            let c = a.name.localizedCaseInsensitiveCompare(b.name)
            return c != .orderedSame ? c == .orderedAscending : a.pid < b.pid
        case .pid: return a.pid < b.pid
        }
    }
}

enum Op: String {
    case terminate, force
    var verb: String { self == .terminate ? "Terminate" : "Force Terminate" }
    func message(_ p: Pending) -> String {
        let who = "\(p.name)\nPID \(p.identity.pid) · started at tick \(p.identity.start)\n\(p.scope)\n\n"
        return who + (self == .terminate
            ? "Asks the process to quit. It may save its work or ignore the request."
            : "Stops the process immediately. It can’t save its work, and this cannot be undone.")
    }
}

/// One presented confirmation. Only this token can be confirmed.
struct Pending: Equatable {
    let token = UUID()
    let identity: Identity
    let name: String
    let op: Op
    let scope: String
}
struct Report: Equatable { let identity: Identity; let text: String; let ok: Bool }

enum Outcome: String, CaseIterable, Identifiable {
    case revoked = "Management Revoked"
    case permitted = "Permitted", refused = "Refused", vanished = "Vanishes", replaced = "Same PID, New Start"
    var id: Self { self }
}

enum Fmt {
    static func mem(_ kb: Int) -> String {
        ByteCountFormatter.string(fromByteCount: Int64(kb) * 1024, countStyle: .memory)
    }
    static func uptime(_ t: TimeInterval) -> String {
        let f = DateComponentsFormatter()
        f.allowedUnits = [.day, .hour, .minute]
        f.unitsStyle = .abbreviated
        return f.string(from: t) ?? "—"
    }
}

enum Fixtures {
    static let boot = "7f3a9c1e-2b44-4e0d-9a61-5c0b8e2d1f70"
    static let scope = "Operator scope: managed node services"
    static let longPID = 20416

    static func sample() -> [Proc] {
        func p(_ pid: Int, _ start: Int, _ name: String, _ sym: String, _ uid: Int, _ st: String,
               _ kb: Int, _ th: Int, _ ticks: Int, _ rate: Int, _ parent: Int?, _ managed: Bool) -> Proc {
            Proc(identity: Identity(boot: boot, pid: pid, start: start), name: name, symbol: sym, uid: uid,
                 state: st, rssKB: kb, threads: th, ticks: ticks, rate: rate, parent: parent, managed: managed)
        }
        return [
            p(1, 1, "init", "power", 0, "Sleeping", 12_288, 1, 8_412, 0, nil, false),
            p(412, 1_204, "neocloud-agent", "antenna.radiowaves.left.and.right", 0, "Sleeping", 48_200, 9, 182_340, 60, 1, false),
            p(918, 2_011, "nginx: master process", "network", 0, "Sleeping", 9_812, 1, 3_120, 2, 1, true),
            p(919, 2_090, "nginx: worker process", "network", 33, "Sleeping", 22_400, 1, 41_900, 800, 918, true),
            p(1748, 3_330, "postgres", "cylinder.split.1x2", 999, "Sleeping", 412_000, 12, 96_310, 600, 1, true),
            p(18442, 4_410_233, "indexer", "square.stack.3d.up", 1000, "Running", 1_240_000, 24, 120_800, 400, 1, true),
            p(longPID, 4_902_117, "distributed-telemetry-aggregation-worker-shard3",
              "chart.line.uptrend.xyaxis", 1000, "Running", 506_000, 31, 119_600, 1_200, 412, true),
            p(20703, 5_001_442, "sync-worker", "arrow.triangle.2.circlepath", 1000, "Sleeping", 148_000, 4, 22_000, 30, 9_999, true),
            p(12401, 3_998_120, "sh", "terminal", 1000, "Sleeping", 3_300, 1, 410, 0, 20703, false),
        ]
    }

    static let machine = Machine(logical: 8, load: (2.41, 1.87, 1.52), memTotalKB: 16_384_000,
                                 memAvailKB: 9_120_000, uptime: 274_320, kernel: "6.12.9",
                                 arch: "x86_64", bootID: boot)
}
