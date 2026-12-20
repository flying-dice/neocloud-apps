// The prototype's data and rules, apart from the views: Foundation and Observation only, so -selftest can check every
// story's rules without a window. The same sample data goes into the web UI's tests/spec/fixtures.js, in the API's
// shapes. Nothing is contacted: the server, Docker and the log are simulated.
import Foundation
import Observation

// MARK: Records

/// One name and one address the server answers with. A name with several addresses is several records.
struct DnsRecord: Identifiable, Hashable {
    let id: Int
    var name: String
    var address: String
    /// Also answers for every name under it (*.name).
    var subdomains = false
    var isIPv6: Bool { address.contains(":") }
    /// What the server answers for: the name, and *.name when it answers for everything under it.
    var answers: [String] { subdomains ? [name, "*." + name] : [name] }
    /// The row's second line: the address, and the names under it when it answers for them (story 003).
    var subtitle: String { subdomains ? "\(address) · Also *.\(name)" : address }
}

// MARK: Rules (stories 004, 007, 010, 014)

enum Rules {
    static let maxRecords = 500
    static let maxUpstreams = 8

    /// The one spelling of an address, or nil: IPv4 with no leading zeros, IPv6 in its shortest form, lower case.
    static func address(_ input: String) -> String? {
        let text = input.trimmingCharacters(in: .whitespaces)
        guard !text.isEmpty, text.count <= 45,
              text.unicodeScalars.allSatisfy({ "0123456789abcdefABCDEF:.".unicodeScalars.contains($0) }) else { return nil }
        if text.contains(":") {
            var buf = in6_addr()
            guard inet_pton(AF_INET6, text, &buf) == 1 else { return nil }
            var out = [CChar](repeating: 0, count: Int(INET6_ADDRSTRLEN))
            guard inet_ntop(AF_INET6, &buf, &out, socklen_t(out.count)) != nil else { return nil }
            return String(decoding: out.prefix { $0 != 0 }.map { UInt8(bitPattern: $0) }, as: UTF8.self).lowercased()
        }
        let parts = text.split(separator: ".", omittingEmptySubsequences: false)
        guard parts.count == 4 else { return nil }
        for part in parts {
            guard !part.isEmpty, part.count <= 3, part.allSatisfy(\.isNumber), !(part.count > 1 && part.first == "0"),
                  let value = Int(part), value <= 255 else { return nil }
        }
        return text
    }

    /// The stored spelling of a name: lower case, without a trailing dot.
    static func name(_ input: String) -> String {
        var name = input.trimmingCharacters(in: .whitespaces).lowercased()
        if name.hasSuffix(".") { name.removeLast() }
        return name
    }

