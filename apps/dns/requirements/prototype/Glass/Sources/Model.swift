// DNS #4 Liquid Glass study — model. Foundation + Observation only, so Checks/ can compile it on the host.
// Rules mirror the shipping src/dns.js (recordIssue, settingIssue, addressKey) and the vault's limits.
import Foundation
import Observation

// MARK: Records and rules

struct DnsRecord: Identifiable, Hashable, Sendable {
    var name: String
    var address: String
    var subdomains: Bool = false
    var id: String { name + "|" + address }
    var isIPv6: Bool { address.contains(":") }
    /// What the server answers for: the name, and `*.name` when it answers for everything under it.
    var answers: [String] { subdomains ? [name, "*." + name] : [name] }
    /// Spoken as one phrase so a screen reader hears the pair, never the name alone.
    var spoken: String {
        "\(name), \(isIPv6 ? "IPv6" : "IPv4") \(address)" + (subdomains ? ", and every name under it" : "")
    }
}

enum DnsRules {
    static let maxRecords = 500
    static let maxUpstreams = 8
    static let maxUpstreamText = 400

    /// Canonical address, or nil. IPv6 is compressed and lowercased via inet_pton/inet_ntop; zones are refused.
    static func canonicalAddress(_ input: String) -> String? {
        let text = input.trimmingCharacters(in: .whitespaces)
        // Only hex digits, colons and dots: a pasted NUL or zone must never be cut off silently by inet_pton.
        guard !text.isEmpty, text.count <= 45,
              text.unicodeScalars.allSatisfy({ "0123456789abcdefABCDEF:.".unicodeScalars.contains($0) }) else { return nil }
        if text.contains(":") {
            var buf = in6_addr()
            guard inet_pton(AF_INET6, text, &buf) == 1 else { return nil }
            var out = [CChar](repeating: 0, count: Int(INET6_ADDRSTRLEN))
            guard inet_ntop(AF_INET6, &buf, &out, socklen_t(out.count)) != nil else { return nil }
            return String(decoding: out.prefix { $0 != 0 }.map { UInt8(bitPattern: $0) }, as: UTF8.self).lowercased()
        }
        let octets = text.split(separator: ".", omittingEmptySubsequences: false)
        guard octets.count == 4 else { return nil }
        for o in octets {
            guard !o.isEmpty, o.count <= 3, o.allSatisfy(\.isASCII), o.allSatisfy(\.isNumber),
                  !(o.count > 1 && o.first == "0"), let v = Int(o), v <= 255 else { return nil }
        }
        return text
    }

    /// Stored form of a name: lowercased, one trailing dot dropped (decision 004).
    static func canonicalName(_ input: String) -> String {
        var n = input.trimmingCharacters(in: .whitespaces).lowercased()
        if n.hasSuffix(".") { n.removeLast() }
        return n
    }

