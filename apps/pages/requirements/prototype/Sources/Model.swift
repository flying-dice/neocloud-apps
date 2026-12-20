// Pages' state and rules, with no UI, so `-selftest` can check the stories without a window. The server, Docker and
// the disk are simulated; nothing is served. The rules carry over from the vault's stories (requirements/stories/).
import Foundation
import Observation

struct Site: Equatable, Identifiable, Hashable {
    var id: Int
    var name: String
    var folder: String
    /// 0 is no port of its own.
    var port: Int
    var hostnames: [String]
    var enabled: Bool
}

enum ContainerState: String { case absent, running, restarting, stopped }
enum Field: Hashable { case name, folder, port, hostnames }
struct Issue: Equatable { var field: Field; var message: String }
struct Input: Equatable { var name = ""; var folder = ""; var port = ""; var hostnames = "" }
struct Cleaned: Equatable { var name: String; var folder: String; var port: Int; var hostnames: [String] }

enum Limits { static let sites = 100, hostnames = 20, name = 80, folder = 1024, hostname = 253, label = 63 }
/// This machine's name, as a site's own-port address shows it.
let machine = "studio.local"

func byName(_ a: Site, _ b: Site) -> Bool {
    let c = a.name.localizedCaseInsensitiveCompare(b.name)
    return c == .orderedSame ? a.id < b.id : c == .orderedAscending
}

/// "" is no port (0). Anything else must be a whole number from 1 to 65535.
func parsePort(_ raw: String) -> Int? {
    let t = raw.trimmingCharacters(in: .whitespaces)
    if t.isEmpty { return 0 }
    guard t.allSatisfy({ $0.isASCII && $0.isNumber }), let n = Int(t), (1...65535).contains(n) else { return nil }
    return n
}
let portMessage = "The port is a number from 1 to 65535, like 8081."

/// Lowercased, trailing dot dropped, de-duplicated, sorted. Letters, digits, hyphens and dots only.
func normalizeHostnames(_ raw: String) -> (list: [String], error: String?) {
    let parts = raw.split(whereSeparator: { $0 == "," || $0 == " " || $0 == "\n" || $0 == "\t" }).map(String.init)
    var out = Set<String>()
    for p in parts {
        var h = p.lowercased(); if h.hasSuffix(".") { h.removeLast() }
        let labels = h.split(separator: ".", omittingEmptySubsequences: false)
        let okChars = h.allSatisfy { $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "-" || $0 == ".") }
        let okLabels = !h.isEmpty && !labels.contains { $0.isEmpty || $0.count > Limits.label || $0.hasPrefix("-") || $0.hasSuffix("-") }
        if okChars && h.count > Limits.hostname { return ([], "A hostname can be \(Limits.hostname) characters at most.") }
        if okChars && labels.contains(where: { $0.count > Limits.label }) { return ([], "Each part of a hostname can be \(Limits.label) characters at most.") }
        if !okChars || !okLabels { return ([], "“\(p)” is not a hostname. Use letters, digits, hyphens and dots, like blog.home.") }
        out.insert(h)
    }
    if out.count > Limits.hostnames { return ([], "Use \(Limits.hostnames) hostnames or fewer.") }
    return (out.sorted(), nil)
}

/// A full path, trailing slashes trimmed; the root of the disk (also when it resolves there) is refused.
func normalizeFolder(_ raw: String) -> (path: String, error: String?) {
    var p = raw.trimmingCharacters(in: .whitespaces)
    if p.unicodeScalars.contains(where: { CharacterSet.controlCharacters.contains($0) }) { return (p, "The folder has a character that can’t be in a path.") }
    if !p.hasPrefix("/") { return (p, "Use the full path of a folder, like /Users/me/Sites/blog.") }
    if p.count > Limits.folder { return (p, "Use \(Limits.folder) characters or fewer for the folder.") }
    var parts: [Substring] = []
    for c in p.split(separator: "/") { if c == "." { continue }; if c == ".." { if !parts.isEmpty { parts.removeLast() }; continue }; parts.append(c) }
    p = "/" + parts.joined(separator: "/")
    if p == "/" { return (p, "Choose a folder, not the root of the disk.") }
    return (p, nil)
}

