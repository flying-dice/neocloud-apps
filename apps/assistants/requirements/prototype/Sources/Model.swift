// The Agents app's data: the agents this node knows, held in memory, sorted by kind.
// The same sample agents as Chats (apps/chats/requirements/prototype), so the two prototypes tell one story.
import SwiftUI

enum AgentKind: String, CaseIterable, Identifiable {
    case remote, container, program
    var id: String { rawValue }
    var title: String { rawValue.capitalized }
    var plural: String { ["remote": "Remote", "container": "Containers", "program": "Programs"][rawValue]! }
    var symbol: String { ["remote": "globe", "container": "shippingbox", "program": "apple.terminal"][rawValue]! }
    /// How the agent is reached, in a sentence for the card and the form.
    var how: String {
        ["remote": "Connects to an assistant already running elsewhere.",
         "container": "Runs the assistant in a container on this node.",
         "program": "Runs a program on this node."][rawValue]!
    }
}

struct Agent: Identifiable, Hashable {
    let id: Int
    var kind: AgentKind
    var name: String
    var endpoint = ""
    var image = ""
    var command = ""
    var folder = ""
    var secrets: [String] = []
    var skills: [String] = []
    var notes = ""
    /// Added during implementation: plain environment variables, each "NAME=value" (secrets stay in Keychain).
    var variables: [String] = []
    /// Added during implementation: a picture chosen with Add Photo (the prototype draws a stand-in).
    var photo = false
    /// Contacts bolds the surname: here, the last word of the name.
    var firstWords: String { name.split(separator: " ").dropLast().joined(separator: " ") }
    var lastWord: String { name.split(separator: " ").last.map(String.init) ?? name }
    var sortKey: String { name.uppercased() }
    var letter: String {
        guard let c = name.uppercased().first, c.isLetter else { return "#" }
        return String(c)
    }
    static func blank(id: Int) -> Agent { Agent(id: id, kind: .container, name: "") }
}

/// Where the Lists page points: all agents, or the agents of one kind.
enum Scope: Hashable {
    case all
    case kind(AgentKind)
    var title: String {
        switch self {
        case .all: "All Assistants"
        case .kind(let kind): kind.title
        }
    }
}

@Observable final class Store {
    var agents: [Agent] = [
        Agent(id: 1, kind: .container, name: "Claude Code", image: "ghcr.io/example/coder:1.4", command: "claude-code-acp",
              folder: "/workspace", secrets: ["anthropic · api-key"], skills: ["release-notes"]),
        Agent(id: 2, kind: .remote, name: "Build Bot", endpoint: "ws://build.example.com:5424/acp", folder: "/",
              notes: "Runs on the build server. Ask it about CI and nightlies."),
        Agent(id: 3, kind: .program, name: "Local Helper", command: "/usr/local/bin/helper-acp", folder: "/Users/sam/Projects"),
        Agent(id: 4, kind: .container, name: "Docs Writer", image: "ghcr.io/example/writer:0.9", command: "writer-acp",
              folder: "/workspace/docs", skills: ["release-notes"]),
        Agent(id: 5, kind: .container, name: "Infra Sysadmin", image: "sysadmin:latest", command: "sysadmin-acp",
              folder: "/srv", secrets: ["github · deploy-token"], skills: ["flying-dice-infra"], variables: ["GITLAB_HOST=gitlab.example.com"]),
        Agent(id: 6, kind: .remote, name: "Review Assistant", endpoint: "wss://review.example.com/acp", folder: "/"),
    ]
    let images = ["sysadmin:latest", "ghcr.io/example/coder:1.4", "ghcr.io/example/writer:0.9"]
    let secrets = ["github · deploy-token", "anthropic · api-key"]
    let skills = ["flying-dice-infra", "release-notes"]
    /// Kinds this node cannot run, and why: shown on the card, as Chats shows it when picking an agent.
    /// Learnt in implementation: this node reaches only container assistants (it has no WebSocket client for a remote one).
    let unsupported: [AgentKind: String] = [.program: "This node has no restricted program runner for assistants.",
                                            .remote: "Only a container assistant can chat on this node."]
    var scope: Scope? = .all
    /// Added during implementation: the node didn't answer, so the list offers Try Again.
    var failed = false
    var selection: Int?

    func agents(in scope: Scope) -> [Agent] {
        let found: [Agent]
        switch scope {
        case .all: found = agents
        case .kind(let kind): found = agents.filter { $0.kind == kind }
        }
        return found.sorted { $0.sortKey < $1.sortKey }
    }
    func agent(_ id: Int?) -> Agent? { agents.first { $0.id == id } }
    var nextID: Int { (agents.map(\.id).max() ?? 0) + 1 }
    func save(_ agent: Agent) {
        if let index = agents.firstIndex(where: { $0.id == agent.id }) { agents[index] = agent } else { agents.append(agent) }
    }
    /// Added during implementation: an agent's last lines of output, newest last, as the Logs sheet shows them.
    func logs(of id: Int) -> [String] {
        guard let agent = agent(id), agent.kind != .remote else { return [] }
        return ["[01:02:11] starting \(agent.command)", "[01:02:12] listening on stdio (ACP 1)", "[01:02:15] session 7f3a opened in \(agent.folder)",
                "[01:02:19] tool: Read README.md", "[01:02:24] tool: Bash git status", "[01:02:31] turn ended (stop: end_turn)"]
    }
    func remove(_ id: Int) {
        agents.removeAll { $0.id == id }
        if selection == id { selection = nil }
    }
}
