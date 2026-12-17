// Part of the AgentsGlass prototype; see AgentsGlass.swift for build, run and capture instructions.

import SwiftUI
import UIKit

// MARK: - Engine (no UI, so --selftest can drive it)

enum Kind: String, CaseIterable, Equatable {
    case remote, container, program
    var title: String { switch self { case .remote: "Remote"; case .container: "Container"; case .program: "Program" } }
    var symbol: String { switch self { case .remote: "network"; case .container: "shippingbox"; case .program: "terminal" } }
    var blurb: String {
        switch self {
        case .remote: "An agent already running somewhere, reached at its address."
        case .container: "An agent run from a Docker image, with its own container for each chat."
        case .program: "A program on this machine that speaks the Agent Client Protocol."
        }
    }
}
struct EnvRow: Equatable { var name = ""; var value = ""; var keychain = false; var service = ""; var account = "" }
struct McpServer: Equatable { var name = ""; var stdio = true; var command = ""; var args = ""; var url = "" }
struct Agent: Equatable, Identifiable {
    var id: Int; var kind: Kind; var name: String; var url = ""; var hasToken = false; var folder = ""; var command = ""
    var image = ""; var skillsDir = "/root/.claude/skills"; var skills: [String] = []; var env: [EnvRow] = []; var mcp: [McpServer] = []
    var picture: String? = nil
    var subtitle: String { switch kind { case .remote: url; case .container: "Container"; case .program: command } }
}
/// How hard the agent works on a message: chosen beside the message field, applied to what is sent next.
enum Effort: String, CaseIterable, Identifiable {
    case low = "Low", medium = "Medium", high = "High"
    var id: String { rawValue }
    var symbol: String { switch self { case .low: "gauge.with.dots.needle.33percent"; case .medium: "gauge.with.dots.needle.50percent"; case .high: "gauge.with.dots.needle.100percent" } }
}
struct Chat: Equatable, Identifiable { var id: Int; var title: String; var agent: Int; var updated: Int; var background = false }

enum PlanState: Equatable { case done, active, todo }
struct PlanStep: Equatable { var text: String; var state: PlanState }
/// What an option does, when the agent says (ACP's option kinds). Nothing is inferred from the label or the order.
enum OptionKind: Equatable { case allowOnce, allowAlways, rejectOnce, rejectAlways, unknown }
struct PermissionOption: Equatable {
    var id: String; var label: String; var allow: Bool; var kind: OptionKind = .unknown
    /// Persistent options also decide later requests; they are offered but never emphasised.
    var persistent: Bool { kind == .allowAlways || kind == .rejectAlways }
}
/// The one filled option: an option the agent explicitly marks as allowing once, wherever it sits in the list. A
/// persistent allow, or an allow of unknown scope, is never filled; with none known, no option is filled.
func prominentOption(_ r: PermissionRequest) -> String? { r.options.first { $0.allow && $0.kind == .allowOnce }?.id }
struct PermissionRequest: Equatable { var title: String; var detail: String; var options: [PermissionOption]; var chosen: String? = nil }
enum Item: Equatable {
    case user(String), assistant(String), thought(String), plan([PlanStep]), file(String, Int, Int), tool(String), permission(PermissionRequest), note(String)
}
enum TranscriptRow: Equatable { case item(Item, Int), tools([String], Int) }
/// Consecutive tool items collapse into one quiet row (decision 010).
func transcriptRows(_ items: [Item]) -> [TranscriptRow] {
    var out: [TranscriptRow] = [], run: [String] = [], start = 0
    func flush() { if !run.isEmpty { out.append(.tools(run, start)); run = [] } }
    for (i, it) in items.enumerated() {
        if case .tool(let t) = it { if run.isEmpty { start = i }; run.append(t) } else { flush(); out.append(.item(it, i)) }
    }
    flush(); return out
}

/// What the page does with content wider than the screen (NFR, decision 013): nothing ever widens the page. Prose wraps
/// anywhere; a name, title or path is cut with an ellipsis (in the middle where the ending matters); a code block, table
/// or command scrolls sideways inside its own box; a text field scrolls its own text.
enum Fit: Equatable { case wrap, ellipsisTail, ellipsisMiddle, scrollInside, scrollsOwn }
enum Content: CaseIterable { case message, thought, planStep, note, codeBlock, table, command, toolRow, filePath, chatTitle, agentName, address, imageName, fieldText }
func fit(_ c: Content) -> Fit {
    switch c {
    case .message, .thought, .planStep, .note: .wrap
    case .codeBlock, .table, .command: .scrollInside
    case .chatTitle, .agentName: .ellipsisTail
    case .toolRow, .filePath, .address, .imageName: .ellipsisMiddle
    case .fieldText: .scrollsOwn
    }
}
/// A tool row's text in three parts: only the middle part (the first tool, a command or a path) is cut; the count and
/// "and N more" never are.
func toolSummary(_ tools: [String]) -> (lead: String, first: String, tail: String) {
    guard let first = tools.first else { return ("", "", "") }
    return tools.count == 1 ? ("", first, "") : ("\(tools.count) tools: ", first, " and \(tools.count - 1) more")
}
/// The composer's placeholder. A long agent name would make it wrap to several lines and the composer tall, so past 28
/// characters it says "the agent" (the strip above the transcript names the agent).
func composerPlaceholder(agent name: String, answering: Bool) -> String {
    answering ? "Answer the request above, or stop" : name.count <= 28 ? "Message \(name)" : "Message the agent"
}
enum Limits { static let name = 80, url = 2000, token = 4000, title = 48, chats = 200, avatar = 200_000 }
let defaultTitle = "New chat"
let defaultSkillsDir = "/root/.claude/skills"
/// The title a chat gets from its first message: the first line, clipped (decision 004).
func chatTitle(_ text: String) -> String {
    let line = text.components(separatedBy: .newlines).map { $0.trimmingCharacters(in: .whitespaces) }.first { !$0.isEmpty } ?? ""
    if line.isEmpty { return defaultTitle }
    return line.count > Limits.title ? String(line.prefix(Limits.title)).trimmingCharacters(in: .whitespaces) : line
}
func initials(_ name: String) -> String {
    let parts = name.split(separator: " ").prefix(2).compactMap { $0.first.map(String.init) }
    return parts.isEmpty ? "?" : parts.joined().uppercased()
}
func ago(_ minutes: Int) -> String {
    if minutes < 1 { return "now" }
    if minutes < 60 { return "\(minutes) min" }
    if minutes < 24 * 60 { return "\(minutes / 60) h" }
    if minutes < 48 * 60 { return "Yesterday" }
    return "\(minutes / (24 * 60)) d"
}