/// The checks that need only the typed values and the other sites: the first problem, with the value it is about.
/// Something not given yet is not an error: it only keeps Add unavailable.
func check(_ i: Input, editing id: Int?, sites: [Site], sharedPort: Int) -> (issue: Issue?, cleaned: Cleaned?) {
    let name = i.name.trimmingCharacters(in: .whitespacesAndNewlines)
    if name.count > Limits.name { return (Issue(field: .name, message: "Use \(Limits.name) characters or fewer for the name."), nil) }
    var folder = ""
    if !i.folder.trimmingCharacters(in: .whitespaces).isEmpty {
        let f = normalizeFolder(i.folder); if let e = f.error { return (Issue(field: .folder, message: e), nil) }; folder = f.path
    }
    guard let port = parsePort(i.port) else { return (Issue(field: .port, message: portMessage), nil) }
    let h = normalizeHostnames(i.hostnames)
    if let e = h.error { return (Issue(field: .hostnames, message: e), nil) }
    let others = sites.filter { $0.id != id }
    if port != 0 {
        if port == sharedPort { return (Issue(field: .port, message: "Port \(port) is the port for hostnames. Choose another."), nil) }
        if let o = others.first(where: { $0.port == port }) { return (Issue(field: .port, message: "Port \(port) is the own port of \(o.name)."), nil) }
    }
    for host in h.list { if let o = others.first(where: { $0.hostnames.contains(host) }) { return (Issue(field: .hostnames, message: "\(host) belongs to \(o.name) already."), nil) } }
    if id == nil && sites.count >= Limits.sites { return (Issue(field: .name, message: "There can be \(Limits.sites) sites at most."), nil) }
    let complete = !name.isEmpty && !folder.isEmpty && (port != 0 || !h.list.isEmpty)
    return (nil, complete ? Cleaned(name: name, folder: folder, port: port, hostnames: h.list) : nil)
}

/// "machine:port" for the site's own port, then each hostname on the port for hostnames (left out when it is 80).
func addresses(of s: Site, sharedPort: Int) -> [String] {
    (s.port != 0 ? ["\(machine):\(s.port)"] : []) + s.hostnames.map { sharedPort == 80 ? $0 : "\($0):\(sharedPort)" }
}

/// What the list of places offers: the sites by state, then the server's own pages.
enum Place: String, CaseIterable, Identifiable, Hashable {
    case all, on, off, missing, log, settings
    var id: String { rawValue }
    var title: String { ["all": "All Sites", "on": "On", "off": "Off", "missing": "Missing Folder", "log": "Log", "settings": "Settings"][rawValue]! }
    var symbol: String { ["all": "globe", "on": "checkmark.circle", "off": "circle", "missing": "exclamationmark.triangle", "log": "doc.text", "settings": "gearshape"][rawValue]! }
    var isFilter: Bool { ![.log, .settings].contains(self) }
}

/// How the server is doing, in words, with a tone that never stands alone.
enum Tone { case idle, good, working, warning, bad }
struct Status: Equatable { var label: String; var tone: Tone }
struct Problem: Equatable { var title: String; var detail: String }
enum SiteState: Equatable { case off, missing(String), applying, served }
enum Docker: Equatable { case thisMachine, remote(String) }
/// Settings' own pages, each a value's page as iOS 18 Wi-Fi's Configure Proxy: the choice, its fields, Save in the bar.
enum SettingPage: String, Hashable, Identifiable { case port, docker; var id: String { rawValue } }
/// The Docker page's choice before it is saved.
enum DockerChoice: Hashable { case thisMachine, another }
enum Load: Equatable { case ready, failed, unavailable }

