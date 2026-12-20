// The prototype's data and rules, with no interface: the machine's services and its service manager, held in memory.
// Nothing on the machine is touched. `-selftest` runs every story's rules from here (SelfTest.swift).
import Foundation
import Observation

/// What the service manager says a service is doing.
enum ServiceState: String, CaseIterable {
    case running, starting, paused, stopping, stopped, failed, unknown
    /// The state in words: it is always shown as a word, never by colour alone (stories/001).
    var word: String { rawValue.capitalized }
    /// Running, starting and paused services are up: their first action is Stop (stories/005).
    var isUp: Bool { self == .running || self == .starting || self == .paused }
}

/// What the manager does when the program stops on its own.
enum RestartPolicy: String, CaseIterable, Identifiable {
    case never = "Never", onFailure = "On Failure", always = "Always"
    var id: String { rawValue }
}

/// A setting the manager may or may not keep, and may or may not have reported (stories/004).
enum Reading<Value: Equatable>: Equatable {
    case value(Value)
    /// The manager keeps this setting but didn't report it.
    case notAvailable
    /// The manager can't keep this setting at all.
    case notSupported
    var value: Value? { if case .value(let v) = self { v } else { nil } }
}

struct Service: Identifiable, Equatable {
    var id: String { label }
    var label: String
    var description: Reading<String>
    var state: ServiceState
    /// The manager's own words about the state ("Up 3 days", "Exited with code 1 at 02:14").
    var detail: String
    var startsAutomatically: Reading<Bool>
    var restart: Reading<RestartPolicy>
    var program: String
    var arguments: [String] = []
    var workingDirectory: String = ""
    /// The environment's variable names only: values can hold passwords and keys, so they are never shown
    /// (decisions/002).
    var environment: [String] = []
    var runsAs: String = ""
    var definedIn: String = ""
}

/// The machine's service manager, and what it lets the person do.
struct Manager: Equatable {
    var available = true
    /// The manager's own sentence when it isn't usable ("This machine has no systemd running…").
    var problem = ""
    var kind = "systemd"
    /// Whether it starts, stops, changes, registers and unregisters services from here (decisions/005).
    var changes = true
    /// Whether it keeps a restart delay for a new service (stories/007).
    var keepsDelay = true
}

/// A narrowing of the list by state (stories/002).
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
    /// The words for a filter with nothing in it.
    var nothing: String {
        switch self {
        case .all: "Services the service manager runs appear here."
        case .running: "No service is running right now."
        case .stopped: "No service is stopped right now."
        case .failed: "No service has failed."
        case .auto: "No service starts automatically."
        }
    }
    /// Its group among the filters: everything; by state; by how it starts.
    var group: Int { self == .all ? 0 : self == .auto ? 2 : 1 }
    func matches(_ s: Service) -> Bool {
        switch self {
        case .all: true
        case .running: s.state == .running || s.state == .starting   // Running includes starting
        case .stopped: s.state == .stopped
        case .failed: s.state == .failed
        case .auto: s.startsAutomatically == .value(true)              // only those that say so
        }
    }
}

/// A change that didn't work, told in the manager's terms (stories/010).
struct Refusal: Equatable, Identifiable {
    var id: String { title + message }
    var title: String
    var message: String
    static let notAllowed = Refusal(title: "Not Allowed",
        message: "The operating system didn’t allow this. Changing a service needs administrator rights, which Services doesn’t raise on its own. Nothing was changed.")
    static func partial(_ what: String) -> Refusal {
        Refusal(title: "Didn’t Work", message: "\(what) stopped part-way. Part of the change may already have been made: the service shows what the machine has now.")
    }
}

/// The work under way on a service while the operating system answers (stories/005).
enum Work: String { case starting = "Starting…", stopping = "Stopping…", restarting = "Restarting…", saving = "Saving…" }

enum Limits { static let label = 200, program = 4000, description = 1000, delay = 86_400 }

/// Natural, case-insensitive name order: svc2 before svc10 (stories/001).
func byName(_ a: String, _ b: String) -> Bool { a.localizedStandardCompare(b) == .orderedAscending }
func isFullPath(_ p: String) -> Bool { p.hasPrefix("/") || p.range(of: "^[A-Za-z]:[\\\\/]", options: .regularExpression) != nil }