enum Field: Equatable { case name, picture, url, token, folder, image, command, env, mcp, docker }
struct FormIssue: Equatable { var field: Field; var text: String }

struct AgentForm: Equatable {
    var editing: Int? = nil; var kind: Kind
    var name = ""; var picture: String? = nil
    var url = ""; var token = ""; var hadToken = false; var removeToken = false
    var folder = ""; var command = ""; var image = ""; var skillsDir = defaultSkillsDir; var skills: [String] = []
    var env: [EnvRow] = []; var mcp: [McpServer] = []
    var serverIssue: FormIssue? = nil
    var title: String { editing == nil ? "New \(kind.title) Agent" : "Edit Agent" }
    init(kind: Kind) { self.kind = kind; if kind == .remote { folder = "/" } else if kind == .container { folder = "/workspace" } }
    init(_ a: Agent) {
        editing = a.id; kind = a.kind; name = a.name; picture = a.picture; url = a.url; hadToken = a.hasToken; folder = a.folder
        command = a.command; image = a.image; skillsDir = a.skillsDir; skills = a.skills; env = a.env; mcp = a.mcp
    }
}

let allowedPictureTypes = ["png", "jpg", "jpeg", "webp"]
func pictureIssue(_ file: String) -> String? {
    let ext = file.split(separator: ".").last.map { $0.lowercased() } ?? ""
    return allowedPictureTypes.contains(ext) ? nil : "Choose a PNG, JPEG or WebP picture."
}
/// The first problem with an address, as one sentence; nil when fine or blank (blank only gates the button).
func addressIssue(_ raw: String) -> String? {
    let u = raw.trimmingCharacters(in: .whitespaces)
    if u.isEmpty { return nil }
    if u.count > Limits.url { return "Use \(Limits.url) characters or fewer." }
    let schemes = ["ws://", "wss://"]
    guard let s = schemes.first(where: { u.lowercased().hasPrefix($0) }) else { return "Start with ws:// or wss://, like ws://example.com:5424/acp." }
    let rest = u.dropFirst(s.count), host = rest.split(separator: "/", maxSplits: 1, omittingEmptySubsequences: false).first.map(String.init) ?? ""
    if host.contains("@") { return "Take the user name and password out of the address; put a token in Token instead." }
    if (host.split(separator: ":", omittingEmptySubsequences: false).first.map(String.init) ?? "").isEmpty { return "Add a host after \(s), like example.com:5424/acp." }
    return nil
}
func folderIssue(_ raw: String) -> String? {
    let f = raw.trimmingCharacters(in: .whitespaces)
    if f.isEmpty { return nil }
    return f.hasPrefix("/") ? nil : "Use an absolute folder that starts with /, like /workspace."
}
func envIssue(_ rows: [EnvRow]) -> String? {
    var seen = Set<String>()
    for r in rows {
        let n = r.name.trimmingCharacters(in: .whitespaces)
        if n.isEmpty { if r.keychain ? !(r.service.isEmpty && r.account.isEmpty) : !r.value.isEmpty { return "Give every variable a name." }; continue }
        if !seen.insert(n).inserted { return "There is more than one variable named \(n)." }
        if r.keychain && (r.service.trimmingCharacters(in: .whitespaces).isEmpty || r.account.trimmingCharacters(in: .whitespaces).isEmpty) {
            return "Name the keychain item’s service and account for \(n)."
        }
    }
    return nil
}
func mcpIssue(_ list: [McpServer]) -> String? {
    var seen = Set<String>()
    for s in list {
        let n = s.name.trimmingCharacters(in: .whitespaces)
        if n.isEmpty { return "Give every MCP server a name." }
        if !seen.insert(n).inserted { return "There is more than one MCP server named \(n)." }
        if s.stdio && s.command.trimmingCharacters(in: .whitespaces).isEmpty { return "Add the command that starts \(n)." }
        if !s.stdio {
            let rest = s.url.hasPrefix("https://") ? s.url.dropFirst(8) : s.url.hasPrefix("http://") ? s.url.dropFirst(7) : nil
            let host = rest.flatMap { $0.split(separator: "/", omittingEmptySubsequences: false).first }.flatMap { $0.split(separator: ":", omittingEmptySubsequences: false).first }.map(String.init) ?? ""
            if host.isEmpty { return "Use an http:// or https:// address with a host for \(n), like https://example.com/mcp." }
        }
    }
    return nil
}
/// The first problem, in field order, found without asking the machine or the network. Blank is not an issue here.
func formIssue(_ f: AgentForm) -> FormIssue? {
    if f.name.trimmingCharacters(in: .whitespaces).count > Limits.name { return FormIssue(field: .name, text: "Use \(Limits.name) characters or fewer.") }
    if let p = f.picture, let t = pictureIssue(p) { return FormIssue(field: .picture, text: t) }
    if f.kind == .remote {
        if let t = addressIssue(f.url) { return FormIssue(field: .url, text: t) }
        if f.token.count > Limits.token { return FormIssue(field: .token, text: "Use \(Limits.token) characters or fewer.") }
    }
    if f.kind != .remote, let t = envIssue(f.env) { return FormIssue(field: .env, text: t) }
    if let t = folderIssue(f.folder) { return FormIssue(field: .folder, text: t) }
    if let t = mcpIssue(f.mcp) { return FormIssue(field: .mcp, text: t) }
    return nil
}
func requiredFilled(_ f: AgentForm) -> Bool {
    if f.name.trimmingCharacters(in: .whitespaces).isEmpty { return false }
    switch f.kind {
    case .remote: return !f.url.trimmingCharacters(in: .whitespaces).isEmpty
    case .container: return !f.image.trimmingCharacters(in: .whitespaces).isEmpty && !f.command.trimmingCharacters(in: .whitespaces).isEmpty
    case .program: return !f.command.trimmingCharacters(in: .whitespaces).isEmpty && !f.folder.trimmingCharacters(in: .whitespaces).isEmpty
    }
}
/// Folders that exist on the pretend machine; only a real machine can say, so this is checked at Save.
let machineFolders: Set<String> = ["/Users/sam/Projects", "/Users/sam/Projects/api", "/workspace"]

