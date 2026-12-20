import SwiftUI
import Observation

enum Load: Equatable { case unavailable, loading, failed, ready }

/// Fixture-backed state. No system services are read.
@MainActor @Observable
final class Store {
    var load: Load = .unavailable
    var procs: [Proc] = []
    var machine: Machine?
    var stale = false
    var updated: Date?
    var pane: Pane = .processes
    var selection: Identity?
    var search = ""
    var sort: SortKey = .cpu
    var interval = 2 { didSet { schedule() } }
    var path: [Route] = []
    var compact = false
    var pending: Pending?
    private(set) var ending: Identity?
    var inFlight: Bool { ending != nil }
    private(set) var noticeID: Identity?
    var reading = false
    var report: Report? { didSet { announce(report?.text) } }
    var notice: String? { didSet { announce(notice) } }
    var outcome: Outcome = .permitted
    var failNext = false
    var showFixtures = false
    var showSections = false
    @ObservationIgnored private var staleUntilRetry = false
    @ObservationIgnored private var pinLoadingFixture = false
    // Discard an outstanding ending or initial load after a fixture reset.
    @ObservationIgnored private var epoch = 0
    @ObservationIgnored private var timer: Task<Void, Never>?
    @ObservationIgnored private var active = true
    // A periodic read must also be discarded on Home.
    @ObservationIgnored private var readGeneration = 0

    static let intervals = [1, 2, 5, 0]

    private let answerDelay: Duration

    init(args: [String]) {
        let a = Set(args)
        answerDelay = a.contains("-slow") ? .seconds(5) : .milliseconds(700)
        if a.contains("-revoked") { outcome = .revoked }
        if a.contains("-reuse") { outcome = .replaced }
        if a.contains("-refused") { outcome = .refused }
        if a.contains("-machine") { pane = .machine }
        if a.contains("-loading") { load = .loading; pinLoadingFixture = true }
        else if a.contains("-failed") { load = .failed }
        else if a.contains("-empty") { fill([]) }
        else if a.contains("-stale") { fill(Fixtures.sample()); stale = true; staleUntilRetry = true }
        else if !a.isDisjoint(with: ["-sample", "-detail", "-reuse", "-refused"]) { fill(Fixtures.sample()) }
        if a.contains("-detail"), let p = procs.first(where: { $0.pid == Fixtures.longPID }) {
            selection = p.identity
        }
        path = route()
    }

    // MARK: Derived

    var visible: [Proc] {
        let list = procs.sorted(by: sort.less)
        let q = search.trimmingCharacters(in: .whitespaces)
        guard !q.isEmpty else { return list }
        return list.filter { $0.name.localizedCaseInsensitiveContains(q) || String($0.pid).hasPrefix(q) }
    }

    /// The selection stays pinned while search hides it.
    var pinned: Proc? {
        guard let s = selection, let p = proc(s), !visible.contains(where: { $0.identity == s }) else { return nil }
        return p
    }

    var busiest: Identity? { procs.max { SortKey.cpu.less($1, $0) }?.identity }
    var intervalText: String { interval == 0 ? "Refresh: Never" : "Refreshes every \(interval) s" }

    func proc(_ id: Identity) -> Proc? { procs.first { $0.identity == id } }

    func block(_ p: Proc) -> String? {
        if let ending {
            return ending == p.id ? "Waiting for the provider’s answer."
                : "Another request for PID \(ending.pid) is still in progress."
        }
        if stale { return "Endings are paused: this reading is stale. Retry to get a fresh one." }
        if !p.managed { return "The operator doesn’t manage this process, so it can’t be ended here." }
        return nil
    }

    // MARK: Navigation

    private func route() -> [Route] {
        guard pane == .processes, let s = selection else { return [.pane(pane)] }
        return [.pane(.processes), .process(s)]
    }

    /// Crossing into the stack rebuilds the route from the pane and selection.
    func setCompact(_ c: Bool) {
        guard c != compact else { return }
        compact = c
        if c { showSections = false; path = route() }
    }

    func go(_ p: Pane) {
        pending = nil
        pane = p
        showSections = false
        if compact { path = [.pane(p)] }
    }

    func open(_ id: Identity) {
        if selection != id { pending = nil; notice = nil; noticeID = nil }
        selection = id
        guard compact else { return }
        if case .process = path.last { path.removeLast() }
        path.append(.process(id))
    }

    // MARK: Reading

    func setActive(_ on: Bool) {
        if on {
            let returning = !active
            active = true
            schedule()
            if returning { Task { await refresh() } }   // once on return, even with Never
        } else {
            active = false
            readGeneration += 1
            reading = false
            timer?.cancel()
            invalidate("The window was put away, so the ending was withdrawn. Nothing was sent.")
        }
    }