struct SiteForm: Equatable, Identifiable {
    var id: Int? = nil
    var input = Input()
    var original = Input()
    /// A refusal from the disk, kept while the folder is as it was refused.
    var refusal: Issue? = nil
    var refusedFolder = ""
    var dirty: Bool { input != original }
    var title: String { id == nil ? "New Site" : "Edit Site" }
    var confirm: String { id == nil ? "Add" : "Save" }
}

// The agents' view (decisions/001): list, add and remove; never refused because of Docker.
struct ServerInfo: Equatable { var state: String; var sharedPort: Int; var problem: String? }
struct AgentSite: Equatable { var name: String; var folder: String; var port: Int; var hostnames: [String]; var enabled: Bool; var problem: String? }
enum AgentResult<T: Equatable>: Equatable { case ok(T), fail(String) }

/// The disk, as this machine's Docker sees it: a path is a folder (true) or a file (false); anything else is not there.
let disk: [String: Bool] = ["/Users/me/Sites/blog": true, "/Users/me/Sites/docs": true, "/Users/me/Sites/photos": true,
                            "/Users/me/Sites/status": true, "/Users/me/Sites/shop": true, "/Users/me/Sites/wiki": true,
                            "/Users/me/Sites/recipes": true, "/Users/me/Sites/demo": true, "/Users/me/notes.txt": false]

/// Nine sites: on and served, off, one whose folder is gone, own ports, hostnames, both.
func sampleSites() -> [Site] {
    [Site(id: 1, name: "Blog", folder: "/Users/me/Sites/blog", port: 8081, hostnames: ["blog.home"], enabled: true),
     Site(id: 2, name: "Docs", folder: "/Users/me/Sites/docs", port: 0, hostnames: ["docs.home", "handbook.home"], enabled: true),
     Site(id: 3, name: "Photos", folder: "/Users/me/Sites/photos", port: 8083, hostnames: [], enabled: false),
     Site(id: 4, name: "Portfolio", folder: "/Users/me/Sites/portfolio", port: 8090, hostnames: [], enabled: true),
     Site(id: 5, name: "Status", folder: "/Users/me/Sites/status", port: 8084, hostnames: ["status.home"], enabled: true),
     Site(id: 6, name: "Shop", folder: "/Users/me/Sites/shop", port: 0, hostnames: ["shop.home"], enabled: false),
     Site(id: 7, name: "Wiki", folder: "/Users/me/Sites/wiki", port: 8086, hostnames: ["wiki.home"], enabled: true),
     Site(id: 8, name: "Recipes and Kitchen Notes from the Allotment", folder: "/Users/me/Sites/recipes", port: 8087, hostnames: [], enabled: true),
     Site(id: 9, name: "Demo", folder: "/Users/me/Sites/demo", port: 8088, hostnames: [], enabled: false)]
}

let sampleLog = [
    "192.168.1.24 - - [30/Nov/2026:09:14:02 +0000] \"GET / HTTP/1.1\" 200 5120 \"-\" \"Safari/18\"",
    "192.168.1.24 - - [30/Nov/2026:09:14:02 +0000] \"GET /style.css HTTP/1.1\" 200 2210 \"-\" \"Safari/18\"",
    "192.168.1.31 - - [30/Nov/2026:09:15:40 +0000] \"GET /favicon.ico HTTP/1.1\" 404 153 \"-\" \"Chrome/131\"",
    "192.168.1.24 - - [30/Nov/2026:09:16:11 +0000] \"GET /posts/hello/ HTTP/1.1\" 200 3894 \"-\" \"Safari/18\"",
    "192.168.1.40 - - [30/Nov/2026:09:18:57 +0000] \"GET /recipes/bread/ HTTP/1.1\" 200 6120 \"-\" \"Firefox/133\"",
    "2026/11/30 09:19:03 [error] 29#29: *14 open() \"/srv/status/missing.html\" failed (2: No such file or directory)"]

