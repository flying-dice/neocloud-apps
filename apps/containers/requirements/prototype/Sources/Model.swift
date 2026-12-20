// The prototype's data and rules: Docker's containers, stacks, images, volumes, networks and the app's recipes, held in
// memory. Nothing is contacted. No SwiftUI here, so the rules run without a window (SelfTest.swift, -selftest).
import Foundation
import Observation

// MARK: - Containers

/// A container's state: five states, each with its own shape (StateTile) as well as its colour (story 001).
enum RunState: String, CaseIterable {
    case running, restarting, paused, stopped, created
    var title: String { ["running": "Running", "restarting": "Restarting", "paused": "Paused", "stopped": "Stopped", "created": "Created"][rawValue]! }
    /// Whether Docker counts it as up: a restarting container can be stopped (story 005).
    var isUp: Bool { self == .running || self == .restarting }
}

struct Port: Hashable {
    var address = ""        // empty: every address (IPv4 and IPv6 read once)
    var host: Int?          // nil: not published
    var container: Int
    var proto = "tcp"
    /// `8080→80/tcp`, or `80/tcp` when it isn't published (story 004).
    var text: String {
        guard let host else { return "\(container)/\(proto)" }
        return (address.isEmpty ? "" : address + ":") + "\(host)→\(container)/\(proto)"
    }
}

struct Mount: Hashable {
    var volume: Bool        // a named volume, or a folder on the host
    var source: String
    var target: String
    var readOnly = false
}

struct Variable: Hashable { var name: String; var value: String }

struct Container: Identifiable, Hashable {
    let id: Int
    var name: String
    var image: String
    var state: RunState
    /// Docker's own words for how long: "Up 3 hours", "Exited (1) 5 minutes ago".
    var status: String
    var stack: String? = nil
    var command = ""
    var entrypoint = ""
    var restart = "unless-stopped"
    var retries: Int? = nil
    var health: String? = nil
    var ports: [Port] = []
    var mounts: [Mount] = []
    var networks: [String] = ["bridge"]
    var variables: [Variable] = []
    var labels: [Variable] = []
    var workdir = ""
    var user = ""
    var hostname = ""
    var dependsOn: [String] = []
    var logs: [String] = []
}

/// What a place holds: all the containers, a stack's, or one of Docker's resources, or the recipes.
enum Place: Hashable, Identifiable {
    case all, stack(String), images, volumes, networks, recipes
    var id: String { "\(self)" }
    var title: String {
        switch self {
        case .all: "All Containers"
        case .stack(let name): name
        case .images: "Images"
        case .volumes: "Volumes"
        case .networks: "Networks"
        case .recipes: "Recipes"
        }
    }
    /// Symbols the kit bundles (packages/kit/src/foundation/generated/symbols.ts), so the web shows the same.
    var symbol: String {
        switch self {
        case .all: "square.grid.2x2"
        case .stack: "square.stack.3d.up"
        case .images: "opticaldisc"   // a disk image; not yet in the kit's bundled set (a shared need)
        case .volumes: "archivebox"
        case .networks: "globe"
        case .recipes: "hammer"
        }
    }
    /// The primary action of the place, top right (STYLE-GUIDE rules 4 and 20).
    var add: String {
        switch self {
        case .all, .stack: "New Container"
        case .images: "Pull Image"
        case .volumes: "New Volume"
        case .networks: "New Network"
        case .recipes: "New Recipe"
        }
    }
    /// Whether the place has a primary action. A stack has none: what Compose made can't be added to here (out of scope:
    /// no Compose authoring), so its list keeps only ⋯ with the stack's actions (rules 4 and 20; story 007).
    var canAdd: Bool { if case .stack = self { return false }; return true }
    var holdsContainers: Bool { self == .all || { if case .stack = self { return true }; return false }() }
}

/// A page pushed over the item: a container's logs, a recipe's build output.
enum Page: Hashable { case logs(Int), output(Int) }

/// The item in front of the person.
enum Selection: Hashable {
    case container(Int), image(Int), volume(String), network(String), recipe(Int)
}

// MARK: - Docker's resources and the recipes

struct DockerImage: Identifiable, Hashable {
    let id: Int
    var reference: String?   // nil: a dangling image
    var digest: String
    var size: Int            // MB
    var age: String          // "3 weeks ago"
    var users: [String]      // the containers that use it
}

struct Volume: Identifiable, Hashable {
    var id: String { name }
    var name: String
    var driver = "local"
    var created: String
    var anonymous = false
    var users: [String] = []
    var mountpoint: String { "/var/lib/docker/volumes/\(name)/_data" }
}