    func schedule() {
        timer?.cancel()
        guard interval > 0, active else { return }
        let s = interval
        timer = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(s))
                if Task.isCancelled { return }
                await self?.refresh()
            }
        }
    }

    func refresh() async {
        guard load == .ready, !reading, active, !staleUntilRetry else { return }
        reading = true
        let generation = readGeneration
        defer { if generation == readGeneration { reading = false } }
        try? await Task.sleep(for: .milliseconds(250))
        guard generation == readGeneration, active, load == .ready else { return }
        if failNext {
            failNext = false
            stale = true
            validate()
            return
        }
        for i in procs.indices { procs[i].ticks += procs[i].rate }
        stale = false
        updated = .now
        validate()
    }

    func refreshNow() async {
        guard !pinLoadingFixture else { return }
        staleUntilRetry = false
        switch load {
        case .ready: await refresh()
        case .unavailable, .failed:
            let was = load, e = epoch
            load = .loading
            try? await Task.sleep(for: .milliseconds(600))
            guard e == epoch else { return }
            if was == .unavailable { load = .unavailable } else { fill(Fixtures.sample()) }
        case .loading: break
        }
    }

    func fill(_ list: [Proc]) {
        procs = list
        machine = Fixtures.machine
        load = .ready
        stale = false
        updated = .now
    }

    // MARK: Ending

    func request(_ op: Op, _ p: Proc) {
        guard pending == nil, !inFlight, active, let current = proc(p.id), block(current) == nil,
              pane == .processes, selection == p.identity else { return }
        notice = nil
        noticeID = nil
        let pend = Pending(identity: p.identity, name: p.name, op: op, scope: Fixtures.scope)
        pending = pend
        let o = outcome
        guard o == .vanished || o == .replaced || o == .revoked else { return }
        Task {
            try? await Task.sleep(for: .seconds(1.5))
            guard pending?.token == pend.token else { return }   // late callback for a closed dialog
            mutate(pend.identity, o)
            validate()
        }
    }

    func dismiss() { pending = nil }

    /// Confirms only the token that was presented, in the same window, selection, pane and operation.
    func confirm(_ token: UUID) {
        guard let p = pending, p.token == token, !inFlight else { return }
        pending = nil
        guard active, pane == .processes, selection == p.identity, !stale,
              let cur = proc(p.identity), cur.managed else {
            noticeID = p.identity
            notice = "The process or its reading changed before you confirmed. Nothing was sent."
            return
        }
        ending = p.identity
        if report?.identity == p.identity { report = nil }
        let o = outcome, e = epoch
        Task {
            try? await Task.sleep(for: answerDelay)
            guard e == epoch else { return }   // fixtures were reset meanwhile
            if o == .refused {
                report = Report(identity: p.identity, text: "The provider refused \(p.op.verb) for \(p.name), PID \(p.identity.pid). It is still running.", ok: false)
            } else {
                procs.removeAll { $0.identity == p.identity }
                report = Report(identity: p.identity, text: "Sent \(p.op.verb) to \(p.name), PID \(p.identity.pid). It’s no longer in the reading.", ok: true)
            }
            ending = nil
            await refresh()
        }
    }

    private func validate() {
        guard let p = pending else { return }
        if stale {
            invalidate("The reading went stale, so the ending was withdrawn. Nothing was sent.")
        } else if let now = procs.first(where: { $0.pid == p.identity.pid }), now.identity != p.identity {
            invalidate("PID \(p.identity.pid) now belongs to a different process that started later. Nothing was sent.")
        } else if let cur = proc(p.identity) {
            if !cur.managed { invalidate("The operator no longer manages \(p.name). Nothing was sent.") }
        } else {
            invalidate("\(p.name) exited before you confirmed. Nothing was sent.")
        }
    }

    private func invalidate(_ why: String) {
        guard let withdrawn = pending else { return }
        noticeID = withdrawn.identity
        pending = nil
        notice = why
    }

    /// One-shot fixture change while the confirmation is open.
    private func mutate(_ id: Identity, _ o: Outcome) {
        guard let i = procs.firstIndex(where: { $0.identity == id }) else { return }
        if o == .revoked {
            procs[i].managed = false
        } else if o == .vanished {
            procs.remove(at: i)
        } else {
            var n = procs[i]
            n.identity = Identity(boot: id.boot, pid: id.pid, start: id.start + 52_311)
            n.ticks = 12; n.threads = 1; n.rssKB = 8_400; n.state = "Running"
            procs[i] = n
        }
        outcome = .permitted
    }

    // MARK: Fixture controls

    /// Any reset drops pending and in-flight work.
    func reset(_ list: [Proc]?) {
        epoch += 1
        readGeneration += 1
        failNext = false
        stale = false
        pending = nil; ending = nil; reading = false; staleUntilRetry = false; pinLoadingFixture = false
        notice = nil; noticeID = nil; report = nil
        if let list { fill(list) } else { procs = []; machine = nil; load = .unavailable }
        if let selection, proc(selection) == nil { self.selection = nil }
    }

    func makeStale() async { staleUntilRetry = false; failNext = true; await refresh() }

    func revokeSelected() {
        guard let s = selection, let i = procs.firstIndex(where: { $0.identity == s }) else { return }
        procs[i].managed = false
        validate()
    }

    private func announce(_ text: String?) {
        guard let text else { return }
        AccessibilityNotification.Announcement(text).post()
    }
}