    static func nameProblem(_ input: String) -> String? {
        let text = input.trimmingCharacters(in: .whitespaces)
        if text.isEmpty { return nil }
        let name = name(text)
        if name.contains(":") || address(name) != nil { return "That’s an address. Put it in Address, and a name here, like nas.home." }
        if name.count > 253 { return "A name is at most 253 characters." }
        for label in name.split(separator: ".", omittingEmptySubsequences: false) {
            if label.count > 63 { return "At most 63 characters between dots." }
            let allowed = !label.isEmpty && label.first != "-" && label.last != "-"
                && label.unicodeScalars.allSatisfy { CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyz0123456789-").contains($0) }
            if !allowed { return "Only letters, digits, hyphens and dots, like nas.home." }
        }
        return nil
    }

    static func addressProblem(_ input: String) -> String? {
        let text = input.trimmingCharacters(in: .whitespaces)
        if text.isEmpty { return nil }
        return address(text) == nil ? "Not an IP address. Use one like 192.168.1.10 or fd00::10." : nil
    }

    static func portProblem(_ input: String) -> String? {
        let text = input.trimmingCharacters(in: .whitespaces)
        guard !text.isEmpty, text.allSatisfy(\.isASCII), text.allSatisfy(\.isNumber), let value = Int(text),
              (1...65535).contains(value) else { return "A number from 1 to 65535." }
        return nil
    }

    /// The first upstream entry that is not an address, named; or too many.
    static func upstreamProblem(_ entries: [String]) -> String? {
        var seen: [String] = []
        for entry in entries.map({ $0.trimmingCharacters(in: .whitespaces) }) where !entry.isEmpty {
            guard let address = address(entry) else { return "Not an IP address: \(entry)." }
            if !seen.contains(address) { seen.append(address) }
        }
        return seen.count > maxUpstreams ? "Use at most \(maxUpstreams) upstream servers." : nil
    }

    /// The entries as stored: each address in its one spelling, repeats collapsed, order kept, blanks dropped.
    static func upstreams(_ entries: [String]) -> [String] {
        var out: [String] = []
        for entry in entries { if let a = address(entry), !out.contains(a) { out.append(a) } }
        return out
    }

    /// Empty means this machine; otherwise unix://, tcp:// or ssh://, or host:port.
    static func dockerProblem(_ input: String) -> String? {
        let text = input.trimmingCharacters(in: .whitespaces)
        if text.isEmpty { return nil }
        let pattern = #"^(unix:///\S+|(tcp|ssh)://[A-Za-z0-9._@\-\[\]:]+(:\d{1,5})?|[A-Za-z0-9.\-]+:\d{1,5})$"#
        return text.range(of: pattern, options: .regularExpression) == nil ? "The address is not one Docker can be reached at." : nil
    }

    /// Names by label, in natural number order (host2 before host10), then IPv4 before IPv6, then by address.
    static func sorted(_ records: [DnsRecord]) -> [DnsRecord] {
        records.sorted { a, b in
            if a.name != b.name {
                return a.name.split(separator: ".").lexicographicallyPrecedes(b.name.split(separator: ".")) {
                    String($0).localizedStandardCompare(String($1)) == .orderedAscending
                }
            }
            if a.isIPv6 != b.isIPv6 { return !a.isIPv6 }
            return a.address.localizedStandardCompare(b.address) == .orderedAscending
        }
    }

    static func matching(_ records: [DnsRecord], _ query: String) -> [DnsRecord] {
        let q = query.trimmingCharacters(in: .whitespaces).lowercased()
        guard !q.isEmpty else { return records }
        return records.filter { $0.name.contains(q) || $0.address.contains(q) }
    }

    /// "6 Names, 7 Addresses": what is shown, counted.
    static func count(_ records: [DnsRecord]) -> String {
        let names = Set(records.map(\.name)).count, addresses = records.count
        return "\(names) \(names == 1 ? "Name" : "Names"), \(addresses) \(addresses == 1 ? "Address" : "Addresses")"
    }
}

// MARK: The server

/// Why a server that is wanted on is not answering (story 006).
enum Trouble: Equatable {
    case notRunning, olderSettings, restarting
    var title: String {
        switch self {
        case .notRunning: "The Server Isn’t Running"
        case .olderSettings: "The Server Is Running With Older Settings"
        case .restarting: "The Server Keeps Restarting"
        }
    }
    /// When Docker gave no words of its own.
    var fallback: String {
        switch self {
        case .notRunning: "Its container stopped."
        case .olderSettings: "Its container was made before the last change."
        case .restarting: "Its log says why."
        }
    }
}

enum ServerState: Equatable {
    /// `remaking`: running with older settings while it is made again with the new ones (a change under way).
    /// `unavailable`: this host can't run a DNS server at all (story 016).
    case off, turningOn, turningOff, answering, remaking, trouble(Trouble, reason: String?), dockerUnreachable, unavailable

    /// The status in words: the only way it is shown (story 001).
    func sentence(port: Int) -> String {
        switch self {
        case .off: "Off"
        case .turningOn: "Turning on…"
        case .turningOff: "Turning off…"
        case .answering: "Answering on port \(port)"
        case .remaking: "Running with older settings, updating…"
        case .trouble(.restarting, _): "Restarting"
        case .trouble(.olderSettings, _): "Running with older settings"
        case .trouble: "Not running"
        case .dockerUnreachable: "Docker can’t be reached"
        case .unavailable: "Not available on this host"
        }
    }
    var wantedOn: Bool { self != .off && self != .turningOff && self != .unavailable }
    var busy: Bool { self == .turningOn || self == .turningOff || self == .remaking }
    /// The switch can't be used: a change is under way, Docker can't be reached, or no server can run here.
    var switchDisabled: Bool { busy || self == .dockerUnreachable || self == .unavailable }
}

/// What the person is told when the server is wanted on but not answering (story 006), or Docker can't be reached
/// (story 010); nil while it is off, answering, changing, or can't run here. The same words on the DNS page and at the
/// top of Names.
struct Problem: Equatable {
    var title: String
    var reason: String
    /// A sentence under the group (Docker: that nothing is lost).
    var note: String?
    var choosesDocker: Bool
}

struct Settings: Equatable {
    var port = 53
    var upstreams = ["1.1.1.1", "9.9.9.9"]
    var logEveryQuestion = false
    /// nil: this machine.
    var docker: String? = nil
}

// MARK: The store

@Observable
final class Store {
    var records: [DnsRecord]
    var settings = Settings()
    var state: ServerState = .answering
    /// The names could not be read (the node did not answer).
    var loadFailed = false
    /// The search text over the names (story 014).
    var query = ""
    /// The server has had a container since it was first turned on (story 009).
    var hasContainer = true
    /// Names removed by an agent or another window, kept so a detail open on one can say what went (story 015).
    var removedElsewhere: [Int: DnsRecord] = [:]
    private var nextID: Int