func deleteChatMessage(_ kind: Kind) -> String {
    kind == .container ? "This also removes the container and the data this chat used. It can’t be undone." : "The conversation is deleted from this list. It can’t be undone."
}
func removeAgentMessage(_ kind: Kind) -> String {
    switch kind {
    case .container: "Its chats, containers and volumes are deleted with it. The image stays."
    case .remote, .program: "Its chats stay readable, but you can’t continue them. Nothing on the agent’s side is changed."
    }
}

enum Col { case sidebar, detail }
enum Alert: Equatable { case deleteChat(Int), stopWork(Int), removeAgent(Int) }
let sampleSkills = ["code-review", "release-notes", "triage"]
let sampleImages = ["ghcr.io/example/coder:1.4", "node:22", "python:3.12"]

let sampleAgents: [Agent] = [
    Agent(id: 1, kind: .container, name: "Claude Code", folder: "/workspace", command: "claude-code-acp", image: "ghcr.io/example/coder:1.4", skills: ["code-review"],
          env: [EnvRow(name: "LOG_LEVEL", value: "info"), EnvRow(name: "GITHUB_TOKEN", keychain: true, service: "github", account: "sam")],
          mcp: [McpServer(name: "docs", stdio: false, url: "https://docs.example.com/mcp")]),
    Agent(id: 2, kind: .remote, name: "Build Bot", url: "ws://build.example.com:5424/acp", hasToken: true, folder: "/"),
    Agent(id: 3, kind: .program, name: "Local Helper", folder: "/Users/sam/Projects", command: "/usr/local/bin/helper-acp", picture: "helper.png"),
]
let sampleChats: [Chat] = [
    Chat(id: 11, title: "Fix the failing login test", agent: 1, updated: 996, background: true),
    Chat(id: 12, title: "Why is the nightly build red?", agent: 2, updated: 985),
    Chat(id: 13, title: "Summarise this week’s pull requests", agent: 3, updated: 940),
    Chat(id: 14, title: "Rename the settings module", agent: 1, updated: 700),
]
let sampleTranscripts: [Int: [Item]] = [
    11: [
        .user("The login test fails on CI but passes locally. Can you find out why?"),
        .thought("The test depends on the clock. CI runs in UTC, so a token that expires at midnight local time may already be expired."),
        .plan([PlanStep(text: "Read the test and the helper it uses", state: .done), PlanStep(text: "Reproduce with TZ=UTC", state: .done),
               PlanStep(text: "Fix the expiry maths", state: .active), PlanStep(text: "Run the suite", state: .todo)]),
        .tool("Read tests/login.test.ts"), .tool("Read src/session.ts"), .tool("Ran TZ=UTC npm test"),
        .assistant("The token’s expiry is computed with **local midnight**. Under UTC it is already in the past, so the test fails.\n\n## Fix\n- Compute expiry from `Date.now()`\n- Keep the one-hour window\n\nI am applying that now."),
        .file("src/session.ts", 6, 3),
        .permission(PermissionRequest(title: "Run npm test?", detail: "npm test", options: [
            PermissionOption(id: "once", label: "Allow Once", allow: true, kind: .allowOnce), PermissionOption(id: "always", label: "Always Allow", allow: true, kind: .allowAlways),
            PermissionOption(id: "no", label: "Refuse", allow: false, kind: .rejectOnce)])),
    ],
    12: [.user("Why is the nightly build red?"), .assistant("The `lint` step fails on one unused import in `build/cache.ts`.")],
    14: [.user("Rename the settings module"), .assistant("Done: `settings` is now `preferences`, with imports updated.")],
]