/// The new-service form's values (stories/007).
struct Draft: Equatable {
    enum Field: Hashable { case name, program, arguments, description, workingDirectory, environment, delay }
    var name = "", program = "", arguments = "", description = "", workingDirectory = "", environment = ""
    var startsAutomatically = false
    var restart: RestartPolicy = .never
    var delay = ""
    /// Anything typed or changed: Cancel then asks first (stories/008).
    var touched: Bool { self != Draft() }
    var ready: Bool { !name.trimmingCharacters(in: .whitespaces).isEmpty && !program.trimmingCharacters(in: .whitespaces).isEmpty }
    var argumentList: [String] { lines(arguments) }
    var environmentLines: [String] { lines(environment) }
    private func lines(_ s: String) -> [String] { s.split(separator: "\n").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty } }

    /// The first problem, with the field it is about; nil when there is none. A blank field is not a problem: it only
    /// keeps Add from being chosen.
    func problem(taken: [String], keepsDelay: Bool) -> (Field, String)? {
        let n = name.trimmingCharacters(in: .whitespaces)
        if n.count > Limits.label { return (.name, "Use \(Limits.label) characters or fewer.") }
        if !n.isEmpty && n.range(of: "^[A-Za-z0-9][A-Za-z0-9._-]*$", options: .regularExpression) == nil {
            return (.name, "Start with a letter or digit, then use letters, digits, “.”, “_” or “-”, like report-mailer.")
        }
        if taken.contains(where: { $0.caseInsensitiveCompare(n) == .orderedSame }) { return (.name, "A service called “\(n)” is there already.") }
        let p = program.trimmingCharacters(in: .whitespaces)
        if !p.isEmpty && !isFullPath(p) { return (.program, "Use the program’s full path, like /usr/local/bin/sync.") }
        if p.count > Limits.program { return (.program, "Use \(Limits.program) characters or fewer.") }
        if description.count > Limits.description { return (.description, "Use \(Limits.description) characters or fewer.") }
        let w = workingDirectory.trimmingCharacters(in: .whitespaces)
        if !w.isEmpty && !isFullPath(w) { return (.workingDirectory, "Use a folder’s full path, like /var/lib/sync.") }
        for line in environmentLines where !(line.firstIndex(of: "=").map { $0 != line.startIndex } ?? false) {
            return (.environment, "Write each variable as NAME=value, one per line.")
        }
        if keepsDelay && !delay.isEmpty {
            guard delay.allSatisfy(\.isNumber), delay.count <= 5, let d = Int(delay), d <= Limits.delay else {
                return (.delay, "Use a whole number of seconds from 0 to 86,400.")
            }
        }
        return nil
    }
}

enum Phase { case loading, ready, failed }

@Observable final class Store {
    var services: [Service] = sample
    var manager = Manager()
    var phase: Phase = .ready
    /// When the last refresh failed, the time of the readings still shown (stories/011).
    var staleSince: Date?
    var filter: Filter = .all
    var query = ""
    /// The open service.
    var selection: String?
    /// The open service stays listed after a change, until the person chooses another service, filter or search
    /// (decisions/004).
    var keptListed: String?
    /// The open service that was removed elsewhere: its detail says so (stories/011).
    var removed: String?
    var work: [String: Work] = [:]
    var refusal: Refusal?
    /// Services that fail as soon as they start, as the sample's backup job does.
    var failsToStart: Set<String> = ["backup-sync"]
    /// The operating system refuses every change (a person without administrator rights).
    var refuses = false

    var sorted: [Service] { services.sorted { byName($0.label, $1.label) } }
    func count(_ f: Filter) -> Int { services.filter(f.matches).count }
    func service(_ label: String?) -> Service? { services.first { $0.label == label } }

    private var trimmedQuery: String { query.trimmingCharacters(in: .whitespaces) }
    func matchesSearch(_ s: Service) -> Bool {
        let q = trimmedQuery
        return q.isEmpty || s.label.localizedCaseInsensitiveContains(q) || (s.description.value ?? "").localizedCaseInsensitiveContains(q)
    }
    /// The services the list shows: the filter, then the search; the open service stays after a change.
    var visible: [Service] { sorted.filter { $0.label == keptListed || (filter.matches($0) && matchesSearch($0)) } }
    var searching: Bool { !trimmedQuery.isEmpty }

    /// The line under the list: how many are running, or how many there are (stories/001).
    var summary: String {
        let shown = visible
        if shown.isEmpty { return "No services" }
        if filter == .running || filter == .stopped || filter == .failed {
            return shown.count == 1 ? "1 service" : "\(shown.count) services"
        }
        return "\(shown.filter { Filter.running.matches($0) }.count) running of \(shown.count)"
    }

    func choose(_ label: String?) { keptListed = nil; removed = nil; selection = label }
    func choose(filter f: Filter) {
        keptListed = nil; filter = f
        if let s = service(selection), !f.matches(s) { selection = nil }
    }
    func search(_ text: String) { keptListed = nil; query = text }