    init(records: [DnsRecord] = Sample.records) {
        self.records = Rules.sorted(records)
        nextID = (records.map(\.id).max() ?? 0) + 1
    }

    var shown: [DnsRecord] { Rules.matching(records, query) }
    func record(_ id: Int?) -> DnsRecord? { records.first { $0.id == id } }
    /// The name's other addresses, for its detail (story 003).
    func others(of record: DnsRecord) -> [DnsRecord] { records.filter { $0.name == record.name && $0.id != record.id } }
    var nameCount: Int { Set(records.map(\.name)).count }

    enum AddResult: Equatable { case added(Int), refused(String) }

    /// Adds a name (story 004). Problems with the fields are refused before this; the store refuses repeats and the 501st.
    func add(name rawName: String, address rawAddress: String, subdomains: Bool) -> AddResult {
        if let problem = Rules.nameProblem(rawName) ?? Rules.addressProblem(rawAddress) { return .refused(problem) }
        let name = Rules.name(rawName)
        guard let address = Rules.address(rawAddress), !name.isEmpty else { return .refused("Give a name and an address.") }
        if records.contains(where: { $0.name == name && $0.address == address }) {
            return .refused("\(name) already answers with \(address).")
        }
        if records.count >= Rules.maxRecords { return .refused("The server holds 500 names. Delete one to add another.") }
        let record = DnsRecord(id: nextID, name: name, address: address, subdomains: subdomains)
        nextID += 1
        records = Rules.sorted(records + [record])
        // Shown even when the search would have hidden it.
        if !Rules.matching([record], query).contains(record) { query = "" }
        return .added(record.id)
    }

    /// Deletes one name and address (story 005).
    func delete(_ id: Int) { records.removeAll { $0.id == id } }

    /// A name removed by an agent or another window (story 015): it goes from the list, and is remembered so a detail
    /// open on it can say what was removed.
    func removeElsewhere(_ id: Int) {
        guard let record = record(id) else { return }
        removedElsewhere[id] = record
        records.removeAll { $0.id == id }
    }

    /// What the person is told about a server that can't answer (stories 006, 010).
    var problem: Problem? {
        switch state {
        case .trouble(let trouble, let reason):
            Problem(title: trouble.title, reason: reason ?? trouble.fallback, note: nil, choosesDocker: false)
        case .dockerUnreachable:
            Problem(title: "Docker Can’t Be Reached", reason: "\(dockerTitle) didn’t answer.",
                    note: "Your names and settings are kept. The server runs again once Docker answers.", choosesDocker: true)
        default: nil
        }
    }

    /// Turns the server on or off (story 002). The change takes a moment; names and settings are untouched.
    func setOn(_ on: Bool) {
        guard !state.switchDisabled else { return }
        state = on ? .turningOn : .turningOff
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [self] in
            state = on ? .answering : .off
            if on { hasContainer = true }
        }
    }