    static func nameIssue(_ input: String) -> String? {
        let text = input.trimmingCharacters(in: .whitespaces)
        if text.isEmpty { return nil }
        let name = canonicalName(text)
        if name.contains(":") || canonicalAddress(name) != nil { return "That’s an address. Put it in Address." }
        if name.count > 253 { return "At most 253 characters." }
        for label in name.split(separator: ".", omittingEmptySubsequences: false) {
            if label.count > 63 { return "At most 63 characters between dots." }
            let ok = !label.isEmpty && label.first != "-" && label.last != "-"
                && label.unicodeScalars.allSatisfy { CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyz0123456789-").contains($0) }
            if !ok { return "Only letters, digits, hyphens and dots, like nas.home." }
        }
        return nil
    }

    static func addressIssue(_ input: String) -> String? {
        let text = input.trimmingCharacters(in: .whitespaces)
        if text.isEmpty { return nil }
        if text.contains("%") { return "Leave out the zone after %." }
        return canonicalAddress(text) == nil ? "Not an IP address, like 192.168.1.20 or fd00::20." : nil
    }

    static func portIssue(_ input: String) -> String? {
        let t = input.trimmingCharacters(in: .whitespaces)
        guard let v = Int(t), t.allSatisfy(\.isNumber), (1...65535).contains(v) else { return "A number from 1 to 65535." }
        return nil
    }

    static func upstreamEntries(_ input: String) -> [String] {
        input.split(whereSeparator: { $0 == "," || $0.isWhitespace }).map(String.init)
    }

    static func upstreamIssue(_ input: String) -> String? {
        if input.count > maxUpstreamText { return "At most \(maxUpstreamText) characters." }
        var seen = Set<String>()
        for e in upstreamEntries(input) {
            guard let c = canonicalAddress(e) else { return "Not an IP address: \(e)." }
            seen.insert(c)
            if seen.count > maxUpstreams { return "Use at most \(maxUpstreams) upstream servers." }
        }
        return nil   // An empty list is allowed (story 007). Then only the saved names are answered.
    }

    static func upstreamList(_ input: String) -> [String] {
        var out: [String] = []
        for e in upstreamEntries(input) { if let c = canonicalAddress(e), !out.contains(c) { out.append(c) } }
        return out
    }

    static func matching(_ records: [DnsRecord], _ query: String) -> [DnsRecord] {
        let q = query.trimmingCharacters(in: .whitespaces).lowercased()
        guard !q.isEmpty else { return records }
        return records.filter { $0.name.contains(q) || $0.address.contains(q) || ($0.subdomains && "*.\($0.name)".contains(q)) }
    }

    static func countText(_ records: [DnsRecord]) -> String {
        let names = Set(records.map(\.name)).count
        let a = records.count
        return "\(names) \(names == 1 ? "name" : "names") · \(a) \(a == 1 ? "address" : "addresses")"
    }

    /// Sorted for scanning: by name label by label (so a.home precedes a-2.home), IPv4 before IPv6, then numerically-ish by address text.
    static func sorted(_ r: [DnsRecord]) -> [DnsRecord] {
        r.sorted { a, b in
            if a.name != b.name {
                return a.name.split(separator: ".").lexicographicallyPrecedes(b.name.split(separator: ".")) {
                    String($0).localizedStandardCompare(String($1)) == .orderedAscending
                }
            }
            if a.isIPv6 != b.isIPv6 { return !a.isIPv6 }
            return a.address.localizedStandardCompare(b.address) == .orderedAscending
        }
    }
}

// MARK: Add draft

enum AddField: Hashable { case name, address }

struct AddDraft: Equatable {
    var name = ""
    var address = ""
    var subdomains = false
    /// Set by a refused submit (duplicate or limit); cleared as soon as the person edits the field it points at.
    var refusal: (field: AddField, message: String)? = nil
    var isEmpty: Bool { name.trimmingCharacters(in: .whitespaces).isEmpty && address.trimmingCharacters(in: .whitespaces).isEmpty && !subdomains }
    var nameIssue: String? { DnsRules.nameIssue(name) ?? (refusal?.field == .name ? refusal?.message : nil) }
    var addressIssue: String? { DnsRules.addressIssue(address) ?? (refusal?.field == .address ? refusal?.message : nil) }
    var canSubmit: Bool {
        !name.trimmingCharacters(in: .whitespaces).isEmpty && !address.trimmingCharacters(in: .whitespaces).isEmpty
            && DnsRules.nameIssue(name) == nil && DnsRules.addressIssue(address) == nil && refusal == nil
    }
    static func == (l: AddDraft, r: AddDraft) -> Bool {
        l.name == r.name && l.address == r.address && l.subdomains == r.subdomains && l.refusal?.message == r.refusal?.message
    }
}

// MARK: Settings drafts (decision 008: each saved on its own; drafts independent)

struct SettingDraft: Equatable {
    var saved: String
    var text: String
    init(_ v: String) { saved = v; text = v }
    var isDirty: Bool { text != saved }
    mutating func revert() { text = saved }
}

// MARK: Board state

enum LoadPhase: Equatable { case loading, loaded, failed(String) }
enum ServiceState: Equatable { case unavailable, answering(port: Int) }

struct Notice: Equatable, Identifiable {
    enum Kind: Equatable { case deleted(DnsRecord), added(DnsRecord), saved(String), removedElsewhere(DnsRecord), failed(String) }
    let id = UUID()
    var kind: Kind
    var text: String {
        switch kind {
        case .deleted(let r): "Deleted \(r.name) at \(r.address)"
        case .added(let r): "Saved \(r.name) at \(r.address)"
        case .saved(let s): "\(s) saved"
        case .removedElsewhere(let r): "\(r.name) at \(r.address) was removed elsewhere"
        case .failed(let s): s
        }
    }
    var canUndo: Bool { if case .deleted = kind { true } else { false } }
}

/// A snapshot the fixture "server" returns. `revision` orders snapshots; an older one is ignored.
struct Snapshot: Sendable { var revision: Int; var records: [DnsRecord] }

enum Fixtures {
    static let populated: [DnsRecord] = [
        DnsRecord(name: "plex.home", address: "192.168.1.20"),
        DnsRecord(name: "plex.home", address: "192.168.1.21"),
        DnsRecord(name: "plex.home", address: "fd00::20"),
        DnsRecord(name: "plex-transcoder.home", address: "192.168.1.22"),
        DnsRecord(name: "media-server-livingroom.home", address: "192.168.1.40"),
        DnsRecord(name: "media-server-livingroom-2.home", address: "192.168.1.41"),
        DnsRecord(name: "lab.home", address: "10.0.0.5", subdomains: true),
        DnsRecord(name: "nas.home", address: "192.168.1.10"),
        DnsRecord(name: "nas.home", address: "fd00::10"),
        DnsRecord(name: "printer.home", address: "192.168.1.30"),
    ]
}

/// Launch options. Read from the argument domain (`-key value`), so they work with `simctl launch` and Xcode schemes.
struct LaunchOptions {
    var fixture = "populated"          // populated | empty | loading | failed
    var screen = "names"               // names | detail | add | overview | log | settings | port | upstream
    var select: String? = nil          // "name|address"
    var search = ""
    var addName = ""
    var addAddress = ""
    var addWildcard = false
    var addSubmit = false              // submit the prefilled draft once (duplicate capture)
    var addPlacement = "auto"          // auto | top | bottom
    var deleteMode = "undo"            // undo (decision 009) | confirm (comparison only)
    var latency: Double = 0.6          // seconds for add/delete/save
    var refreshDelay: Double = 1.2     // seconds for a refresh snapshot
    var externalRemove: String? = nil  // "name|address" removed by the next snapshot (agent elsewhere)
    var externalAdd: String? = nil     // "name|address" added by the next snapshot
    var staleFirst = false             // deliver an older snapshot after a newer one; it must be ignored
    var autoRefresh: Double = 0        // seconds after launch to start one refresh (0 = off)
    var portDraft: String? = nil
    var upstreamDraft: String? = nil
    var discard = false                // show the discard question over a dirty Add sheet
    var reduceMotion = false
    var width: Double = 0              // narrow preview inside a larger simulator, e.g. -width 360 -height 420
    var height: Double = 0