    // MARK: Changes. Each changes only what it names; a refusal changes nothing (stories/005, 006, 010).

    private func change(_ label: String, _ body: (inout Service) -> Refusal?) {
        guard manager.changes, let i = services.firstIndex(where: { $0.label == label }) else { return }
        if refuses { refusal = .notAllowed; return }
        var copy = services[i]
        if let r = body(&copy) { services[i] = copy; refusal = r; return }
        services[i] = copy
        if label == selection { keptListed = label }
    }

    /// Start, Stop or Restart, after the operating system's answer: `answer` is how long it takes (0 in tests).
    func act(_ work: Work, on label: String, answer: TimeInterval = 1.2) {
        guard manager.changes, self.work[label] == nil else { return }
        if answer == 0 { finish(work, label); return }
        self.work[label] = work
        DispatchQueue.main.asyncAfter(deadline: .now() + answer) { self.work[label] = nil; self.finish(work, label) }
    }
    private func finish(_ work: Work, _ label: String) {
        change(label) { s in
            switch work {
            case .stopping: s.state = .stopped; s.detail = "Stopped just now"; return nil
            case .starting, .restarting:
                if failsToStart.contains(label) {
                    s.state = .failed; s.detail = "Exited with code 1 just now"
                    return Refusal(title: "Didn’t Work", message: "\(label) started and then stopped straight away. It is now Failed.")
                }
                s.state = .running; s.detail = work == .starting ? "Up a few seconds" : "Restarted just now"; return nil
            case .saving: return nil
            }
        }
    }

    func setStartsAutomatically(_ on: Bool, for label: String) { change(label) { $0.startsAutomatically = .value(on); return nil } }
    func setRestart(_ policy: RestartPolicy, for label: String) { change(label) { $0.restart = .value(policy); return nil } }
    /// Saves a description. Over 1,000 characters it is refused and the text stays where the person typed it.
    @discardableResult func setDescription(_ text: String, for label: String) -> Bool {
        if text.count > Limits.description {
            refusal = Refusal(title: "Check the Details", message: "Use \(Limits.description) characters or fewer for the description.")
            return false
        }
        change(label) { $0.description = .value(text.trimmingCharacters(in: .whitespacesAndNewlines)); return nil }
        return refusal == nil
    }

    var taken: [String] { services.map(\.label) }
    /// Adds a stopped service and opens it, clearing any filter or search that would hide it (stories/007).
    @discardableResult func register(_ d: Draft) -> Bool {
        guard manager.changes, d.ready, d.problem(taken: taken, keepsDelay: manager.keepsDelay) == nil else { return false }
        if refuses { refusal = .notAllowed; return false }
        let name = d.name.trimmingCharacters(in: .whitespaces)
        services.append(Service(label: name, description: d.description.isEmpty ? .value("") : .value(d.description), state: .stopped,
            detail: "Registered just now", startsAutomatically: .value(d.startsAutomatically), restart: .value(d.restart),
            program: d.program.trimmingCharacters(in: .whitespaces), arguments: d.argumentList,
            workingDirectory: d.workingDirectory.trimmingCharacters(in: .whitespaces),
            environment: d.environmentLines.map { String($0.prefix { $0 != "=" }) }, runsAs: "root",
            definedIn: "/etc/systemd/system/\(name).service"))
        let added = services.last!
        if !filter.matches(added) { filter = .all }
        if !matchesSearch(added) { query = "" }
        choose(name)
        return true
    }

    /// Removes a service from the manager; the program it ran is kept (stories/009).
    @discardableResult func unregister(_ label: String) -> Bool {
        guard manager.changes else { return false }
        if refuses { refusal = .notAllowed; return false }
        services.removeAll { $0.label == label }
        if selection == label { selection = nil; keptListed = nil }
        return true
    }

    /// A refresh from the machine: every five seconds, on a host event, on reconnect (stories/011). The open service,
    /// if it went, is reported rather than recreated.
    func reload(_ fresh: [Service]) {
        services = fresh; staleSince = nil; phase = .ready
        if let open = selection, !fresh.contains(where: { $0.label == open }) { removed = open; keptListed = nil; work[open] = nil }
    }
    /// A refresh that failed: the last readings stay, marked with their time.
    func refreshFailed(at time: Date) { if phase == .ready { staleSince = staleSince ?? time } else { phase = .failed } }
}

