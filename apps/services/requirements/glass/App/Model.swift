import SwiftUI

enum ServiceState: String, CaseIterable {
    case running, starting, stopped, failed, unknown
    var word: String { rawValue.capitalized }
    var glyph: String {
        switch self {
        case .running: "play.fill"
        case .starting: "arrow.clockwise"
        case .stopped: "stop.fill"
        case .failed: "exclamationmark.triangle.fill"
        case .unknown: "questionmark"
        }
    }
    /// Status inks per appearance; text uses the ink, glyph tiles use ink fill with background-coloured glyph.
    var ink: Color {
        let c = Ink.dyn
        switch self {
        case .running: return c(0x0B6B34, 0x5FD98A)
        case .starting: return c(0x1F4FB8, 0x8DB4FF)
        case .stopped: return c(0x4A4F57, 0xC4C8CF)
        case .failed: return c(0xB3261E, 0xFF8A80)
        case .unknown: return c(0x8A4B00, 0xFFC266)
        }
    }
    var alerting: Bool { self == .failed || self == .unknown }
}

/// Reading inks measured against the selection fill as well as grouped rows (≥ 4.5:1 both appearances).
enum Ink {
    static func dyn(_ l: UInt32, _ d: UInt32) -> Color {
        Color(UIColor { $0.userInterfaceStyle == .dark ? UIColor(hex: d) : UIColor(hex: l) })
    }
    static let meta = dyn(0x48484D, 0xC7C7CC)        // metadata, counts, reasons, Not Available
    static let selection = dyn(0xE3EBF7, 0x2A3442)   // cool selection fill: lighter in light, darker in dark
}

extension UIColor {
    convenience init(hex: UInt32) {
        self.init(red: CGFloat(hex >> 16 & 0xFF) / 255, green: CGFloat(hex >> 8 & 0xFF) / 255,
                  blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    }
}

/// One reading from the qualified provider: load/activity state, reason, start mode, description.
/// Program, arguments, working directory, environment, user and unit file are never reported.
struct Service: Identifiable, Equatable {
    let id: String          // immutable identity; a re-registered name gets a new id
    var revision: Int
    var name: String
    var summary: String?    // nil when the unit could not be read
    var symbol: String
    var state: ServiceState
    var reason: String
    var auto: Bool?
    var readable: Bool { state != .unknown }
}

enum Filter: String, CaseIterable, Identifiable {
    case all, running, stopped, failed, auto
    var id: String { rawValue }
    var title: String {
        switch self {
        case .all: "All Services"
        case .running: "Running"
        case .stopped: "Stopped"
        case .failed: "Failed"
        case .auto: "Start Automatically"
        }
    }
    var symbol: String {
        switch self {
        case .all: "square.stack.3d.up"
        case .running: "play.circle"
        case .stopped: "stop.circle"
        case .failed: "exclamationmark.triangle"
        case .auto: "power"
        }
    }
    func matches(_ s: Service) -> Bool {
        switch self {
        case .all: true
        case .running: s.state == .running || s.state == .starting   // Running includes Starting (015)
        case .stopped: s.state == .stopped
        case .failed: s.state == .failed
        case .auto: s.auto == true
        }
    }
}

enum Catalog {
    static let queryLimit = 200

    static func counts(_ all: [Service]) -> [Filter: Int] {
        Dictionary(uniqueKeysWithValues: Filter.allCases.map { f in (f, all.filter(f.matches).count) })
    }

    /// Story 001: "N running of M" for All and Start Automatically, "N services" for a state filter.
    static func summary(_ all: [Service], filter: Filter) -> String {
        let scope = all.filter(filter.matches)
        if scope.isEmpty { return "No services" }
        switch filter {
        case .all, .auto: return "\(scope.filter(Filter.running.matches).count) running of \(scope.count)"
        default: return scope.count == 1 ? "1 service" : "\(scope.count) services"
        }
    }

    /// Visible rows: filter + search by name or description, natural order. The open service stays (009).
    static func visible(_ all: [Service], filter: Filter, query: String, pinned: String?) -> [Service] {
        let q = query.trimmingCharacters(in: .whitespaces)
        return all.filter { s in
            let matchesQuery = q.isEmpty || s.name.localizedCaseInsensitiveContains(q)
                || (s.summary?.localizedCaseInsensitiveContains(q) ?? false)
            return (filter.matches(s) && matchesQuery) || s.id == pinned
        }.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }
}

struct Flags {
    var installed = false, empty = false, loading = false, unavailable = false
    var failed = false, stale = false, removed = false, emptyFilter = false, long = false, slow = false
    var width: CGFloat?, height: CGFloat?