@Observable final class Store {
    var sites: [Site] = sampleSites()
    var nextId = 10
    var sharedPort = 80
    var draftPort = "80"
    var container: ContainerState = .running
    /// The running container matches the saved settings.
    var current = true
    var serverProblem: String? = nil
    var rebuilding = false
    /// The site whose change is being made, while it is: its row and its page say so (story 006).
    var changing: Int? = nil
    /// How long the simulated rebuild takes: 0 applies at once (`-selftest`), nil holds the change (`-hold`).
    var rebuildDelay: Double? = Store.defaultDelay
    static var defaultDelay: Double? = 1.5
    var docker: Docker = .thisMachine
    var dockerDraft = ""
    var dockerDown = false
    var log = sampleLog
    var logFailed = false
    var load: Load = .ready
    /// A later refresh failed: the sites shown are the last known.
    var stale = false

    // Where the person is.
    var place: Place? = .all {
        // The place whose sites the list shows: on iPad the list stays beside Log and Settings (STYLE-GUIDE rule 19).
        didSet {
            if let place, place.isFilter { listPlace = place }
            if place != oldValue { settingPage = nil }
        }
    }
    var listPlace: Place = .all
    /// The Settings value whose page is open, if one is.
    var settingPage: SettingPage?
    var dockerChoice: DockerChoice = .thisMachine
    var selection: Int?
    var query = ""
    var sheet: SiteForm?
    var removing: Site?
    var opened: String?

    // MARK: Derived
    var sorted: [Site] { sites.sorted(by: byName) }
    func matches(_ s: Site) -> Bool {
        let q = query.trimmingCharacters(in: .whitespaces).lowercased()
        return q.isEmpty || s.name.lowercased().contains(q) || s.folder.lowercased().contains(q) || s.hostnames.contains { $0.contains(q) }
    }
    func sites(in place: Place) -> [Site] {
        sorted.filter { s in
            switch place {
            case .on: s.enabled
            case .off: !s.enabled
            case .missing: s.enabled && folderProblem(s.folder) != nil
            default: true
            }
        }
    }
    func visible(in place: Place) -> [Site] { sites(in: place).filter(matches) }
    func site(_ id: Int?) -> Site? { sites.first { $0.id == id } }
    var local: Bool { docker == .thisMachine }
    var dockerLabel: String {
        if case .remote(let a) = docker { return "Docker at " + a.replacingOccurrences(of: "tcp://", with: "").replacingOccurrences(of: "ssh://", with: "") }
        return "Docker on this machine"
    }
    /// Only this machine's own Docker can be asked about folders (decisions/004).
    func folderProblem(_ path: String) -> String? {
        guard local else { return nil }
        switch disk[path] { case nil: return "The folder is not there."; case false?: return "That is a file, not a folder."; default: return nil }
    }
    func state(of s: Site) -> SiteState {
        if !s.enabled { return .off }
        if let p = folderProblem(s.folder) { return .missing(p) }
        return container == .running && current && !rebuilding && !dockerDown ? .served : .applying
    }
    /// A site's line in the list: its addresses when served, otherwise why not.
    func line(of s: Site) -> String {
        if changing == s.id { return s.enabled ? "Turning On…" : "Turning Off…" }
        return switch state(of: s) {
        case .off: "Off"
        case .missing(let why): why
        case .applying: "Not served yet"
        case .served: addresses(of: s, sharedPort: sharedPort).joined(separator: " · ")
        }
    }
    var servable: [Site] { sites.filter { $0.enabled && folderProblem($0.folder) == nil } }
    /// A change is being made: nothing else can start.
    var inFlight: Bool { changing != nil || rebuilding }
    /// The change being made, in words, for the status row: which site, and which way.
    var changeLabel: String? {
        guard let s = site(changing) else { return nil }
        return (s.enabled ? "Turning on " : "Turning off ") + s.name
    }
    var canAdd: Bool { load == .ready && !inFlight && sites.count < Limits.sites }