    /// Makes the server again and starts it (story 006).
    func retry() {
        state = .turningOn
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [self] in state = .answering }
    }

    /// A setting saved while the server is on remakes it (story 007).
    private func remake() {
        guard state.wantedOn, state != .dockerUnreachable, state != .unavailable else { return }
        state = .remaking
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [self] in state = .answering }
    }

    func savePort(_ text: String) {
        guard Rules.portProblem(text) == nil, let port = Int(text.trimmingCharacters(in: .whitespaces)) else { return }
        settings.port = port
        remake()
    }
    func saveUpstreams(_ entries: [String]) {
        guard Rules.upstreamProblem(entries) == nil else { return }
        settings.upstreams = Rules.upstreams(entries)
        remake()
    }
    func setLogEveryQuestion(_ on: Bool) {
        settings.logEveryQuestion = on
        remake()
    }
    func connectDocker(_ text: String) {
        guard Rules.dockerProblem(text) == nil else { return }
        let address = text.trimmingCharacters(in: .whitespaces)
        settings.docker = address.isEmpty ? nil : address
        state = .turningOn
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [self] in state = .answering }
    }

    /// The server's own lines (story 009): its start-up, then each question when every question is logged.
    var log: [String] {
        var lines = [
            "[INFO] plugin/reload: Running configuration SHA512 = 9f2c41e07b5d",
            ".:\(settings.port)",
            "CoreDNS-1.11.3",
            "linux/arm64, go1.22.7, a6338e9",
        ]
        if settings.logEveryQuestion {
            lines += [
                "[INFO] 192.168.1.15:52311 - 4412 \"A IN plex.home. udp 27 false 512\" NOERROR qr,aa,rd 76 0.000184s",
                "[INFO] 192.168.1.15:52311 - 4413 \"AAAA IN plex.home. udp 27 false 512\" NOERROR qr,aa,rd 88 0.000121s",
                "[INFO] 192.168.1.23:40112 - 118 \"A IN files.lab.home. udp 32 false 512\" NOERROR qr,aa,rd 80 0.000097s",
                "[INFO] 192.168.1.30:5353 - 9 \"A IN example.com. udp 29 false 512\" NOERROR qr,rd,ra 74 0.021352s",
            ]
        }
        return lines
    }

    var dockerTitle: String { settings.docker ?? "This Machine" }
}

// MARK: Sample data

enum Sample {
    /// Rich enough for every story: several addresses for one name, IPv6, a name that answers for everything under it,
    /// long names, and numbers in names (host2 before host10).
    static let records: [DnsRecord] = [
        DnsRecord(id: 1, name: "host2.home", address: "192.168.1.52"),
        DnsRecord(id: 2, name: "host10.home", address: "192.168.1.60"),
        DnsRecord(id: 3, name: "lab.home", address: "10.0.0.5", subdomains: true),
        DnsRecord(id: 4, name: "media-server-livingroom.home", address: "192.168.1.40"),
        DnsRecord(id: 5, name: "nas.home", address: "192.168.1.10"),
        DnsRecord(id: 6, name: "nas.home", address: "fd00::10"),
        DnsRecord(id: 7, name: "plex.home", address: "192.168.1.20"),
        DnsRecord(id: 8, name: "plex.home", address: "192.168.1.21"),
        DnsRecord(id: 9, name: "plex.home", address: "fd00::20"),
        DnsRecord(id: 10, name: "printer.home", address: "192.168.1.30"),
    ]
}

// MARK: Self test (-selftest): each story's rules, without a window

