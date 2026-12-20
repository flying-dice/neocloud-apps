// The model: the programs and the machine, and the rules the stories set, with no SwiftUI, so -selftest can check them
// without a window. The sample data is copied into the web UI's tests/spec/fixtures.js in the API's shapes.
import Foundation

/// A program's state, as the node reports it (one letter, as ps does).
enum ProcState: String {
    case running = "R", sleeping = "S", idle = "I", waiting = "D", stopped = "T", zombie = "Z"
    var title: String {
        switch self {
        case .running: "Running"
        case .sleeping: "Sleeping"
        case .idle: "Idle"
        case .waiting: "Waiting for Disk"
        case .stopped: "Stopped"
        case .zombie: "Zombie"
        }
    }
}

/// Why a program can't be ended (story 010), each in one or two plain sentences, no codes.
enum Refusal: Equatable {
    case quit, system, tooSoon, zombie, own, released, reused, stale
    var reason: String {
        switch self {
        case .quit: "That program has quit."
        case .system: "This program belongs to a user with more rights than Processes. Ask an administrator to end it."
        case .tooSoon: "This program has only just started, so Processes can’t tell it apart from another one yet. Choose it again in a moment."
        case .zombie: "This program has exited, but the program that started it hasn’t cleared it. Only its parent can clear it."
        case .own: "Processes runs inside this program, so it can’t stop it."
        case .released: "Processes let go of this choice. Choose the program again to end it."
        case .reused: "Its PID now belongs to another program. Nothing was stopped."
        case .stale: "The last reading failed. Ending is available again after the next good reading."
        }
    }
}

/// The two ways to end a program (stories 007 and 008).
enum Ending: String, CaseIterable {
    case terminate, force
    var title: String { self == .terminate ? "Terminate" : "Force Terminate" }
}

/// One running program. `id` is the node's identity for it (boot, PID and start time): a new program that reuses the
/// PID has another id (decision 003).
struct Proc: Identifiable, Hashable {
    var id: String
    var pid: Int
    var ppid: Int?
    var name: String
    var user: String
    var state: ProcState
    /// Share of one core, in percent; nil until it has been measured twice (story 001).
    var cpu: Double?
    var memory: Int64
    var virtualMemory: Int64
    var threads: Int
    var elapsed: TimeInterval
    var command: String?
    var executable: String?
    /// Why it can't be ended, if it can't (the node's answer, story 010).
    var refusal: Refusal?
    /// It quit while it was open: it stays shown, marked (story 010).
    var hasQuit = false
}

enum SortKey: String, CaseIterable, Identifiable {
    case cpu, memory, pid, name
    var id: Self { self }
    var title: String {
        switch self {
        case .cpu: "CPU"
        case .memory: "Memory"
        case .pid: "PID"
        case .name: "Name"
        }
    }
}

/// How often the readings refresh, in seconds; 0 is never (story 004, decision 006).
enum Interval: Int, CaseIterable, Identifiable {
    case one = 1, two = 2, five = 5, never = 0
    var id: Self { self }
    var title: String {
        switch self {
        case .one: "Every Second"
        case .two: "Every 2 Seconds"
        case .five: "Every 5 Seconds"
        case .never: "Never"
        }
    }
}

/// The parts of the machine (stories 011 and 012).
enum Part: String, CaseIterable, Identifiable, Hashable {
    case processor, load, memory, swap, disks, network, about
    var id: Self { self }
    var title: String {
        switch self {
        case .processor: "Processor"
        case .load: "Load Average"
        case .memory: "Memory"
        case .swap: "Swap"
        case .disks: "Disks"
        case .network: "Network"
        case .about: "About This Machine"
        }
    }
    /// Only symbols the kit bundles, so the web UI shows the same.
    var symbol: String {
        switch self {
        case .processor: "cpu"
        case .load: "chart.bar"
        case .memory: "rectangle.split.3x1"
        case .swap: "arrow.2.circlepath"
        case .disks: "archivebox"
        case .network: "globe"
        case .about: "info.circle"
        }
    }
}

struct Machine {
    var name: String
    var system: String
    var kernel: String
    var architecture: String
    var uptime: TimeInterval
    /// Each core's use in percent; nil until measured twice.
    var cores: [Double]?
    var load: [Double]?
    var memoryTotal: Int64
    var memoryAvailable: Int64
    /// nil: the machine didn't report it.
    var swapTotal: Int64?
    var swapUsed: Int64?
    var diskTotal: Int64?
    var diskUsed: Int64?
    /// Bytes a second; nil until measured.
    var received: Double?
    var sent: Double?
    var endings: [Ending]