// MARK: Long content (decision 013): data that does not fit, shown by `--keys longcontent`. The default state never has it.
let longAgentName = "The Platform Engineering Release Build And Deployment Assistant For All Our Team"   // exactly the 80-character limit
let longAddress = "ws://build-agents-eu-west-1.internal.example.com:5424/acp/v2/sessions/default-workspace-agent-endpoint-1"
let longImage = "registry.example.com/platform/engineering/release-tools/agent-runtime:2026.11.30-rc2-linux-arm64"
let longCommand = "/usr/local/lib/node_modules/@example/agent-cli/bin/agent-acp --workspace /Users/sam/Projects/platform --verbose"
let longUrl = "https://example.com/an/extremely/long/address/that/has/no/spaces/at/all/and/keeps/going/until/the/end/of/the/line/index.html?utm=1234567890"
let longWord = "AnUnbrokenWordThatHasNoSpacesAtAllAndKeepsGoingPastTheEdgeOfAnyPhoneScreenWithoutEverBreaking"
let longPath = "packages/platform/engineering/release-tools/src/deployment/pipelines/stages/verify/very-long-file-name.test.ts"
let longPermissionCommand = "docker run --rm -it -v $(pwd):/workspace -e API_TOKEN=\"$API_TOKEN\" registry.example.com/platform/tools:latest sh -c 'npm ci && npm test'"
let wideCodeLine = "let result = try await client.send(request, retries: 3, timeout: .seconds(30), headers: [\"X-Trace\": traceID, \"X-Tenant\": tenantID])"
let longAgents: [Agent] = [
    Agent(id: 21, kind: .container, name: longAgentName, folder: "/workspace/platform/engineering/release-tools/with/a/deeply/nested/folder", command: longCommand, image: longImage, skills: ["code-review"],
          env: [EnvRow(name: "AN_UNREASONABLY_LONG_ENVIRONMENT_VARIABLE_NAME", value: longUrl),
                EnvRow(name: "GITHUB_TOKEN", keychain: true, service: "github-enterprise-platform-engineering-service", account: "release-bot-account-with-a-long-name")],
          mcp: [McpServer(name: "a-docs-server-with-a-long-name", stdio: false, url: longUrl)]),
    Agent(id: 22, kind: .remote, name: "Build Bot EU", url: longAddress, hasToken: true, folder: "/"),
]
let longChat = Chat(id: 19, title: chatTitle("Please read \(longUrl) and tell me what changed"), agent: 21, updated: 998)
let longTranscript: [Item] = [
    .user("Please read \(longUrl) and tell me what changed, especially \(longWord)."),
    .thought("Checking \(longUrl) and \(longWord) against the release notes before I answer."),
    .tool("Read \(longPath)"), .tool("Read packages/platform/engineering/release-tools/README.md"),
    .assistant("The page at \(longUrl) lists three changes. The key word is \(longWord).\n\n```\n\(wideCodeLine)\n```\n\n| Name | Owner | Last run | Duration | Result | Notes |\n| --- | --- | --- | --- | --- | --- |\n| nightly-integration | platform | 2026-11-30 02:00 | 41m12s | passed | none |\n\n- Read \(longUrl)\n- The prose around the code and the table still wraps."),
    .tool("Ran TZ=UTC npm test -- --runInBand --coverage --reporters=default --reporters=jest-junit --testPathPattern=packages/platform"),
    .file(longPath, 12, 4),
    .permission(PermissionRequest(title: "Run a command that is far too long to read on one line?", detail: longPermissionCommand, options: [
        PermissionOption(id: "once", label: "Allow Once", allow: true, kind: .allowOnce), PermissionOption(id: "always", label: "Always allow docker run in /workspace/platform for this agent", allow: true, kind: .allowAlways),
        PermissionOption(id: "no", label: "Refuse", allow: false, kind: .rejectOnce)])),
]

@MainActor final class Model: ObservableObject {
    @Published var agents: [Agent] = sampleAgents
    @Published var chats: [Chat] = sampleChats
    @Published var transcripts: [Int: [Item]] = sampleTranscripts
    @Published var openChat: Int?
    @Published var blankAgent: Int?
    @Published var column: Col = .sidebar
    @Published var composer = ""
    @Published var effort: Effort = .medium
    /// Launch key `focus`: start with the message field focused, as when the person taps it.
    @Published var focusComposer = false
    @Published var composerError: String?
    @Published var streaming = false
    /// A refusal from Save (serverIssue) is about what was typed then: it goes as soon as the field it names changes.
    @Published var form: AgentForm? { didSet { clearStaleServerIssue(oldValue) } }
    @Published var baseline: AgentForm?
    @Published var picker = false
    @Published var discard = false
    @Published var alert: Alert?
    @Published var menu = false
    @Published var loadFailed = false
    @Published var dockerUp = true
    @Published var dockerAddress = ""
    @Published var thoughtsOpen = false
    @Published var earlier = false
    @Published var drafts: [String: String] = [:]
    @Published var info: Int?
    /// The request (by requestKey) whose options take taps; nil while none is armed (decision 014).
    @Published var armedKey: String?
    /// The waiting request (transcript index) the person chose to answer with Next request; nil means the oldest.
    @Published var selectedRequest: Int?
    /// The remote-only Fleet release (story 020): registrations only, no chats, no credentials, no execution.
    @Published var fleet = false
    /// `--keys …,arrival`: the chat in which the first typed text makes a request arrive (brief, task 0). One-shot.
    var arrivalChat: Int?
    /// Counts each time a chat (or blank chat) is shown again by `open` or `startBlank`. The answer panel restarts its
    /// pause on a new count even when the request's key is unchanged (decision 014: every chat switch).
    @Published var shown = 0
    /// The launch script runs once, however many scenes the app opens.
    var launched = false
    var now = 1000
    var nextId = 100