enum SelfTest {
    static func run() -> Bool {
        var failures = 0
        func check(_ label: String, _ ok: Bool) {
            print((ok ? "PASS " : "FAIL ") + label)
            if !ok { failures += 1 }
        }
        let store = Store()
        check("003 sorted by name in natural order: host2 before host10",
              store.records.map(\.name).firstIndex(of: "host2.home")! < store.records.map(\.name).firstIndex(of: "host10.home")!)
        check("003 IPv4 before IPv6 within a name", store.records.filter { $0.name == "nas.home" }.map(\.address) == ["192.168.1.10", "fd00::10"])
        check("003 count says names and addresses", Rules.count(store.records) == "7 Names, 10 Addresses")
        check("003 a name with several addresses lists the others", store.others(of: store.record(7)!).count == 2)
        check("004 name stored lower case without trailing dot", Rules.name("NAS.Home.") == "nas.home")
        check("004 IPv6 in one spelling", Rules.address("fd00:0:0:0:0:0:0:12") == "fd00::12")
        check("004 IPv4 with a leading zero refused", Rules.address("192.168.001.010") == nil)
        check("004 an address in the name field says where it belongs", Rules.nameProblem("192.168.1.5")?.contains("Put it in Address") == true)
        check("004 a bad name says what to do", Rules.nameProblem("nas_home") == "Only letters, digits, hyphens and dots, like nas.home.")
        check("004 same name and address refused", store.add(name: "plex.home", address: "fd00:0::20", subdomains: false) == .refused("plex.home already answers with fd00::20."))
        if case .added(let id) = store.add(name: "Plex.Home.", address: "192.168.1.22", subdomains: false) {
            check("004 the same name with another address is added", store.record(id)?.name == "plex.home")
        } else { check("004 the same name with another address is added", false) }
        let full = Store(records: (1...500).map { DnsRecord(id: $0, name: "h\($0).home", address: "10.0.\($0 / 256).\($0 % 256)") })
        check("004 the 501st record refused", full.add(name: "one-more.home", address: "10.9.9.9", subdomains: false)
              == .refused("The server holds 500 names. Delete one to add another."))
        store.query = "printer"
        if case .added(let id) = store.add(name: "tv.home", address: "192.168.1.70", subdomains: false) {
            check("004 a new name is shown even when the search would hide it", store.shown.contains { $0.id == id })
        } else { check("004 a new name is shown even when the search would hide it", false) }
        store.delete(8)
        check("005 delete removes that name and address only", store.record(8) == nil && store.record(7) != nil && store.record(9) != nil)
        check("007 port 0 refused", Rules.portProblem("0") == "A number from 1 to 65535.")
        check("007 port 65535 accepted", Rules.portProblem("65535") == nil)
        check("007 upstream repeats collapse, order kept", Rules.upstreams(["9.9.9.9", "1.1.1.1", "9.9.9.9"]) == ["9.9.9.9", "1.1.1.1"])
        check("007 upstream entry that is not an address is named", Rules.upstreamProblem(["1.1.1.1", "dns.google"]) == "Not an IP address: dns.google.")
        check("007 at most 8 upstream servers", Rules.upstreamProblem((1...9).map { "10.0.0.\($0)" }) == "Use at most 8 upstream servers.")
        check("007 no upstream servers is allowed", Rules.upstreamProblem([]) == nil)
        check("010 empty Docker address means this machine", Rules.dockerProblem("") == nil)
        check("010 tcp Docker address accepted", Rules.dockerProblem("tcp://192.168.1.5:2375") == nil)
        check("010 nonsense Docker address refused", Rules.dockerProblem("my docker") == "The address is not one Docker can be reached at.")
        check("014 search ignores case and matches addresses", Rules.matching(Store().records, "FD00").count == 2)
        check("001 status in words", ServerState.answering.sentence(port: 53) == "Answering on port 53")
        check("001 every state has its own words", Set([ServerState.off, .turningOn, .turningOff, .answering, .remaking,
              .trouble(.notRunning, reason: nil), .trouble(.olderSettings, reason: nil), .trouble(.restarting, reason: nil),
              .dockerUnreachable, .unavailable].map { $0.sentence(port: 53) }).count == 10)
        let server = Store()
        for quiet in [ServerState.off, .turningOn, .turningOff, .remaking, .answering, .unavailable] {
            server.state = quiet
            check("006 no warning while \(quiet.sentence(port: 53).lowercased())", server.problem == nil)
        }
        server.state = .trouble(.notRunning, reason: "Port 53 is already taken on this machine.")
        check("006 Docker's own words are the reason", server.problem?.reason == "Port 53 is already taken on this machine.")
        server.state = .trouble(.restarting, reason: nil)
        check("006 the fallback reason when Docker gave none", server.problem?.reason == "Its log says why.")
        server.state = .dockerUnreachable
        check("010 Docker unreachable says names and settings are kept", server.problem?.note?.contains("kept") == true)
        check("002 the switch can't be used while Docker can't be reached", server.state.switchDisabled)
        server.state = .unavailable
        check("016 no switch where no server can run", server.state.switchDisabled && !server.state.wantedOn)
        let elsewhere = Store()
        elsewhere.removeElsewhere(7)
        check("015 a name removed elsewhere goes, and is remembered for its open detail",
              elsewhere.record(7) == nil && elsewhere.removedElsewhere[7]?.name == "plex.home")
        print(failures == 0 ? "ALL PASS" : "\(failures) FAILED")
        return failures == 0
    }
}