    var cpu: Double? { cores.map { $0.reduce(0, +) / Double(max($0.count, 1)) } }
}

enum Rules {
    /// Busiest, largest, lowest or A to Z; ties keep the lower PID first (story 003). A program with no CPU reading
    /// yet comes after those with one (story 001).
    static func sorted(_ list: [Proc], by key: SortKey) -> [Proc] {
        list.sorted { a, b in
            switch key {
            case .cpu:
                switch (a.cpu, b.cpu) {
                case let (x?, y?) where x != y: return x > y
                case (.some, nil): return true
                case (nil, .some): return false
                default: return a.pid < b.pid
                }
            case .memory: return a.memory != b.memory ? a.memory > b.memory : a.pid < b.pid
            case .pid: return a.pid < b.pid
            case .name:
                let order = a.name.localizedCaseInsensitiveCompare(b.name)
                return order != .orderedSame ? order == .orderedAscending : a.pid < b.pid
            }
        }
    }

    /// Name contains the text, ignoring case; or the PID starts with the digits (story 002).
    static func matches(_ proc: Proc, _ query: String) -> Bool {
        let text = query.trimmingCharacters(in: .whitespaces)
        if text.isEmpty { return true }
        if text.allSatisfy(\.isNumber), String(proc.pid).hasPrefix(text) { return true }
        return proc.name.localizedCaseInsensitiveContains(text)
    }

    /// The programs to show: matches in the chosen order, with the open program kept first when the search hides it.
    static func visible(_ list: [Proc], query: String, sort: SortKey, open: String?) -> (open: Proc?, rows: [Proc]) {
        let rows = sorted(list.filter { matches($0, query) }, by: sort)
        let hidden = open.flatMap { id in rows.contains { $0.id == id } ? nil : list.first { $0.id == id } }
        return (hidden, rows)
    }

    static func children(of proc: Proc, in list: [Proc]) -> [Proc] {
        list.filter { $0.ppid == proc.pid }.sorted { $0.pid < $1.pid }
    }

    /// B, KB, MB, GB, at most one decimal, no trailing .0 (story 001).
    static func bytes(_ value: Int64) -> String {
        let units = ["B", "KB", "MB", "GB", "TB"]
        var amount = Double(value), unit = 0
        while amount >= 1024 && unit < units.count - 1 { amount /= 1024; unit += 1 }
        let rounded = (amount * 10).rounded() / 10
        let text = rounded >= 100 || rounded == rounded.rounded() ? String(Int(rounded.rounded())) : String(format: "%.1f", rounded)
        return "\(text) \(units[unit])"
    }

    static func rate(_ value: Double) -> String { bytes(Int64(value)) + "/s" }

    static func percent(_ value: Double) -> String {
        value >= 100 || value == value.rounded() ? "\(Int(value.rounded()))%" : String(format: "%.1f%%", value)
    }

    static func duration(_ seconds: TimeInterval) -> String {
        let formatter = DateComponentsFormatter()
        formatter.allowedUnits = [.day, .hour, .minute, .second]
        formatter.unitsStyle = .full
        formatter.maximumUnitCount = 2
        return formatter.string(from: seconds) ?? ""
    }

    /// What the ending section says before anything is sent (stories 007 and 008).
    static func explanation(_ ending: Ending, _ proc: Proc) -> String {
        ending == .terminate
            ? "Asks \(proc.name) to quit. It can save its work first, or ignore the request."
            : "Stops \(proc.name) at once. It can’t save its work, and you can’t undo this."
    }

    /// The confirmation's question and message (stories 007, 008 and 017: it names the program and its PID).
    static func question(_ ending: Ending, _ proc: Proc) -> (title: String, message: String) {
        ending == .terminate
            ? ("Terminate \(proc.name)?", "PID \(proc.pid) is asked to quit. It can save its work first, or ignore the request.")
            : ("Force Terminate \(proc.name)?", "PID \(proc.pid) stops at once. It can’t save its work, and you can’t undo this.")
    }

    static func result(_ ending: Ending, _ proc: Proc) -> String {
        ending == .terminate ? "Asked \(proc.name) to quit." : "Stopped \(proc.name)."
    }
}