    func agent(_ id: Int) -> Agent? { agents.first { $0.id == id } }
    /// Newest used first; the list shows at most 200 (open question: what happens beyond).
    var sortedChats: [Chat] { Array(chats.sorted { $0.updated > $1.updated }.prefix(Limits.chats)) }
    var chat: Chat? { chats.first { $0.id == openChat } }
    var current: Agent? { agent(chat?.agent ?? blankAgent ?? -1) }
    var items: [Item] { openChat.flatMap { transcripts[$0] } ?? [] }
    func agentName(_ c: Chat) -> String { agent(c.agent)?.name ?? "Removed agent" }
    func engineDown(_ k: Kind?) -> Bool { k == .container && !dockerUp }

    var draftKey: String { openChat.map { "c\($0)" } ?? blankAgent.map { "b\($0)" } ?? "" }
    /// Each chat, and each blank chat, keeps its own unsent text.
    func stash() { if !draftKey.isEmpty { drafts[draftKey] = composer.isEmpty ? nil : composer } }
    func startBlank(_ agentId: Int) { stash(); blankAgent = agentId; openChat = nil; column = .detail; composer = drafts["b\(agentId)"] ?? ""; composerError = nil; streaming = false; info = nil; armedKey = nil; selectedRequest = nil; shown += 1 }
    func open(_ id: Int) { stash(); openChat = id; blankAgent = nil; column = .detail; composer = drafts["c\(id)"] ?? ""; composerError = nil; streaming = false; info = nil; armedKey = nil; selectedRequest = nil; shown += 1 }
    var orphan: Bool { chat != nil && agent(chat!.agent) == nil }
    var waiting: Bool { streaming || pendingPermission }
    /// The agent waits but the bar shows Docker's state or a removed agent's note, which have no Stop: the chat's
    /// menu offers it instead (⌘.).
    var stopInMenu: Bool { waiting && openChat != nil && !fleet && (orphan || engineDown(current?.kind)) }
    func tick() -> Int { now += 1; return now }

    func send() {
        let text = composer.trimmingCharacters(in: .whitespacesAndNewlines)
        if fleet { return }   // story 020: the composer is shown disabled; nothing is sent or created
        if streaming || pendingPermission { return }   // one turn at a time: Stop first
        if text.isEmpty { composer = ""; composerError = "Write something first."; return }
        if engineDown(current?.kind) { composerError = "Docker isn’t running, so this agent can’t start."; return }
        if let a = blankAgent {
            nextId += 1
            chats.append(Chat(id: nextId, title: chatTitle(text), agent: a, updated: tick()))
            transcripts[nextId] = [.user(text)]; drafts["b\(a)"] = nil; openChat = nextId; blankAgent = nil
        } else if let id = openChat, let i = chats.firstIndex(where: { $0.id == id }) {
            chats[i].updated = tick(); transcripts[id, default: []].append(.user(text))
        }
        composer = ""; composerError = nil; streaming = true
    }
    func reply(_ text: String) { streaming = false; if let id = openChat { transcripts[id, default: []].append(.assistant(text)) } }
    /// Stop asks the agent to stop; what it said stays (decision 003 keeps the chat).
    /// A request still waiting is marked as stopped (a proposal; see the index's open questions).
    func stop() {
        guard waiting, let id = openChat else { streaming = false; return }
        if var list = transcripts[id] {
            for i in list.indices { if case .permission(var p) = list[i], p.chosen == nil { p.chosen = "__stopped"; list[i] = .permission(p) } }
            list.append(.note("You stopped the agent.")); transcripts[id] = list
        }
        streaming = false; armedKey = nil; selectedRequest = nil
    }
    /// The agent took the connection but did not answer in time (the limit is an open question).
    func timeout() { streaming = false; if let id = openChat { transcripts[id, default: []].append(.note("The agent didn’t answer in time. Your message is above; send it again to retry.")) } }
    func freshSession() { if let id = openChat { transcripts[id, default: []].append(.note("This chat started afresh: the agent couldn’t reload the earlier conversation.")) } }
    /// Records a choice. Private: the only way in is `answer(_:key:)`, which checks arming and the request's key.
    private func choosePermission(_ option: String, at index: Int) {
        guard let id = openChat, var list = transcripts[id], list.indices.contains(index), case .permission(var p) = list[index], p.chosen == nil else { return }
        p.chosen = option; list[index] = .permission(p); transcripts[id] = list
    }
    func retry() { loadFailed = false }
    func cancelAlert() { alert = nil }
    var pendingPermission: Bool { items.contains { if case .permission(let p) = $0 { return p.chosen == nil } else { return false } } }

    func requestDeleteChat(_ id: Int) { alert = .deleteChat(id) }
    /// Confirming the delete asks about background work first when the agent holds some.
    func confirmDeleteChat(_ id: Int) {
        if chats.first(where: { $0.id == id })?.background == true { alert = .stopWork(id) } else { deleteChat(id) }
    }
    func deleteChat(_ id: Int) {
        chats.removeAll { $0.id == id }; transcripts[id] = nil; alert = nil; drafts["c\(id)"] = nil
        if openChat == id { openChat = nil; column = .sidebar; streaming = false; composer = "" }
    }
    func removeAgent(_ id: Int) {
        let kind = agent(id)?.kind
        agents.removeAll { $0.id == id }
        if kind == .container { for c in chats where c.agent == id { transcripts[c.id] = nil }; chats.removeAll { $0.agent == id } }
        if blankAgent == id { blankAgent = nil }
        if openChat != nil, chat == nil { openChat = nil }
        alert = nil; form = nil; baseline = nil; column = .sidebar
    }