    static func from(_ d: UserDefaults = .standard) -> LaunchOptions {
        var o = LaunchOptions()
        func s(_ k: String) -> String? { d.string(forKey: k) }
        if let v = s("fixture") { o.fixture = v }
        if let v = s("screen") { o.screen = v }
        o.select = s("select")
        if let v = s("search") { o.search = v }
        if let v = s("addName") { o.addName = v }
        if let v = s("addAddress") { o.addAddress = v }
        o.addWildcard = d.bool(forKey: "addWildcard")
        o.addSubmit = d.bool(forKey: "addSubmit")
        if let v = s("addPlacement") { o.addPlacement = v }
        if let v = s("deleteMode") { o.deleteMode = v }
        if d.object(forKey: "latency") != nil { o.latency = d.double(forKey: "latency") }
        if d.object(forKey: "refreshDelay") != nil { o.refreshDelay = d.double(forKey: "refreshDelay") }
        o.externalRemove = s("externalRemove")
        o.externalAdd = s("externalAdd")
        o.staleFirst = d.bool(forKey: "staleFirst")
        o.autoRefresh = d.double(forKey: "autoRefresh")
        o.portDraft = s("portDraft")
        o.upstreamDraft = s("upstreamDraft")
        o.discard = d.bool(forKey: "discard")
        o.reduceMotion = d.bool(forKey: "reduceMotion")
        o.width = d.double(forKey: "width")
        o.height = d.double(forKey: "height")
        return o
    }
}

func parseKey(_ s: String?) -> (String, String)? {
    guard let s, let bar = s.firstIndex(of: "|") else { return nil }
    return (String(s[..<bar]), String(s[s.index(after: bar)...]))
}

enum Pane: String, Hashable, CaseIterable, Identifiable {
    case overview, log, names, settings
    var id: String { rawValue }
    var title: String { rawValue.capitalized }
}
enum SettingKey: String, Hashable { case port, upstream }

// MARK: Store

@MainActor @Observable
final class DnsStore {
    var phase: LoadPhase = .loading
    var service: ServiceState = .unavailable
    private(set) var records: [DnsRecord] = []
    private(set) var revision = 0
    var selection: DnsRecord.ID?
    var search = ""