    var status: Status {
        if rebuilding { return Status(label: servable.isEmpty ? "Turning Off" : "Restarting", tone: .working) }
        if dockerDown { return Status(label: "Docker Isn’t Answering", tone: .bad) }
        if servable.isEmpty {
            if sites.isEmpty { return Status(label: "No Sites Yet", tone: .idle) }
            if !sites.contains(where: { $0.enabled }) { return Status(label: "Every Site Is Off", tone: .idle) }
            return Status(label: "Nothing to Serve", tone: .warning)
        }
        switch container {
        case .running where current: return Status(label: "Serving \(servable.count) Site\(servable.count == 1 ? "" : "s")", tone: .good)
        case .running: return Status(label: "Running with Older Settings", tone: .warning)
        case .restarting: return Status(label: "Keeps Restarting", tone: .warning)
        default: return Status(label: "Not Running", tone: .bad)
        }
    }
    /// A warning only when sites should be served and the server isn't serving them as configured (story 009).
    var problem: Problem? {
        if dockerDown { return Problem(title: "Docker isn’t answering", detail: "Your sites are kept, and changes wait until it answers. Try again, or choose another Docker in Settings.") }
        if rebuilding || servable.isEmpty { return nil }
        let because = serverProblem
        switch container {
        case .running where current: return nil
        case .running: return Problem(title: "The server is running with older settings", detail: because ?? "A change hasn’t reached it yet.")
        case .restarting: return Problem(title: "The server keeps restarting", detail: because ?? "Its container stops as soon as it starts.")
        case .stopped: return Problem(title: "The server is not running", detail: because ?? "Its container stopped: exited (137).")
        case .absent: return Problem(title: "The server is not running", detail: because ?? "Its container is gone.")
        }
    }
    var serverInfo: ServerInfo {
        ServerInfo(state: rebuilding ? "restarting" : container.rawValue, sharedPort: sharedPort, problem: dockerDown ? "Docker isn’t answering." : problem?.detail)
    }

    // MARK: Apply: every change rebuilds the server; the last site off removes it (decisions/002).
    func apply() {
        changing = nil; rebuilding = false
        guard !dockerDown else { current = false; return }
        if servable.isEmpty { container = .absent; current = true; log = [] } else {
            container = .running; current = true; serverProblem = nil
            if log.isEmpty { log = sampleLog }
        }
    }
    func tryAgain() { serverProblem = nil; dockerDown = false; stale = false; load = load == .failed ? .ready : load; apply() }