    static let current = Flags(ProcessInfo.processInfo.arguments)
    init(_ a: [String] = []) {
        func has(_ f: String) -> Bool { a.contains("-" + f) }
        func num(_ f: String) -> CGFloat? {
            guard let i = a.firstIndex(of: "-" + f), i + 1 < a.count, let v = Double(a[i + 1]) else { return nil }
            return v
        }
        installed = has("installed"); empty = has("empty"); loading = has("loading")
        unavailable = has("unavailable"); failed = has("failed"); stale = has("stale")
        removed = has("removed"); emptyFilter = has("emptyFilter"); long = has("long"); slow = has("slow")
        width = num("width"); height = num("height")
    }
    /// Scripted cases advance only on manual reads, so polling never changes what a test sees.
    var scripted: Bool { failed || stale || removed || unavailable || loading }
}

enum ProviderError: Error, Equatable {
    case noManager(String), failed(String)
}

/// Fixture-backed stand-in for the qualified read routes. Read-only.
final class FixtureProvider {
    let flags: Flags
    private(set) var reads = 0
    private var manualReads = 0
    init(flags: Flags) { self.flags = flags }

    var delay: Duration { flags.slow ? .seconds(3) : .milliseconds(450) }

    /// Read n (1 = launch): -failed fails 1; -stale fails 2 then recovers;
    /// -removed drops index-worker on 2 and returns a new service of that name on 3.
    func read(manual: Bool) throws -> [Service] {
        reads += 1
        if manual { manualReads += 1 }
        if flags.unavailable { throw ProviderError.noManager("The service manager is not running on this machine (systemd was not booted).") }
        if flags.failed && reads == 1 { throw ProviderError.failed("The provider did not answer within 10 seconds.") }
        if flags.stale && reads == 2 { throw ProviderError.failed("The provider did not answer within 10 seconds.") }
        if flags.empty { return [] }
        var list = Self.base(long: flags.long)
        if flags.emptyFilter { list.removeAll { $0.state == .failed } }
        if manualReads >= 1, let i = list.firstIndex(where: { $0.state == .starting }) {
            list[i].state = .running; list[i].reason = "Active for a few seconds"; list[i].revision += 1
        }
        if flags.removed && reads >= 2 {
            list.removeAll { $0.name == "index-worker" }
            if reads >= 3 {
                list.append(Service(id: "index-worker#2", revision: 1, name: "index-worker",
                                    summary: "Refreshes the workspace search index.", symbol: "magnifyingglass",
                                    state: .stopped, reason: "Inactive since it was registered", auto: false))
            }
        }
        return list
    }

    static func base(long: Bool) -> [Service] {
        func s(_ n: String, _ d: String?, _ sym: String, _ st: ServiceState, _ r: String, _ auto: Bool?) -> Service {
            Service(id: n, revision: 1, name: n, summary: d, symbol: sym, state: st, reason: r, auto: auto)
        }
        var list = [
            s("archive-sync", "Copies nightly backups to cold storage.", "archivebox", .stopped, "Last finished at 02:02", true),
            s("atlas-gateway", "Routes traffic to workspace apps.", "point.3.connected.trianglepath.dotted", .running, "Active for 6 hours", true),
            s("disk-watch", "Checks storage health and free space.", "internaldrive", .running, "Active for 2 days", true),
            s("index-worker", "Refreshes the workspace search index.", "magnifyingglass", .failed, "Exited with code 1 at 09:34", true),
            s("mail-queue", "Delivers outbound notifications.", "envelope", .running, "Active for 6 hours", true),
            s("preview-server", "Serves local previews on request.", "macwindow", .stopped, "Stopped at 08:12", false),
            s("cache-relay", "Opens the relay to the shared build cache.", "arrow.left.arrow.right", .starting, "Activating since 09:41", true),
            s("cert-renewer", nil, "questionmark.square.dashed", .unknown, "The provider could not read this unit: access denied.", nil),
        ]
        if long {
            list.append(s(String(repeating: "very-long-service-name-", count: 8) + "end",
                          String(repeating: "A long description that must wrap rather than clip. ", count: 5),
                          "doc.text", .running, "Active for 3 minutes", false))
        }
        return list
    }
}