    // Forms
    func startAdd() { picker = true }
    func chooseType(_ k: Kind) { guard fleetAllows(k) else { return }; picker = false; form = AgentForm(kind: k); baseline = form }
    func startEdit(_ id: Int) { guard let a = agent(id) else { return }; form = AgentForm(a); baseline = form; menu = false }
    /// A Save refusal is not a change the person made, so it never makes the form dirty.
    var dirty: Bool {
        guard var f = form else { return false }
        var b = baseline; f.serverIssue = nil; b?.serverIssue = nil
        return f != b
    }
    func clearStaleServerIssue(_ old: AgentForm?) {
        guard let o = old, let n = form, let s = n.serverIssue, o.serverIssue == s else { return }
        if fieldValue(o, s.field) != fieldValue(n, s.field) { form?.serverIssue = nil }
    }
    var issue: FormIssue? { form.flatMap { fleet ? fleetFormIssue($0, stored: storedURL($0)) : formIssue($0) } ?? form?.serverIssue }
    var canSave: Bool {
        guard let f = form else { return false }
        if fleet { return fleetRequiredFilled(f) && fleetFormIssue(f, stored: storedURL(f)) == nil }
        return requiredFilled(f) && formIssue(f) == nil && !engineDown(f.kind)
    }
    func cancelForm() { if dirty { discard = true } else { closeForm() } }
    func closeForm() { form = nil; baseline = nil; discard = false; picker = false }
    func saveForm() {
        guard var f = form, canSave else { return }
        if fleet { saveFleetForm(f); return }
        f.serverIssue = nil
        if f.kind == .program, !machineFolders.contains(f.folder.trimmingCharacters(in: .whitespaces)) {
            form?.serverIssue = FormIssue(field: .folder, text: "There is no folder at \(f.folder) on this machine. Choose one that exists."); return
        }
        let name = f.name.trimmingCharacters(in: .whitespaces)
        var a = Agent(id: f.editing ?? { nextId += 1; return nextId }(), kind: f.kind, name: name, url: f.url.trimmingCharacters(in: .whitespaces),
                      hasToken: !f.token.isEmpty || (f.hadToken && !f.removeToken), folder: f.folder.trimmingCharacters(in: .whitespaces),
                      command: f.command, image: f.image, skillsDir: f.skillsDir, skills: f.skills, env: f.env.filter { !$0.name.isEmpty }, mcp: f.mcp, picture: f.picture)
        if f.kind != .container { a.skills = []; a.image = "" }
        if let i = agents.firstIndex(where: { $0.id == a.id }) { agents[i] = a } else { agents.append(a) }
        closeForm()
    }

    func apply(script: String) {
        for t in script.split(separator: ",").map(String.init) {
            let k = t.split(separator: ":", maxSplits: 1).first.map(String.init) ?? t
            let v = t.contains(":") ? String(t[t.index(after: t.firstIndex(of: ":")!)...]) : ""
            switch k {
            case "chat": open(Int(v) ?? 11)
            case "effort": effort = Effort(rawValue: v.capitalized) ?? .medium
            case "typed": composer = v
            case "focus": focusComposer = true
            case "newchat": startBlank(Int(v) ?? 1)
            case "col": column = v == "detail" ? .detail : .sidebar
            case "empty": agents = []; chats = []; transcripts = [:]; openChat = nil; blankAgent = nil
            case "nochats": chats = []; transcripts = [:]; openChat = nil
            case "loadfail": loadFailed = true
            case "streaming": streaming = true
            case "permission": break
            case "longcontent": agents = sampleAgents + longAgents; chats = sampleChats + [longChat]; transcripts[longChat.id] = longTranscript; open(longChat.id)
            case "orphan": removeAgent(2); open(12)
            case "timeout": streaming = true; timeout()
            case "fresh": freshSession()
            case "stopped": streaming = true; stop()
            case "info": info = Int(v) ?? (fleet ? agents.first?.id : 1)
            case "fleet": fleet = true; agents = fleetAgents; chats = []; transcripts = [:]; openChat = nil; blankAgent = nil; column = .sidebar; dockerUp = true
            case "detail": if let id = Int(v) ?? agents.first?.id { startBlank(id) }
            case "fleet-draft":
                // A typed draft the registry will refuse (the name is taken), left dirty so Cancel asks.
                if form == nil { chooseType(.remote) }
                form?.name = "Build Bot"; form?.url = "wss://build-eu.example.com/acp"; form?.folder = "/srv/agents/build-eu"
            case "save": saveForm()
            case "arrival": arrivalChat = openChat
            case "upto": if let id = openChat, let n = Int(v) { transcripts[id] = Array((transcripts[id] ?? []).prefix(n)) }
            case "thoughts": thoughtsOpen = true
            case "earlier": earlier = true
            case "blank-send": composer = "  "; send()
            case "dockerdown": dockerUp = false
            case "add": picker = true
            case "form": chooseType(Kind(rawValue: v) ?? .remote)
            case "form-error":
                if var f = form { if f.kind == .remote { f.url = "ws://sam:pw@build.example.com/acp" } else if f.kind == .program { f.folder = "projects" } else { f.env = [EnvRow(name: "A", value: "1"), EnvRow(name: "A", value: "2")] }; form = f }
            case "fill":
                guard var f = form else { break }
                f.name = f.kind == .remote ? "Build Bot" : f.kind == .container ? "Claude Code" : "Local Helper"
                switch f.kind {
                case .remote: f.url = "ws://build.example.com:5424/acp"; f.hadToken = f.editing != nil
                case .container: f.image = "ghcr.io/example/coder:1.4"; f.command = "claude-code-acp"; f.skills = ["code-review"]
                    f.env = [EnvRow(name: "LOG_LEVEL", value: "info"), EnvRow(name: "GITHUB_TOKEN", keychain: true, service: "github", account: "sam")]
                case .program: f.command = "/usr/local/bin/helper-acp"; f.folder = "/Users/sam/Projects"
                }
                form = f; baseline = f
            case "form-picture": form?.picture = "logo.svg"
            case "edit": startEdit(Int(v) ?? defaultRemoteId(orContainer: true))
            case "edit-dirty": form?.name += " 2"
            case "discard": discard = true
            case "menu": menu = true
            case "delete-chat": alert = .deleteChat(openChat ?? 12)
            case "delete-container-chat": alert = .deleteChat(openChat ?? 14)
            case "stop-bg": alert = .stopWork(11)
            case "remove-agent": alert = .removeAgent(1)
            case "remove-remote": alert = .removeAgent(form?.editing ?? defaultRemoteId())
            default: break
            }
        }
    }
}