    // One route state shared by every layout, so rotation and resizing keep the place.
    var pane: Pane = .names
    var setting: SettingKey?
    var menuOpen = false        // stack: the full-width DNS menu is showing; split: the menu overlay
    var detailOpen = false      // stack: a record or setting editor is pushed
    private(set) var seeded = false
    /// The latest spoken message (a save result that arrived while an Undo notice was kept).
    private(set) var announcement: (id: UUID, text: String)?
    private var expiry: Task<Void, Never>?

    var addDraft = AddDraft()
    var isAdding = false                  // sheet presented
    private(set) var addPending = false   // submit in flight; guards double-submit

    private(set) var pendingDeletes: Set<DnsRecord.ID> = []
    private(set) var refreshing = false
    var notice: Notice?

    var port = SettingDraft("53")
    var upstream = SettingDraft("1.1.1.1, 9.9.9.9")
    var logQueries = false
    private(set) var savingPort = false
    private(set) var savingUpstream = false

    let options: LaunchOptions
    /// The fixture "server". Mutations go here first, then come back as the local state.
    private var serverRecords: [DnsRecord]
    private var serverRevision = 1
    private var externalApplied = false

    init(options: LaunchOptions = LaunchOptions()) {
        self.options = options
        serverRecords = options.fixture == "empty" ? [] : Fixtures.populated
        if let p = options.portDraft { port.text = p }
        if let u = options.upstreamDraft { upstream.text = u }
        search = options.search
    }

    var visible: [DnsRecord] { DnsRules.matching(records, search) }
    var selected: DnsRecord? { records.first { $0.id == selection } }
    func siblings(of r: DnsRecord) -> [DnsRecord] { records.filter { $0.name == r.name && $0.id != r.id } }

    func sleep(_ s: Double) async { if s > 0 { try? await Task.sleep(for: .seconds(s)) } }

    // Load
    /// Applies the launch place once. Later loads, refreshes and geometry changes never re-seed.
    func seedOnce() {
        guard !seeded else { return }
        seeded = true
        let o = options
        if o.screen == "add" {
            addDraft = AddDraft(name: o.addName, address: o.addAddress, subdomains: o.addWildcard)
            isAdding = true
            launchSubmit = o.addSubmit
            launchDiscard = o.discard
        }
        switch o.screen {
        case "overview": pane = .overview
        case "log": pane = .log
        case "settings": pane = .settings
        case "port": pane = .settings; setting = .port; detailOpen = true
        case "upstream": pane = .settings; setting = .upstream; detailOpen = true
        default:
            pane = .names
            if let (n, a) = parseKey(o.select) { selection = n + "|" + a; detailOpen = o.screen == "detail" }
        }
    }

    /// Launch-only Add actions, consumed once per launch so remounting views never repeats them.
    private(set) var launchSubmit = false
    private(set) var launchDiscard = false
    func consumeLaunchSubmit() -> Bool { defer { launchSubmit = false }; return launchSubmit }
    func consumeLaunchDiscard() -> Bool { defer { launchDiscard = false }; return launchDiscard }