    // MARK: Sites
    /// Saved at once; the server is then rebuilt, and until it is, the site's row and page say it is turning on or off
    /// and nothing else can be changed (story 006).
    func setEnabled(_ id: Int, _ on: Bool) {
        guard let i = sites.firstIndex(where: { $0.id == id }), !inFlight else { return }
        sites[i].enabled = on; changing = id; rebuilding = true
        guard let delay = rebuildDelay else { return }
        if delay == 0 { apply() } else { DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in self?.apply() } }
    }
    func remove(_ id: Int) {
        guard !inFlight else { return }
        sites.removeAll { $0.id == id }
        if selection == id { selection = nil }
        removing = nil; apply()
    }
    func openAdd() { guard canAdd else { return }; sheet = SiteForm() }
    func openEdit(_ s: Site) {
        let i = Input(name: s.name, folder: s.folder, port: s.port == 0 ? "" : String(s.port), hostnames: s.hostnames.joined(separator: ", "))
        sheet = SiteForm(id: s.id, input: i, original: i)
    }
    func issue(_ f: SiteForm) -> Issue? {
        if let r = f.refusal, f.input.folder == f.refusedFolder { return r }
        return check(f.input, editing: f.id, sites: sites, sharedPort: sharedPort).issue
    }
    func canSave(_ f: SiteForm) -> Bool {
        !inFlight && issue(f) == nil && check(f.input, editing: f.id, sites: sites, sharedPort: sharedPort).cleaned != nil && (f.id == nil || f.dirty)
    }
    /// Add or Save: the typed checks have passed; the disk is asked last and can refuse the folder (decisions/004).
    func commit() {
        guard var f = sheet, canSave(f), let c = check(f.input, editing: f.id, sites: sites, sharedPort: sharedPort).cleaned else { return }
        if let p = folderProblem(c.folder) { f.refusal = Issue(field: .folder, message: p); f.refusedFolder = f.input.folder; sheet = f; return }
        if let id = f.id, let i = sites.firstIndex(where: { $0.id == id }) {
            sites[i].name = c.name; sites[i].folder = c.folder; sites[i].port = c.port; sites[i].hostnames = c.hostnames
        } else {
            sites.append(Site(id: nextId, name: c.name, folder: c.folder, port: c.port, hostnames: c.hostnames, enabled: true))
            selection = nextId; nextId += 1; query = ""
            if place != .all && place != .on { place = .all }
        }
        sheet = nil; apply()
    }

    // MARK: Settings
    // Each value is changed on its own page, a draft until Save; going back discards it (stories 011 and 012).
    func openSetting(_ page: SettingPage) {
        draftPort = String(sharedPort)
        dockerChoice = local ? .thisMachine : .another
        if case .remote(let a) = docker { dockerDraft = a } else { dockerDraft = "" }
        settingPage = page
    }
    var portError: String? {
        let t = draftPort.trimmingCharacters(in: .whitespaces)
        guard let p = parsePort(t), p != 0 else { return t.isEmpty ? nil : portMessage }
        if let o = sites.first(where: { $0.port == p }) { return "Port \(p) is the own port of \(o.name)." }
        return nil
    }
    var portDirty: Bool { draftPort.trimmingCharacters(in: .whitespaces) != String(sharedPort) }
    var canSavePort: Bool { !inFlight && portDirty && portError == nil && (parsePort(draftPort) ?? 0) != 0 }
    func savePort() { guard canSavePort, let p = parsePort(draftPort) else { return }; sharedPort = p; draftPort = String(p); settingPage = nil; apply() }
    var dockerAddressError: String? {
        let t = dockerDraft.trimmingCharacters(in: .whitespaces)
        if t.isEmpty { return nil }
        return t.range(of: "^(tcp|ssh)://[A-Za-z0-9.-]+(:[0-9]{1,5})?$", options: .regularExpression) == nil ? "Use an address like tcp://192.168.1.20:2375." : nil
    }
    /// The Docker the page would save, or nil while the address isn't one yet.
    var draftDocker: Docker? {
        switch dockerChoice {
        case .thisMachine: return .thisMachine
        case .another:
            let t = dockerDraft.trimmingCharacters(in: .whitespaces)
            return t.isEmpty || dockerAddressError != nil ? nil : .remote(t)
        }
    }
    var canSaveDocker: Bool { !inFlight && draftDocker != nil && draftDocker != docker }
    func saveDocker() { guard canSaveDocker, let d = draftDocker else { return }; docker = d; dockerDown = false; settingPage = nil; apply() }
    /// The Docker's value on the Settings page: This Machine, or the other machine's address.
    var dockerValue: String {
        if case .remote(let a) = docker { return a.replacingOccurrences(of: "tcp://", with: "").replacingOccurrences(of: "ssh://", with: "") }
        return "This Machine"
    }

    // MARK: Agents (decisions/001)
    func agentList() -> (server: ServerInfo, sites: [AgentSite]) {
        (serverInfo, sorted.map { AgentSite(name: $0.name, folder: $0.folder, port: $0.port, hostnames: $0.hostnames, enabled: $0.enabled,
                                             problem: $0.enabled ? folderProblem($0.folder) : nil) })
    }
    func agentAdd(name: String, folder: String, port: Int?, hostnames: [String]) -> AgentResult<ServerInfo> {
        if name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return .fail("Give the site a name.") }
        if folder.trimmingCharacters(in: .whitespaces).isEmpty { return .fail("Give the full path of the folder.") }
        if let p = port, p != 0, !(1...65535).contains(p) { return .fail(portMessage) }
        let input = Input(name: name, folder: folder, port: (port ?? 0) == 0 ? "" : String(port!), hostnames: hostnames.joined(separator: ","))
        let r = check(input, editing: nil, sites: sites, sharedPort: sharedPort)
        if let i = r.issue { return .fail(i.message) }
        guard let c = r.cleaned else { return .fail("A site needs a port, a hostname, or both.") }
        if let p = folderProblem(c.folder) { return .fail(p) }
        sites.append(Site(id: nextId, name: c.name, folder: c.folder, port: c.port, hostnames: c.hostnames, enabled: true)); nextId += 1
        apply()
        return .ok(serverInfo)
    }
    func agentRemove(name: String) -> AgentResult<Int> {
        let n = sites.filter { $0.name == name }.count
        if n == 0 { return .fail("There is no such site.") }
        sites.removeAll { $0.name == name }
        if let s = selection, site(s) == nil { selection = nil }
        apply(); return .ok(n)
    }
}