// MARK: - Glass-era additions to the engine (decision 014: the composer becomes the answer)

extension Array {
    subscript(safe i: Int) -> Element? { indices.contains(i) ? self[i] : nil }
}

extension Model {
    /// Indices of the requests still waiting, oldest first. The composer answers the selected one (the oldest unless
    /// the person chose another with Next request); answering one never resolves the others.
    var waitingRequests: [Int] {
        items.indices.filter { if case .permission(let p) = items[$0] { return p.chosen == nil } else { return false } }
    }
    /// A request's identity: its chat and its place in that chat's transcript (transcripts only grow). The same place in
    /// another chat, or the next request in this one, is a different key, so arming and announcing never carry over.
    func requestKey(_ index: Int) -> String? { openChat.map { "\($0):\(index)" } }
    /// The request the bar answers: the selected one while it still waits, otherwise the oldest waiting one.
    var currentRequest: (key: String, index: Int, request: PermissionRequest)? {
        let w = waitingRequests
        guard let i = selectedRequest.flatMap({ w.contains($0) ? $0 : nil }) ?? w.first, let k = requestKey(i), case .permission(let p) = items[i] else { return nil }
        return (k, i, p)
    }
    /// Whether the bar is showing the answer (not Docker's state or a removed agent's note in its place).
    var barAnswers: Bool { currentRequest != nil && !orphan && !engineDown(current?.kind) }
    /// Called by the bar once its pause has passed; ignored if the bar has moved on to another request meanwhile.
    func arm(_ key: String) { if currentRequest?.key == key { armedKey = key } }
    /// An answer from the bar. Refused unless it is for the request the bar shows now, that request is armed, and the
    /// option is one it offered: a tap that lands after the chat, the request or the options changed does nothing.
    @discardableResult func answer(_ option: String, key: String) -> Bool {
        guard armedKey == key, let c = currentRequest, c.key == key, c.request.options.contains(where: { $0.id == option }) else { return false }
        choosePermission(option, at: c.index); armedKey = nil; selectedRequest = nil; return true
    }
    /// The bar's position in the queue (0-based) and the queue's length, for "Request 2 of 3".
    var requestPosition: (index: Int, count: Int)? {
        guard let c = currentRequest else { return nil }
        let w = waitingRequests
        return w.firstIndex(of: c.index).map { ($0, w.count) }
    }
    /// A sidebar selection. Choosing the chat (or blank chat) already open only shows it (the phone pushes the
    /// detail); it does not reopen it, so the request's selection and arming are kept. A tap on the same row used to
    /// disarm the bar while its arming task, keyed by the same request, never ran again. `open` still reopens.
    func selectChat(_ id: Int) { if openChat == id && blankAgent == nil { column = .detail } else { open(id) } }
    func selectAgent(_ id: Int) { if blankAgent == id && openChat == nil { column = .detail } else { startBlank(id) } }
    /// `arrival`: the first non-blank text typed in that chat makes a request arrive 1.5 s later, if the chat is still
    /// open. The draft stays in `composer` and returns with the field once the request is answered.
    func scheduleArrival() {
        guard let id = arrivalChat, id == openChat, !composer.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        arrivalChat = nil
        Task { @MainActor [weak self] in
            try? await Task.sleep(for: .milliseconds(1500))
            self?.deliverArrival(to: id)
        }
    }
    func deliverArrival(to id: Int) {
        guard openChat == id else { return }
        transcripts[id, default: []].append(.permission(PermissionRequest(title: "Run git push?", detail: "git push origin fix/nightly-lint", options: [
            PermissionOption(id: "once", label: "Allow Once", allow: true, kind: .allowOnce), PermissionOption(id: "no", label: "Refuse", allow: false, kind: .rejectOnce)])))
    }
    /// Next request: the bar moves to the next waiting request (wrapping), answers nothing, and disarms at once, so the
    /// new request gets its own pause and announcement before any option takes a tap (review notes 22805, 22807).
    func selectNextRequest() {
        let w = waitingRequests
        guard w.count > 1, let c = currentRequest, let p = w.firstIndex(of: c.index) else { return }
        armedKey = nil
        selectedRequest = w[(p + 1) % w.count]
    }
}

// MARK: - Fleet: the remote-only release (story 020), opt-in with `--keys fleet`
//
// The same window and components, with what this deployment cannot do taken out or explained: registrations are
// remote only and hold a name, a credential-free address and an absolute work folder; there are no chats; the detail
// identifies the registration and says why chat is unavailable beside a disabled composer. In-memory only.