    func open(_ id: DnsRecord.ID) { pane = .names; selection = id; detailOpen = true; menuOpen = false }
    func open(_ k: SettingKey) { pane = .settings; setting = k; detailOpen = true; menuOpen = false }
    func show(_ p: Pane) { if pane != p { pane = p; detailOpen = false }; menuOpen = false }

    /// Posts a notice. While Undo is visible, announce other messages without replacing it.
    /// Expiry belongs to the store, so route transitions can't cancel it.
    func post(_ n: Notice) {
        if let cur = notice, cur.canUndo, !n.canUndo {
            announcement = (n.id, n.text); return
        }
        notice = n
        announcement = (n.id, n.text)
        expiry?.cancel()
        let id = n.id, life = n.canUndo ? 8.0 : 4.0
        expiry = Task { [weak self] in
            try? await Task.sleep(for: .seconds(life))
            guard !Task.isCancelled, let self, self.notice?.id == id else { return }
            self.notice = nil
        }
    }
    func dismissNotice() { expiry?.cancel(); notice = nil }

    func load() async {
        phase = .loading
        if options.fixture == "loading" { return }
        await sleep(min(options.refreshDelay, 0.4))
        if options.fixture == "failed" && revision == 0 {
            phase = .failed("The DNS database did not answer (timed out after 10 s).")
            return
        }
        apply(Snapshot(revision: serverRevision, records: serverRecords))
        phase = .loaded
    }

    func retry() async {
        // Retry succeeds against the fixture so the recovery state is reachable.
        phase = .loading
        await sleep(min(options.refreshDelay, 0.6))
        apply(Snapshot(revision: serverRevision, records: serverRecords))
        phase = .loaded
    }

    /// Refresh: the fixture server changes (an agent elsewhere), then a snapshot arrives after a delay.
    /// With `staleFirst`, an older snapshot is delivered last and must be ignored.
    func refresh() async {
        guard !refreshing, phase == .loaded else { return }
        refreshing = true
        defer { refreshing = false }
        let older = Snapshot(revision: serverRevision, records: serverRecords)
        if !externalApplied {
            externalApplied = true
            if let (n, a) = parseKey(options.externalRemove) {
                serverRecords.removeAll { $0.name == n && $0.address == a }; serverRevision += 1
            }
            if let (n, a) = parseKey(options.externalAdd), let c = DnsRules.canonicalAddress(a) {
                let rec = DnsRecord(name: DnsRules.canonicalName(n), address: c)
                if !serverRecords.contains(where: { $0.id == rec.id }) { serverRecords.append(rec); serverRevision += 1 }
            }
        }
        let newer = Snapshot(revision: serverRevision, records: serverRecords)
        await sleep(options.refreshDelay)
        apply(newer)
        if options.staleFirst { await sleep(0.3); apply(older) }
    }

    /// Applies a snapshot if it is not older than what is shown. Selection and drafts are preserved;
    /// a selected record that disappeared closes the detail and says so (NAV-02).
    @discardableResult
    func apply(_ s: Snapshot) -> Bool {
        guard s.revision >= revision else { return false }
        let before = selected
        revision = s.revision
        var seen = Set<DnsRecord.ID>()   // a snapshot can never show one pair twice
        records = DnsRules.sorted(s.records.filter { seen.insert($0.id).inserted })
        pendingDeletes = pendingDeletes.filter { id in records.contains { $0.id == id } }
        if let before, !records.contains(where: { $0.id == before.id }) {
            selection = nil
            detailOpen = pane == .names ? false : detailOpen
            post(Notice(kind: .removedElsewhere(before)))
        }
        return true
    }

    // Add
    func beginAdd() {
        guard !isAdding else { return }
        isAdding = true
    }