struct Network: Identifiable, Hashable {
    var id: String { name }
    var name: String
    var driver = "bridge"
    var subnet = ""
    var gateway = ""
    var isInternal = false
    var attachable = false
    /// Docker's own: bridge, host and none can't be removed (story 016).
    var builtIn = false
    var containers: [String] = []
}

enum BuildResult: Hashable {
    case never, succeeded(String), failed(String, String)   // when; when and Docker's words
}

struct Recipe: Identifiable, Hashable {
    let id: Int
    var name: String
    var dockerfile: String
    var last: BuildResult = .never
    var building = false
    /// The last build was cancelled (story 023): said on the recipe, with no failure recorded.
    var cancelled = false
    var output: [String] = []
}

/// A refusal from Docker, as an alert: what was being done, then Docker's words unchanged (story 019).
struct Failure: Identifiable, Hashable {
    var id: String { title + words }
    var title: String
    var words: String
}

// MARK: - The store

@Observable
final class Store {
    var containers: [Container] = Samples.containers
    var images: [DockerImage] = Samples.images
    var volumes: [Volume] = Samples.volumes
    var networks: [Network] = Samples.networks
    var recipes: [Recipe] = Samples.recipes
    /// The open place (nil: the places themselves, on iPhone) and the item in front.
    var place: Place? = .all
    var selection: Selection?
    /// The pages pushed over the item.
    var path: [Page] = []
    /// The node didn't answer at all (story 025): told apart from Docker being unreachable.
    var failed = false
    /// Docker couldn't be reached: Docker's reason (story 017).
    var unreachable: String?
    /// The Docker in use: empty for this node's (story 018).
    var address = ""
    var version = "27.4.1"
    var failure: Failure?
    /// Containers Docker is working on (story 005): starting, stopping or restarting.
    var busy: Set<Int> = []
    /// The image being pulled and how far along (story 012).
    var pulling: (reference: String, progress: Double)?
    /// A pull the person cancelled (story 023): its row stays, saying so, until they leave Images or pull again.
    var cancelledPull: String?

    var dockerName: String { address.isEmpty ? "this node" : address }

    // Containers in natural name order, ignoring case (story 001).
    func containers(in place: Place) -> [Container] {
        let all = containers.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
        if case .stack(let name) = place { return all.filter { $0.stack == name } }
        return all
    }
    var stacks: [String] { Array(Set(containers.compactMap(\.stack))).sorted { $0.localizedStandardCompare($1) == .orderedAscending } }
    func count(_ place: Place) -> Int {
        switch place {
        case .all, .stack: containers(in: place).count
        case .images: images.count
        case .volumes: volumes.count
        case .networks: networks.count
        case .recipes: recipes.count
        }
    }
    func container(_ id: Int) -> Container? { containers.first { $0.id == id } }
    func container(named name: String) -> Container? { containers.first { $0.name == name } }

    // MARK: Acting on containers

    /// Start or stop in one step, nothing asked (story 005). A start Docker refuses leaves it stopped and says why.
    func toggle(_ id: Int) {
        guard let i = containers.firstIndex(where: { $0.id == id }) else { return }
        if containers[i].state.isUp {
            containers[i].state = .stopped; containers[i].status = "Exited (0) less than a second ago"
        } else if containers[i].name == "object-store" {
            failure = Failure(title: "Couldn’t Start “object-store”", words: Samples.portInUse)
        } else {
            containers[i].state = .running; containers[i].status = "Up less than a second"
        }
    }
    func restart(_ id: Int) {
        guard let i = containers.firstIndex(where: { $0.id == id }), containers[i].state.isUp else { return }
        containers[i].state = .running; containers[i].status = "Up less than a second"
    }
    func remove(_ id: Int) {
        containers.removeAll { $0.id == id }
        if selection == .container(id) { selection = nil }
    }
    func save(_ container: Container) {
        if let i = containers.firstIndex(where: { $0.id == container.id }) { containers[i] = container } else { containers.append(container) }
    }
    var nextID: Int { (containers.map(\.id).max() ?? 0) + 1 }

    // MARK: Stacks, in dependency order (story 006)