enum Sample {
    static let boot = "6764b2a1"
    static func p(_ pid: Int, _ ppid: Int?, _ name: String, _ user: String, _ state: ProcState, _ cpu: Double?, _ memMB: Double,
                  _ vmMB: Double, _ threads: Int, _ elapsed: TimeInterval, _ command: String?, _ exe: String?,
                  _ refusal: Refusal? = nil) -> Proc {
        Proc(id: "\(boot)-\(pid)-\(pid * 37 + 1200)", pid: pid, ppid: ppid, name: name, user: user, state: state, cpu: cpu,
             memory: Int64(memMB * 1_048_576), virtualMemory: Int64(vmMB * 1_048_576), threads: threads, elapsed: elapsed,
             command: command, executable: exe, refusal: refusal)
    }

    static let day: TimeInterval = 86_400
    static let processes: [Proc] = [
        p(1, nil, "systemd", "root", .sleeping, 0.1, 12.4, 166, 1, 3 * day + 15_120, "/sbin/init splash", "/usr/lib/systemd/systemd", .system),
        p(2, nil, "kthreadd", "root", .sleeping, 0, 0, 0, 1, 3 * day + 15_120, nil, nil, .system),
        p(331, 1, "systemd-journald", "root", .sleeping, 0.2, 38.1, 92, 1, 3 * day + 15_100, "/usr/lib/systemd/systemd-journald", "/usr/lib/systemd/systemd-journald", .system),
        p(388, 1, "neoc", "neocloud", .sleeping, 3.2, 186, 2_310, 14, 3 * day + 15_000, "/opt/neocloud/bin/neoc serve --config /etc/neocloud/node.toml", "/opt/neocloud/bin/neoc", .own),
        p(640, 1, "dockerd", "root", .sleeping, 1.8, 96.3, 2_048, 22, 3 * day + 14_900, "/usr/bin/dockerd -H fd:// --containerd=/run/containerd/containerd.sock", "/usr/bin/dockerd", .system),
        p(702, 1, "containerd", "root", .sleeping, 0.6, 52.8, 1_812, 16, 3 * day + 14_900, "/usr/bin/containerd", "/usr/bin/containerd", .system),
        p(760, 1, "cron", "root", .sleeping, 0, 2.9, 7, 1, 3 * day + 14_800, "/usr/sbin/cron -f", "/usr/sbin/cron", .system),
        p(820, 1, "sshd", "root", .sleeping, 0, 8.2, 15, 1, 3 * day + 14_800, "sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups", "/usr/sbin/sshd", .system),
        p(918, 1, "nginx", "root", .sleeping, 0, 9.6, 54, 1, 2 * day + 7_200, "nginx: master process /usr/sbin/nginx -g daemon on; master_process on;", "/usr/sbin/nginx", .system),
        p(919, 918, "nginx", "www-data", .sleeping, 2.1, 21.9, 56, 1, 2 * day + 7_200, "nginx: worker process", "/usr/sbin/nginx"),
        p(920, 918, "nginx", "www-data", .sleeping, 1.9, 21.4, 56, 1, 2 * day + 7_200, "nginx: worker process", "/usr/sbin/nginx"),
        p(1748, 1, "postgres", "postgres", .sleeping, 12.4, 402, 1_240, 12, 1 * day + 22_000, "/usr/lib/postgresql/16/bin/postgres -D /var/lib/postgresql/16/main -c config_file=/etc/postgresql/16/main/postgresql.conf", "/usr/lib/postgresql/16/bin/postgres"),
        p(1801, 1748, "postgres: checkpointer", "postgres", .sleeping, 0.3, 18.2, 1_240, 1, 1 * day + 21_990, "postgres: 16/main: checkpointer", "/usr/lib/postgresql/16/bin/postgres"),
        p(1802, 1748, "postgres: walwriter", "postgres", .sleeping, 0.2, 9.1, 1_240, 1, 1 * day + 21_990, "postgres: 16/main: walwriter", "/usr/lib/postgresql/16/bin/postgres"),
        p(1803, 1748, "postgres: autovacuum launcher", "postgres", .sleeping, 0.1, 7.7, 1_240, 1, 1 * day + 21_990, "postgres: 16/main: autovacuum launcher", "/usr/lib/postgresql/16/bin/postgres"),
        p(18442, 1, "indexer", "neo", .running, 64.0, 1_228.8, 3_400, 24, 5_400, "/home/neo/bin/indexer --watch /srv/data --threads 8", "/home/neo/bin/indexer"),
        p(20416, 388, "distributed-telemetry-aggregation-worker-shard3", "neo", .running, 118.5, 506, 2_900, 31, 2_700, "/opt/telemetry/bin/distributed-telemetry-aggregation-worker --shard 3 --upstream https://collector.internal:4317", "/opt/telemetry/bin/distributed-telemetry-aggregation-worker"),
        p(20703, 1, "sync-worker", "neo", .sleeping, 0.4, 148, 820, 4, 1_800, "/home/neo/.local/bin/sync-worker --interval 30", "/home/neo/.local/bin/sync-worker"),
        p(20711, 20703, "sync-worker", "neo", .zombie, 0, 0, 0, 1, 600, nil, nil, .zombie),
        p(21050, 820, "bash", "neo", .sleeping, 0, 5.4, 12, 1, 4_100, "-bash", "/usr/bin/bash"),
        p(21102, 21050, "htop", "neo", .sleeping, 0.9, 6.1, 14, 1, 3_900, "htop", "/usr/bin/htop"),
        p(22010, 21050, "python3", "neo", .running, nil, 31.5, 64, 1, 1, "python3 scripts/backfill.py --since 2026-12-01", "/usr/bin/python3.12", .tooSoon),
    ]