/// A stored address longer than the limit, from before the limit (story 020: it stays editable while unchanged).
let legacyAddress = "wss://legacy-gateway.example.com/acp/" + String(repeating: "route/", count: 340)
let fleetAgents: [Agent] = [
    Agent(id: 31, kind: .remote, name: "Build Bot", url: "ws://build.internal.example.com:5424/acp", folder: "/srv/agents/build"),
    Agent(id: 32, kind: .remote, name: "Docs Writer", url: "wss://docs-agent.example.net/acp", folder: "/workspace/docs"),
    Agent(id: 33, kind: .remote, name: "Release Captain", url: "wss://release.example.com:8443/acp/v2", folder: "/srv/release"),
    Agent(id: 34, kind: .remote, name: "Legacy Gateway", url: legacyAddress, folder: "/srv/legacy"),
]
/// Why chat is unavailable here: said once, in the detail's bar, beside the disabled composer.
let fleetChatReason = "This NeoCloud deployment manages registrations only. Chat needs an operator-approved ACP provider."
/// Why a type can't be added here; nil for Remote.
func fleetUnavailableReason(_ k: Kind) -> String? {
    switch k {
    case .remote: nil
    case .container: "Not available on this deployment: it has no container runtime for agents."
    case .program: "Not available on this deployment: it can’t run programs for agents."
    }
}
let fleetCredentialIssue = "Take the user name and password out of the address. This deployment doesn’t store agent credentials."
/// Past this, a registration card cuts a value in the middle; the whole value is in Edit Agent… and read by VoiceOver.
let fleetCardValueLimit = 240
let fleetRemoveMessage = "It leaves the registry. The agent itself keeps running, and nothing on its side is changed."

/// The address as it is stored: trimmed, with the scheme and host in lower case. Length is checked after this.
/// What a field holds, to tell whether the person changed the field a Save refusal named.
func fieldValue(_ f: AgentForm, _ field: Field) -> String {
    switch field {
    case .name: f.name
    case .picture: f.picture ?? ""
    case .url: f.url
    case .token: f.token
    case .folder: f.folder
    case .image: f.image
    case .command: f.command
    case .env: String(describing: f.env)
    case .mcp: String(describing: f.mcp)
    case .docker: ""
    }
}
func normalizedAddress(_ raw: String) -> String {
    let u = raw.trimmingCharacters(in: .whitespacesAndNewlines)
    guard let r = u.range(of: "://") else { return u }
    let rest = u[r.upperBound...]
    let parts = rest.split(separator: "/", maxSplits: 1, omittingEmptySubsequences: false)
    let host = parts.first.map { $0.lowercased() } ?? ""
    return u[..<r.lowerBound].lowercased() + "://" + host + (parts.count > 1 ? "/" + String(parts[1]) : "")
}
/// Story 020's rules, checked as the person types. A new or changed address must pass every address rule, the
/// 2,000-character limit after normalisation included; an unchanged stored address is accepted as it is.
func fleetFormIssue(_ f: AgentForm, stored: String?) -> FormIssue? {
    if f.name.trimmingCharacters(in: .whitespaces).count > Limits.name { return FormIssue(field: .name, text: "Use \(Limits.name) characters or fewer.") }
    let unchanged = stored.map { normalizedAddress($0) == normalizedAddress(f.url) } ?? false
    if !unchanged, let t = addressIssue(normalizedAddress(f.url)) {
        // Fleet has no Token field, so the credential message can't point to one.
        return FormIssue(field: .url, text: t.contains("Token") ? fleetCredentialIssue : t)
    }
    if let t = folderIssue(f.folder) { return FormIssue(field: .folder, text: t) }
    return nil
}
func fleetRequiredFilled(_ f: AgentForm) -> Bool {
    ![f.name, f.url, f.folder].contains { $0.trimmingCharacters(in: .whitespaces).isEmpty }
}

extension Model {
    func fleetAllows(_ k: Kind) -> Bool { !fleet || fleetUnavailableReason(k) == nil }
    func storedURL(_ f: AgentForm) -> String? { f.editing.flatMap { agent($0)?.url } }
    /// The agent a launch key acts on when none is named: the first registration in Fleet, else the sample's.
    func defaultRemoteId(orContainer: Bool = false) -> Int { fleet ? (agents.first?.id ?? 0) : orContainer ? 1 : 2 }
    /// Save in Fleet. The registry refuses a name another registration has (the simulated server-side check); the
    /// form stays open with everything typed, and the reason is shown under the name.
    func saveFleetForm(_ f: AgentForm) {
        form?.serverIssue = nil
        let name = f.name.trimmingCharacters(in: .whitespaces)
        if agents.contains(where: { $0.id != f.editing && $0.name.caseInsensitiveCompare(name) == .orderedSame }) {
            form?.serverIssue = FormIssue(field: .name, text: "Another registration is already called \(name). Choose a different name.")
            return
        }
        let stored = storedURL(f)
        let url = stored.flatMap { normalizedAddress($0) == normalizedAddress(f.url) ? $0 : nil } ?? normalizedAddress(f.url)
        let a = Agent(id: f.editing ?? { nextId += 1; return nextId }(), kind: .remote, name: name, url: url,
                      folder: f.folder.trimmingCharacters(in: .whitespaces))
        if let i = agents.firstIndex(where: { $0.id == a.id }) { agents[i] = a } else { agents.append(a) }
        closeForm()
    }
}

/// The monospace line width, to decide whether a box has to scroll (the self-test asserts it).
func monoWidth(_ text: String, size: CGFloat) -> CGFloat {
    let f = UIFont.monospacedSystemFont(ofSize: size, weight: .regular)
    return text.components(separatedBy: "\n").map { ($0 as NSString).size(withAttributes: [.font: f]).width }.max() ?? 0
}
func needsScroll(_ text: String, size: CGFloat, container: CGFloat) -> Bool { monoWidth(text, size: size) > container }