    /// Submits the draft. A refusal keeps the typing and points at the field; success selects the record.
    @discardableResult
    func submitAdd() async -> Bool {
        guard addDraft.canSubmit, !addPending else { return false }
        // The whole draft is captured at submit. Later edits never mix into this request, and a result
        // only touches the draft if it is still exactly what was submitted.
        let submitted = addDraft
        let name = DnsRules.canonicalName(submitted.name)
        guard let address = DnsRules.canonicalAddress(submitted.address) else { return false }
        addPending = true
        defer { addPending = false }
        await sleep(options.latency)
        let unchanged = addDraft == submitted
        if serverRecords.contains(where: { $0.name == name && $0.address == address }) {
            if unchanged { addDraft.refusal = (.address, "\(name) is already saved with \(address). Change the address or the name.") }
            return false
        }
        if serverRecords.count >= DnsRules.maxRecords {
            if unchanged { addDraft.refusal = (.name, "DNS holds at most \(DnsRules.maxRecords) addresses. Delete one first.") }
            return false
        }
        let r = DnsRecord(name: name, address: address, subdomains: submitted.subdomains)
        serverRecords.append(r); serverRevision += 1
        apply(Snapshot(revision: serverRevision, records: serverRecords))
        if !visible.contains(where: { $0.id == r.id }) { search = "" }
        if addDraft == submitted { addDraft = AddDraft(); isAdding = false }   // newer typing stays, sheet stays open
        open(r.id)
        post(Notice(kind: .added(r)))
        return true
    }

    func editDraft(_ field: AddField) {
        _ = field; addDraft.refusal = nil
    }

    func discardAdd() { addDraft = AddDraft(); isAdding = false }

    // Delete — targets exactly one id captured at tap time, never "the current selection" later.
    func isPending(_ id: DnsRecord.ID) -> Bool { pendingDeletes.contains(id) }
    /// A visible Undo or a delete in flight holds further deletes, so the first Undo stays valid.
    var undoIsLive: Bool { notice?.canUndo == true }   // held for the notice's whole lifetime
    var canDelete: Bool { pendingDeletes.isEmpty && !undoIsLive }

    @discardableResult
    func delete(_ id: DnsRecord.ID) async -> Bool {
        guard let r = records.first(where: { $0.id == id }), canDelete else { return false }
        pendingDeletes.insert(id)
        await sleep(options.latency)
        pendingDeletes.remove(id)
        guard serverRecords.contains(r) else { return false }   // already gone elsewhere
        serverRecords.removeAll { $0 == r }; serverRevision += 1
        apply(Snapshot(revision: serverRevision, records: serverRecords))
        if selection == id { selection = nil; if pane == .names { detailOpen = false } }
        post(Notice(kind: .deleted(r)))
        return true
    }

    func undo(_ n: Notice) async {
        guard case .deleted(let r) = n.kind, notice?.id == n.id else { return }
        dismissNotice()
        // Restore the pair only if it is missing. Otherwise select the pair already saved.
        if !serverRecords.contains(where: { $0.id == r.id }) {
            serverRecords.append(r); serverRevision += 1
            apply(Snapshot(revision: serverRevision, records: serverRecords))
        }
        if !visible.contains(where: { $0.id == r.id }) { search = "" }
        open(r.id)
    }

    // Settings: each saves on its own; saving one never touches the other draft.
    var portIssue: String? { DnsRules.portIssue(port.text) }
    var upstreamIssue: String? { DnsRules.upstreamIssue(upstream.text) }

    func savePort() async {
        guard port.isDirty, portIssue == nil, !savingPort else { return }
        savingPort = true; defer { savingPort = false }
        let submitted = port.text
        let value = String(Int(submitted.trimmingCharacters(in: .whitespaces))!)
        await sleep(options.latency)
        port.saved = value
        if port.text == submitted { port.text = value }   // typing during save is kept
        post(Notice(kind: .saved("Port \(value)")))
    }

    func saveUpstream() async {
        guard upstream.isDirty, upstreamIssue == nil, !savingUpstream else { return }
        savingUpstream = true; defer { savingUpstream = false }
        let submitted = upstream.text
        let value = DnsRules.upstreamList(submitted).joined(separator: ", ")
        await sleep(options.latency)
        upstream.saved = value
        if upstream.text == submitted { upstream.text = value }   // typing during save is kept
        post(Notice(kind: .saved("Upstream servers")))
    }

    func setLogging(_ on: Bool) { logQueries = on; post(Notice(kind: .saved(on ? "Logging preference on" : "Logging preference off"))) }
}