    /// The stack's containers in start order: each after those it depends on; with none declared, by name.
    func startOrder(_ stack: String) -> [String] {
        let members = containers(in: .stack(stack))
        var order: [String] = []
        func visit(_ c: Container, _ seen: Set<String>) {
            guard !order.contains(c.name), !seen.contains(c.name) else { return }
            for dep in c.dependsOn.sorted() { if let d = members.first(where: { $0.name == dep }) { visit(d, seen.union([c.name])) } }
            order.append(c.name)
        }
        for c in members { visit(c, []) }
        return order
    }
    func removeStack(_ stack: String) {
        containers.removeAll { $0.stack == stack }
        networks.removeAll { $0.name == stack + "_default" }
        place = .all
        selection = nil
    }

    // MARK: Images, volumes, networks, recipes

    var dangling: [DockerImage] { images.filter { $0.reference == nil && $0.users.isEmpty } }
    func pruneImages() -> Int {
        let freed = dangling.reduce(0) { $0 + $1.size }
        images.removeAll { $0.reference == nil && $0.users.isEmpty }
        return freed
    }
    var unusedVolumes: [Volume] { volumes.filter(\.users.isEmpty) }
    /// A running container that uses the image, which forbids removing it even by force (story 013).
    func runningUser(of image: DockerImage) -> String? {
        image.users.first { name in container(named: name)?.state.isUp == true }
    }
}

// MARK: - Rules (story 011, 012, 016, 018)

enum Rules {
    /// A container, volume or network name: a letter or digit first, then letters, digits, ".", "_" and "-"; 2 or more.
    static func validName(_ name: String) -> Bool {
        name.range(of: #"^[A-Za-z0-9][A-Za-z0-9_.-]+$"#, options: .regularExpression) != nil
    }
    static let nameRule = "A name starts with a letter or digit, uses only letters, digits, “.”, “_” and “-”, and has at least 2 characters."

    /// An image reference: lowercase path components, an optional registry and tag (story 011: at most 512 characters).
    static func validReference(_ reference: String) -> Bool {
        guard !reference.isEmpty, reference.count <= 512 else { return false }
        return reference.range(of: #"^([A-Za-z0-9.-]+(:[0-9]+)?/)?[a-z0-9]+([._-][a-z0-9]+)*(/[a-z0-9]+([._-][a-z0-9]+)*)*(:[A-Za-z0-9_][A-Za-z0-9_.-]{0,127})?(@sha256:[a-f0-9]{64})?$"#,
                                 options: .regularExpression) != nil
    }

    /// A port number: 1 to 65535.
    static func validPort(_ text: String) -> Bool { Int(text).map { (1...65535).contains($0) } ?? false }

    /// The Docker address (story 018): empty for this node's, else unix://, tcp:// or ssh://.
    static func validAddress(_ text: String) -> Bool {
        text.isEmpty || ["unix:///", "tcp://", "ssh://"].contains { text.hasPrefix($0) && text.count > $0.count }
    }
    static let addressRule = "The address is not one Docker can be reached at."

    /// A subnet as `10.20.0.0/16`, and a gateway inside it (story 016).
    static func validSubnet(_ text: String) -> Bool {
        let parts = text.split(separator: "/")
        guard parts.count == 2, let bits = Int(parts[1]), (0...32).contains(bits) else { return false }
        return ipv4(String(parts[0])) != nil
    }
    static func gateway(_ gateway: String, isInside subnet: String) -> Bool {
        let parts = subnet.split(separator: "/")
        guard parts.count == 2, let bits = Int(parts[1]), let net = ipv4(String(parts[0])), let gw = ipv4(gateway) else { return false }
        let mask: UInt32 = bits == 0 ? 0 : ~UInt32(0) << (32 - bits)
        return net & mask == gw & mask
    }
    static func ipv4(_ text: String) -> UInt32? {
        let octets = text.split(separator: ".", omittingEmptySubsequences: false).compactMap { UInt32($0) }
        guard octets.count == 4, octets.allSatisfy({ $0 < 256 }) else { return nil }
        return octets.reduce(0) { $0 << 8 | $1 }
    }

    /// A free name for a copy: web-copy, then web-copy-2, web-copy-3 (story 009).
    static func copyName(of name: String, taken: [String]) -> String {
        let base = name + "-copy"
        if !taken.contains(base) { return base }
        var n = 2
        while taken.contains("\(base)-\(n)") { n += 1 }
        return "\(base)-\(n)"
    }

    /// The same host port twice, same protocol (story 011): the second's position among the filled ports.
    static func clashingPort(_ ports: [(host: String, proto: String)]) -> Int? {
        var seen = Set<String>()
        for (i, p) in ports.enumerated() where !p.host.isEmpty {
            if !seen.insert(p.host + "/" + p.proto).inserted { return i }
        }
        return nil
    }
}
