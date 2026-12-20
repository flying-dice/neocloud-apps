import SwiftUI
import Observation

struct Site: Identifiable, Hashable {
    let id: UUID
    var name: String
    var folder: String
    var port: Int
    var folderMissing = false
    var address: String { "http://127.0.0.1:\(port)/" }
}

enum Provider: String { case stock, alpha }
enum Phase: Equatable { case loading, ready, failed(String) }
enum Field: Hashable { case name, folder, port }
enum Route: Hashable { case area(Area), site(UUID) }

enum Area: String, CaseIterable, Identifiable, Hashable {
    case sites, settings, log
    var id: Self { self }
    var title: String { ["Sites", "Settings", "Server Log"][Self.allCases.firstIndex(of: self)!] }
    var symbol: String { ["globe", "gearshape", "doc.text"][Self.allCases.firstIndex(of: self)!] }
}

struct Draft: Equatable {
    var name = "", folder = "", port = ""
    var isEmpty: Bool { (name + folder + port).trimmingCharacters(in: .whitespaces).isEmpty }
    var isComplete: Bool { ![name, folder, port].contains { $0.trimmingCharacters(in: .whitespaces).isEmpty } }
}

struct LaunchOptions {
    let flags: Set<String>
    init(_ args: [String] = ProcessInfo.processInfo.arguments) {
        flags = Set(args.dropFirst().filter { $0.hasPrefix("-") }.map { String($0.dropFirst()) })
    }
    func has(_ f: String) -> Bool { flags.contains(f) }
    var narrow: Bool { has("narrow") }
    var installed: Bool { has("installed") }
    var remote: Bool { has("remote") }
}

@MainActor @Observable
final class Store {
    static let limit = 100
    let options: LaunchOptions
    var provider: Provider
    private(set) var sites: [Site] = []
    var phase: Phase = .ready
    var isRefreshing = false
    var refreshError: String?
    var isStale = false
    var failNextRefresh = false
    var lastUpdated: Date? = .now
    var area: Area? = .sites
    var path: [Route] = []
    var selection: UUID?
    var query = "" { didSet { if let s = selection, !filtered.contains(where: { $0.id == s }) { selection = nil } } }
    var searchRequest = false
    var draft = Draft()
    var addError: String?
    var addErrorField: Field?
    var isSubmitting = false
    var showingAdd = false
    var isRemoving = false
    var notice: String?
    var preview: Site?
    private var external: [Site]?
    private var generation = 0

    static let atlas = Site(id: UUID(), name: "Atlas", folder: "/srv/atlas", port: 8801)
    static let garden = Site(id: UUID(), name: "Garden", folder: "/srv/garden", port: 8802, folderMissing: true)

    init(options: LaunchOptions = LaunchOptions()) {
        self.options = options
        let alpha = !options.has("stock") &&
            ["alpha", "empty", "failed", "stale", "loading", "detail"].contains(where: options.has)
        provider = alpha ? .alpha : .stock
        if alpha && !options.has("empty") && !options.has("failed") { setSites([Self.atlas, Self.garden]) }
        if options.has("long"), !sites.isEmpty {
            setSites(sites + (1...20).map {
                Site(id: UUID(), name: "Issue \($0)", folder: "/srv/issues/\($0)", port: 9000 + $0)
            })
        }
        if options.has("loading") { sites = []; phase = .loading; lastUpdated = nil }
        if options.has("failed") { phase = .failed("The provider didn't answer, so Pages can't show your sites yet."); lastUpdated = nil }
        if options.has("stale") { refreshError = "The provider didn't answer." }
        selection = sites.first?.id
        if options.has("sites") || options.has("detail") { path = [.area(.sites)] }
        if options.has("detail"), let id = selection { path.append(.site(id)) }
    }

    // MARK: Derived

    var isBusy: Bool { isRefreshing || isSubmitting || isRemoving }
    /// Loading, failed and out-of-date lists are read-only.
    var isReadOnly: Bool { phase != .ready || refreshError != nil || isStale }
    var canAdd: Bool { provider == .alpha && !isReadOnly && sites.count < Self.limit }
    var canChange: Bool { provider == .alpha && !isReadOnly && !isBusy }
    var servingCount: Int { sites.filter { !$0.folderMissing }.count }
    var countText: String { isReadOnly ? "\(sites.count) last known" : "\(sites.count) site\(sites.count == 1 ? "" : "s") • \(servingCount) serving" }
    func site(_ id: UUID?) -> Site? { sites.first { $0.id == id } }
    var filtered: [Site] {
        let q = query.trimmingCharacters(in: .whitespaces)
        guard !q.isEmpty else { return sites }
        return sites.filter { "\($0.name) \($0.folder) \($0.address)".localizedCaseInsensitiveContains(q) }
    }
    private var nodeSites: [Site] { external ?? sites }
    private func setSites(_ s: [Site]) {
        sites = s.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }

    // MARK: Refresh (explicit; no polling; one write at a time)

    func refresh() { Task { await refreshNow() } }

    func refreshNow() async {
        guard !isBusy, !showingAdd else { return }
        isRefreshing = true
        let gen = generation
        try? await Task.sleep(for: .milliseconds(900))
        isRefreshing = false
        guard gen == generation else { return }
        if failNextRefresh {
            refreshError = "The provider didn't answer."
            if phase == .loading { phase = .failed("The provider didn't answer, so Pages can't show your sites yet.") }
            return
        }
        if provider == .alpha {
            if let e = external { setSites(e) } else if phase != .ready { setSites([Self.atlas, Self.garden]) }
        }
        external = nil; isStale = false; refreshError = nil
        phase = .ready; lastUpdated = .now
        if let s = selection, site(s) == nil {
            selection = nil
            path.removeAll { $0 == .site(s) }
            say("The site you had open was removed on the node.")
        }
    }

    // MARK: Fixtures

    func simulateExternalChange() {
        guard provider == .alpha, !isBusy, !showingAdd else { return }
        var next = nodeSites.filter { $0.id != Self.garden.id }
        if !next.contains(where: { $0.name == "Notes" }) {
            next.append(Site(id: UUID(), name: "Notes", folder: "/srv/notes", port: 8803))
        }
        external = next; isStale = true
    }

    func switchProvider() {
        guard !isBusy, !showingAdd else { return }
        generation += 1
        provider = provider == .stock ? .alpha : .stock
        setSites(provider == .alpha ? [Self.atlas, Self.garden] : [])
        external = nil; isStale = false; refreshError = nil; showingAdd = false
        query = ""; selection = sites.first?.id; path = []; phase = .ready; lastUpdated = .now
        say(provider == .alpha ? "Switched to the Alpha provider fixture." : "Switched to a stock node.")
    }

    // MARK: Add by port

    func beginAdd() { guard canAdd, !isBusy else { return }; showingAdd = true }

    func discardDraft() { draft = Draft(); addError = nil; addErrorField = nil; showingAdd = false }

    func submitAdd() {
        guard showingAdd, canAdd, !isBusy, draft.isComplete else { return }
        let d = draft
        let folder = d.folder.trimmingCharacters(in: .whitespaces)
        if d.name.count > 80 { return refuse(.name, "Use a name of 80 characters or fewer.") }
        if folder.count > 1024 { return refuse(.folder, "Use a path of 1024 characters or fewer.") }
        if !folder.hasPrefix("/") { return refuse(.folder, "Enter the folder's full path, starting with /.") }
        guard let port = Int(d.port.trimmingCharacters(in: .whitespaces)), (1...65535).contains(port) else {
            return refuse(.port, "Enter a port from 1 to 65535.")
        }
        isSubmitting = true; addError = nil; addErrorField = nil
        let gen = generation
        Task {
            try? await Task.sleep(for: .milliseconds(700))
            isSubmitting = false
            guard gen == generation, provider == .alpha else { return }
            if nodeSites.count >= Self.limit {
                refuse(.name, "This node already publishes \(Self.limit) sites, the most Pages allows.")
            } else if folder == "/missing" {
                refuse(.folder, "The provider refused /missing: there is no such folder under an approved root.")
            } else if port == 8080 || nodeSites.contains(where: { $0.port == port }) {
                refuse(.port, "The provider refused port \(port): it is already in use on this node.")
            } else if folder != "/srv/demo" {
                refuse(.folder, "The provider refused \(folder): it is not under an approved root.")
            } else if port != 8811 {
                refuse(.port, "The provider refused port \(port): it is not an approved port.")
            } else {
                let site = Site(id: UUID(), name: d.name, folder: folder, port: port)
                setSites(sites + [site]); external?.append(site)
                area = .sites; query = ""; selection = site.id
                path = [.area(.sites), .site(site.id)]
                discardDraft()
                say("Published \(d.name) at \(site.address)")
            }
        }
    }

    private func refuse(_ f: Field, _ m: String) {
        addErrorField = f; addError = m
        AccessibilityNotification.Announcement(m).post()
    }

    // MARK: Remove (targets the snapshot the person confirmed)

    func remove(_ snapshot: Site) {
        guard canChange, site(snapshot.id) != nil else { return }
        isRemoving = true
        let gen = generation
        Task {
            try? await Task.sleep(for: .milliseconds(600))
            isRemoving = false
            guard gen == generation else { return }
            sites.removeAll { $0.id == snapshot.id }
            if selection == snapshot.id { selection = nil }
            path.removeAll { $0 == .site(snapshot.id) }
            say("Removed \(snapshot.name). \(snapshot.folder) is unchanged.")
        }
    }

    func say(_ m: String) {
        notice = m
        AccessibilityNotification.Announcement(m).post()
        Task { try? await Task.sleep(for: .seconds(4)); if notice == m { notice = nil } }
    }
}