let sample: [Service] = [
    Service(label: "nginx", description: .value("Web server and reverse proxy"), state: .running, detail: "Up 3 days",
            startsAutomatically: .value(true), restart: .value(.onFailure), program: "/usr/sbin/nginx", arguments: ["-g", "daemon off;"],
            workingDirectory: "/", environment: ["NGINX_ENV", "TZ"], runsAs: "www-data", definedIn: "/etc/systemd/system/nginx.service"),
    Service(label: "postgres", description: .value("Database server for the notes and projects apps"), state: .running, detail: "Up 12 days",
            startsAutomatically: .value(true), restart: .value(.always), program: "/usr/lib/postgresql/16/bin/postgres",
            arguments: ["-D", "/var/lib/postgresql/16/main"], workingDirectory: "/var/lib/postgresql", environment: ["PGDATA"],
            runsAs: "postgres", definedIn: "/etc/systemd/system/postgres.service"),
    Service(label: "backup-sync", description: .value("Copies the nightly backup to the second disk"), state: .failed,
            detail: "Exited with code 1 at 02:14", startsAutomatically: .value(true), restart: .value(.onFailure),
            program: "/usr/local/bin/backup-sync", arguments: ["--target", "/mnt/backup"], workingDirectory: "/var/lib/backup",
            environment: ["AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"], runsAs: "backup", definedIn: "/etc/systemd/system/backup-sync.service"),
    Service(label: "cron-reports", description: .value("Weekly usage report mailer"), state: .stopped, detail: "Stopped yesterday",
            startsAutomatically: .value(false), restart: .value(.never), program: "/opt/reports/run", workingDirectory: "/opt/reports",
            runsAs: "reports", definedIn: "/etc/systemd/system/cron-reports.service"),
    Service(label: "redis", description: .value("In-memory cache"), state: .starting, detail: "Waiting for the socket",
            startsAutomatically: .value(true), restart: .value(.always), program: "/usr/bin/redis-server", arguments: ["/etc/redis/redis.conf"],
            workingDirectory: "/var/lib/redis", runsAs: "redis", definedIn: "/etc/systemd/system/redis.service"),
    Service(label: "metrics-agent", description: .value("Sends host metrics to the dashboard every 15 seconds"), state: .running, detail: "Up 6 hours",
            startsAutomatically: .value(true), restart: .value(.onFailure), program: "/usr/local/bin/metrics-agent", arguments: ["--interval", "15s"],
            workingDirectory: "/", environment: ["METRICS_TOKEN"], runsAs: "metrics", definedIn: "/etc/systemd/system/metrics-agent.service"),
    Service(label: "print-spooler", description: .value("Queues documents for the office printer"), state: .paused, detail: "Paused by an administrator",
            startsAutomatically: .value(true), restart: .value(.onFailure), program: "/usr/sbin/cupsd", arguments: ["-f"], workingDirectory: "/",
            runsAs: "root", definedIn: "/etc/systemd/system/print-spooler.service"),
    Service(label: "legacy-vpn", description: .value(""), state: .stopped, detail: "", startsAutomatically: .notAvailable,
            restart: .notSupported, program: "/opt/vpn/bin/vpnd", definedIn: "/etc/systemd/system/legacy-vpn.service"),
    Service(label: "sshd", description: .value("Remote login"), state: .stopped, detail: "Stopped 2 hours ago", startsAutomatically: .value(true),
            restart: .value(.always), program: "/usr/sbin/sshd", arguments: ["-D"], workingDirectory: "/", runsAs: "root",
            definedIn: "/etc/systemd/system/sshd.service"),
    Service(label: "docker-helper", description: .value("Prunes unused container images each night"), state: .stopping,
            detail: "Waiting for the program to exit", startsAutomatically: .value(false), restart: .value(.never),
            program: "/usr/local/bin/docker-helper", arguments: ["prune"], workingDirectory: "/", runsAs: "root",
            definedIn: "/etc/systemd/system/docker-helper.service"),
    Service(label: "worker2", description: .value("Queue worker for the projects app"), state: .running, detail: "Up 2 days",
            startsAutomatically: .value(true), restart: .value(.always), program: "/opt/projects/bin/worker", arguments: ["--queue", "2"],
            workingDirectory: "/opt/projects", runsAs: "projects", definedIn: "/etc/systemd/system/worker2.service"),
    Service(label: "worker10", description: .value("Queue worker for the projects app"), state: .running, detail: "Up 2 days",
            startsAutomatically: .value(true), restart: .value(.always), program: "/opt/projects/bin/worker", arguments: ["--queue", "10"],
            workingDirectory: "/opt/projects", runsAs: "projects", definedIn: "/etc/systemd/system/worker10.service"),
    Service(label: "unreadable-unit", description: .notAvailable, state: .unknown,
            detail: "Couldn’t read this unit: permission denied", startsAutomatically: .notAvailable, restart: .notAvailable,
            program: "", definedIn: "/etc/systemd/system/unreadable-unit.service"),
]