/// `-selftest`: each story criterion the model can decide, PASS or FAIL, then exit.
enum SelfTest {
    static func run() -> Bool {
        var failures = 0
        Store.defaultDelay = 0
        func expect(_ ok: Bool, _ what: String) { print((ok ? "PASS " : "FAIL ") + what); if !ok { failures += 1 } }
        let s = Store()
        expect(s.sorted.map(\.name).first == "Blog" && s.sorted.map(\.name).last == "Wiki", "002 sites in order of name, ignoring case")
        expect(s.status.label == "Serving 5 Sites", "001 counts only sites on with their folder (\(s.status.label))")
        expect(s.line(of: s.site(4)!) == "The folder is not there.", "010 a missing folder gives its reason")
        expect(s.line(of: s.site(3)!) == "Off", "002 an off site says so")
        expect(s.line(of: s.site(1)!) == "studio.local:8081 · blog.home", "003 addresses: own port, then hostnames without :80")
        expect(s.sites(in: .missing).map(\.id) == [4], "002 narrow to missing folders")
        s.sharedPort = 8080
        expect(addresses(of: s.site(2)!, sharedPort: s.sharedPort) == ["docs.home:8080", "handbook.home:8080"], "003 hostnames carry the port")
        s.sharedPort = 80
        expect(check(Input(name: "N", folder: "/Users/me/Sites/blog", port: "80a"), editing: nil, sites: s.sites, sharedPort: 80).issue?.message == portMessage, "004 port checked as typed")
        expect(check(Input(name: "N", folder: "/Users/..", port: "9000"), editing: nil, sites: s.sites, sharedPort: 80).issue?.field == .folder, "004 a folder resolving to the root is refused")
        expect(check(Input(name: "N", folder: "/x", port: "8081"), editing: nil, sites: s.sites, sharedPort: 80).issue?.message == "Port 8081 is the own port of Blog.", "004 another site's port is refused")
        expect(check(Input(name: "N", folder: "/x", port: "", hostnames: "Blog.Home."), editing: nil, sites: s.sites, sharedPort: 80).issue?.message == "blog.home belongs to Blog already.", "004 hostnames normalised, clash refused")
        expect(check(Input(name: "N", folder: "/x"), editing: nil, sites: s.sites, sharedPort: 80).cleaned == nil, "004 needs a port or a hostname")
        expect(normalizeHostnames("b.home, a.home a.home").list == ["a.home", "b.home"], "004 hostnames sorted and de-duplicated")
        expect(check(Input(name: "Blog", folder: "/Users/me/Sites/blog", port: "8081", hostnames: "blog.home"), editing: 1, sites: s.sites, sharedPort: 80).issue == nil, "005 a site never clashes with itself")
        s.sheet = SiteForm(input: Input(name: "Notes", folder: "/Users/me/Sites/notes", port: "8095"))
        s.commit()
        expect(s.sheet?.refusal?.message == "The folder is not there." && s.sheet?.input.name == "Notes", "004 a missing folder is refused and the typing kept")
        s.sheet = SiteForm(input: Input(name: "Notes", folder: "/Users/me/Sites/demo", port: "8095")); s.query = "doc"
        s.commit()
        expect(s.sheet == nil && s.site(s.selection)?.name == "Notes" && s.site(s.selection)?.enabled == true && s.query.isEmpty, "004 added: on, open, search cleared")
        let e = Store(); e.openEdit(e.site(1)!)
        expect(e.sheet.map(e.canSave) == false, "005 nothing changed, nothing to save")
        e.sheet?.input.name = "Blog 2"; e.sheet?.input.name = "Blog"
        expect(e.sheet?.dirty == false, "008 putting a value back counts as no change")
        let c = Store(); c.rebuildDelay = nil; c.setEnabled(1, false)
        expect(c.line(of: c.site(1)!) == "Turning Off…" && c.changeLabel == "Turning off Blog" && c.status.label == "Restarting", "006 the changing site is named while the change is made")
        expect(c.line(of: c.site(2)!) == "Not served yet", "001 while rebuilt, no other site claims to be served")
        c.setEnabled(3, true)
        expect(c.site(3)?.enabled == false && !c.canAdd, "006 no other change can start while one is made")
        c.apply()
        expect(c.changing == nil && c.line(of: c.site(1)!) == "Off", "006 the change made, the row says Off")
        let o = Store(); for id in [1, 2, 4, 5, 7, 8] { o.setEnabled(id, false) }
        expect(o.container == .absent && o.status.label == "Every Site Is Off" && o.sites.count == 9, "006 the last site off removes the server, keeps the sites")
        o.setEnabled(1, true)
        expect(o.container == .running, "006 a site on starts the server")
        let p = Store(); p.container = .stopped
        expect(p.problem?.title == "The server is not running", "009 not running is a warning")
        p.tryAgain()
        expect(p.problem == nil, "009 trying again serves and the warning goes")
        let q = Store(); q.openSetting(.port)
        expect(!q.canSavePort, "011 nothing changed, nothing to save")
        q.draftPort = "8081"
        expect(q.portError == "Port 8081 is the own port of Blog." && !q.canSavePort, "011 a site's own port is refused")
        q.draftPort = "8080"; q.settingPage = nil; q.openSetting(.port)
        expect(q.draftPort == "80" && q.sharedPort == 80, "011 going back discards the draft: the port is put back as it was")
        q.draftPort = "8080"; q.savePort()
        expect(q.sharedPort == 8080 && q.settingPage == nil && q.line(of: q.site(1)!) == "studio.local:8081 · blog.home:8080", "011 saving shows the new port")
        let r = Store(); r.openSetting(.docker)
        expect(r.dockerChoice == .thisMachine && !r.canSaveDocker, "012 this machine's Docker is the one ticked, nothing to save")
        r.dockerChoice = .another; r.dockerDraft = "192.168.1.20"
        expect(r.dockerAddressError != nil && !r.canSaveDocker, "012 an address that doesn't look like one can't be saved")
        r.dockerDraft = "tcp://192.168.1.20:2375"; r.saveDocker()
        expect(r.dockerLabel == "Docker at 192.168.1.20:2375" && r.dockerValue == "192.168.1.20:2375" && r.folderProblem("/nowhere") == nil, "012/010 another Docker: folders aren't checked")
        r.openSetting(.docker)
        expect(r.dockerChoice == .another && r.dockerDraft == "tcp://192.168.1.20:2375", "012 the page ticks the machine in use")
        r.dockerChoice = .thisMachine; r.saveDocker()
        expect(r.local, "012 back to this machine's Docker with no address to type")
        let a = Store()
        expect(a.agentAdd(name: "", folder: "/x", port: 9000, hostnames: []) == .fail("Give the site a name."), "017 a missing name is refused")
        expect(a.agentRemove(name: "Nope") == .fail("There is no such site."), "018 an unknown name is refused")
        expect(a.agentRemove(name: "Blog") == .ok(1), "018 removes by exact name")
        print(failures == 0 ? "ALL PASS" : "\(failures) FAILED")
        return failures == 0
    }
}