    static let machine = Machine(
        name: "node-01", system: "Ubuntu 24.04.1 LTS", kernel: "6.12.9", architecture: "x86_64", uptime: 3 * day + 15_120,
        cores: [72, 64, 58, 41, 33, 27, 18, 12], load: [2.41, 1.87, 1.52],
        memoryTotal: 17_179_869_184, memoryAvailable: 7_408_779_264,
        swapTotal: 2_147_483_648, swapUsed: 327_155_712, diskTotal: 549_755_813_888, diskUsed: 229_780_725_760,
        received: 1_258_291, sent: 348_160, endings: [.terminate, .force])
}

/// -selftest: each story criterion the model decides, PASS or FAIL.
enum SelfTest {
    static func run() -> Bool {
        var ok = true
        func check(_ name: String, _ pass: Bool) { print((pass ? "PASS " : "FAIL ") + name); ok = ok && pass }
        let all = Sample.processes
        let byCPU = Rules.sorted(all, by: .cpu)
        check("001 busiest first", byCPU.first?.name == "distributed-telemetry-aggregation-worker-shard3")
        check("001 CPU can exceed 100%", Rules.percent(118.5) == "118%" || Rules.percent(118.5) == "119%" || Rules.percent(118.5) == "118.5%")
        check("001 no CPU yet sorts after readings", byCPU.last?.cpu == nil)
        check("001 memory in plain units, one decimal", Rules.bytes(402 * 1_048_576) == "402 MB" && Rules.bytes(Int64(1.2 * 1_073_741_824)) == "1.2 GB" && Rules.bytes(512) == "512 B")
        check("002 name contains, ignoring case", Rules.matches(all[11], "POST"))
        check("002 PID starts with digits", Rules.matches(all[11], "17") && !Rules.matches(all[11], "74"))
        check("002 blank shows all", all.allSatisfy { Rules.matches($0, " ") })
        let hidden = Rules.visible(all, query: "nginx", sort: .cpu, open: all[11].id)
        check("002 open program kept when hidden", hidden.open?.pid == 1748 && hidden.rows.allSatisfy { $0.name == "nginx" })
        check("002 matches keep the order", hidden.rows.map(\.pid) == [919, 920, 918])
        check("003 ties by lower PID", Rules.sorted(all, by: .cpu).filter { $0.cpu == 0 }.map(\.pid) == [2, 760, 820, 918, 20711, 21050])
        check("003 name A to Z ignoring case", Rules.sorted(all, by: .name).first?.name == "bash")
        check("003 memory largest first", Rules.sorted(all, by: .memory).first?.pid == 18442)
        check("006 children by PID", Rules.children(of: all[11], in: all).map(\.pid) == [1801, 1802, 1803])
        check("007 result names the program", Rules.result(.terminate, all[11]) == "Asked postgres to quit.")
        check("008 result names the program", Rules.result(.force, all[11]) == "Stopped postgres.")
        check("010 reasons carry no codes", [Refusal.quit, .system, .tooSoon, .zombie, .own, .released, .reused, .stale].allSatisfy {
            !$0.reason.contains("_") && $0.reason.split(separator: ".").count <= 2 })
        check("017 confirmation names program and PID", Rules.question(.force, all[11]).title.contains("postgres") && Rules.question(.force, all[11]).message.contains("1748"))
        return ok
    }
}
