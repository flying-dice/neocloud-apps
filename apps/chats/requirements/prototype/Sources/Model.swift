// The prototype's data and behaviour: the same sample agents and chats as Chats's fixtures (apps/chats/src/fixtures.js),
// held in memory. Nothing is contacted; a sent message gets a canned reply.
import SwiftUI

enum AgentKind: String, CaseIterable, Identifiable {
    case remote, container, program
    var id: String { rawValue }
    var title: String { rawValue.capitalized }
    var symbol: String { ["remote": "globe", "container": "shippingbox", "program": "apple.terminal"][rawValue]! }
    var tint: Color { ["remote": Color.blue, "container": .purple, "program": .teal][rawValue]! }
}

struct Agent: Identifiable, Hashable {
    let id: Int
    var kind: AgentKind
    var name: String
    var endpoint = ""
    var image = ""
    var command = ""
    var folder = ""
    /// Its skills: each is a slash command in the composer (Slash Commands).
    var skills: [String] = []
    var subtitle: String { kind == .remote ? endpoint : kind.title }
}

struct Step: Hashable { var text: String; var state: String }        // done, active, todo
struct Option: Hashable, Identifiable { var id: String; var label: String; var allows: Bool }

enum Item: Hashable, Identifiable {
    case user(Int, String)
    case agent(Int, String)
    case plan(Int, [Step])
    case tools(Int, [String])
    case permission(Int, title: String, command: String, options: [Option], chosen: String?)
    var id: Int {
        switch self {
        case .user(let id, _), .agent(let id, _), .plan(let id, _), .tools(let id, _): return id
        case .permission(let id, _, _, _, _): return id
        }
    }
}

struct Chat: Identifiable, Hashable {
    let id: Int
    var agent: Int
    var title: String
    var updated: Date
    var items: [Item]
    var working = false
    var unread = false
    var archived = false
    var deleted = false
    var pinned = false
    /// When each item was sent, by item id. An item with no time takes the chat's last update.
    var times: [Int: Date] = [:]
    /// A group chat's other agents, after `agent` (Messages' group). Empty for a chat with one agent.
    var members: [Int] = []
    /// Which agent said each of the agents' items, by item id, in a group. Unlisted items are `agent`'s.
    var senders: [Int: Int] = [:]
    var isGroup: Bool { !members.isEmpty }
    /// Hide Alerts: no notifications for this chat.
    var muted = false
    var agents: [Int] { [agent] + members }
    func sender(of item: Item) -> Int { senders[item.id] ?? agent }
    func time(of item: Item) -> Date { times[item.id] ?? updated }
    /// The item the preview shows: the latest words in the chat.
    var lastWords: Item? {
        items.last { if case .agent = $0 { return true }; if case .user = $0 { return true }; return false }
    }
    /// The latest words in the chat, for its row's two-line preview.
    var preview: String {
        for item in items.reversed() {
            switch item {
            case .agent(_, let text): return MarkdownView.plain(text)   // the agent writes Markdown: preview it as plain text
            case .user(_, let text): return text
            case .permission(_, let title, _, _, nil): return title
            default: continue
            }
        }
        return "No messages yet."
    }
    /// Waiting for the person: a permission request not yet answered.
    var waiting: Bool { items.contains { if case let .permission(_, _, _, _, chosen) = $0 { return chosen == nil }; return false } }
}

/// The filters page, as Messages' first column: what each shows, its symbol, and where it sits (three groups).
enum Filter: String, CaseIterable, Identifiable, Hashable {
    case all, working, waiting, unread, archived, deleted
    var id: String { rawValue }
    var title: String {
        ["all": "All Chats", "working": "Working", "waiting": "Waiting for You", "unread": "Unread",
         "archived": "Archived", "deleted": "Recently Deleted"][rawValue]!
    }
    var symbol: String {
        ["all": "bubble.left.and.bubble.right", "working": "arrow.triangle.2.circlepath", "waiting": "hand.raised",
         "unread": "message.badge", "archived": "archivebox", "deleted": "trash"][rawValue]!
    }
    var group: Int { self == .archived ? 1 : self == .deleted ? 2 : 0 }
    func matches(_ chat: Chat) -> Bool {
        switch self {
        case .all: return !chat.archived && !chat.deleted
        case .working: return chat.working && !chat.deleted
        case .waiting: return chat.waiting && !chat.deleted
        case .unread: return chat.unread && !chat.deleted
        case .archived: return chat.archived && !chat.deleted
        case .deleted: return chat.deleted
        }
    }
}

enum Selection: Hashable { case agent(Int), chat(Int) }
enum Effort: String, CaseIterable { case low = "Low", medium = "Medium", high = "High" }
/// What the agent may do without asking: every action asked, edits accepted, all accepted, or only planning.
enum PermissionMode: String, CaseIterable { case ask = "Ask", acceptEdits = "Accept Edits", auto = "Auto", plan = "Plan" }

@Observable final class Store {
    var agents: [Agent] = [
        Agent(id: 1, kind: .container, name: "Claude Code", image: "ghcr.io/example/coder:1.4", command: "claude-code-acp", folder: "/workspace",
              skills: ["release-notes", "flying-dice-infra"]),
        Agent(id: 2, kind: .remote, name: "Build Bot", endpoint: "ws://build.example.com:5424/acp", folder: "/"),
        Agent(id: 3, kind: .program, name: "Local Helper", command: "/usr/local/bin/helper-acp", folder: "/Users/sam/Projects"),
        Agent(id: 4, kind: .container, name: "Docs Writer", image: "ghcr.io/example/writer:0.9", command: "writer-acp", folder: "/workspace/docs",
              skills: ["release-notes"]),
    ]
    var chats: [Chat] = [
        Chat(id: 11, agent: 1, title: "Fix the failing login test", updated: .now.addingTimeInterval(-4 * 60), items: [
            .user(1, "The login test fails on CI but passes locally. Can you find out why?"),
            .plan(2, [Step(text: "Read the test and the helper it uses", state: "done"), Step(text: "Reproduce with TZ=UTC", state: "done"),
                      Step(text: "Fix the expiry maths", state: "active"), Step(text: "Run the suite", state: "todo")]),
            .tools(3, ["Read tests/login.test.ts", "Read src/session.ts", "Ran TZ=UTC npm test"]),
            .agent(4, "The token’s expiry is computed with local midnight. Under UTC it is already in the past, so the test fails. Fix: compute expiry from Date.now() and keep the one-hour window. I am applying that now."),
            .permission(5, title: "Run npm test?", command: "npm test", options: [Option(id: "once", label: "Allow Once", allows: true),
                        Option(id: "always", label: "Always Allow", allows: true), Option(id: "no", label: "Refuse", allows: false)], chosen: nil),
        ], pinned: true, times: [1: .now.addingTimeInterval(-26 * 3600), 2: .now.addingTimeInterval(-26 * 3600 + 40),
                                 3: .now.addingTimeInterval(-6 * 60), 4: .now.addingTimeInterval(-5 * 60), 5: .now.addingTimeInterval(-4 * 60)]),
        Chat(id: 12, agent: 2, title: "Why is the nightly build red?", updated: .now.addingTimeInterval(-15 * 60), items: [
            .user(1, "Why is the nightly build red?"), .agent(2, "The lint step fails on one unused import in build/cache.ts."),
        ], unread: true, times: [1: .now.addingTimeInterval(-5 * 3600), 2: .now.addingTimeInterval(-15 * 60)]),
        Chat(id: 13, agent: 3, title: "Summarise this week’s pull requests", updated: .now.addingTimeInterval(-3600), items: [
            .user(1, "Summarise this week’s pull requests for the release notes."),
            .agent(2, "Reading the 14 merged pull requests now. I’ll group them by area and flag anything that changes behaviour."),
        ], working: true),
        Chat(id: 14, agent: 1, title: "Rename the settings module", updated: .now.addingTimeInterval(-5 * 3600), items: [
            .user(1, "Rename the settings module to preferences and update the imports."),
            .agent(2, "Done. I renamed settings/ to preferences/, updated 23 imports and the tests pass."),
        ]),
        // A group, as Messages: two agents in one conversation, each reply labelled with who said it.
        Chat(id: 18, agent: 4, title: "Release 0.4.0 readiness", updated: .now.addingTimeInterval(-30 * 60), items: [
            .user(1, "Are we ready to cut 0.4.0?"),
            .agent(2, "CI is green on `main` and the nightly build passed. I can tag it whenever you’re ready."),
            .agent(3, "The release notes are drafted. Two merge requests still need notes: the DNS module and the new Chats app."),
            .agent(4, "I’ll add those now."),
            .user(5, "Thanks both. Tag it once the notes are in."),
            .agent(6, "Notes are in. Tagging `v0.4.0` now."),
        ], times: [1: .now.addingTimeInterval(-50 * 60), 2: .now.addingTimeInterval(-49 * 60), 3: .now.addingTimeInterval(-48 * 60),
                   4: .now.addingTimeInterval(-47 * 60), 5: .now.addingTimeInterval(-31 * 60), 6: .now.addingTimeInterval(-30 * 60)],
             members: [1], senders: [2: 1, 3: 4, 4: 4, 6: 1]),
        Chat(id: 17, agent: 1, title: "How do we cut a release?", updated: .now.addingTimeInterval(-2 * 3600), items: [
            .user(1, "How do we cut a release?"),
            .agent(2, """
            ## Cutting a release

            Releases come from `main` and carry **one version for every app**. It takes about *ten minutes*.

            1. Make sure CI is green on `main`.
            2. Bump the version in the root `package.json`.
            3. Tag the commit and push the tag.

            ```bash
            git tag v0.4.0
            git push origin v0.4.0
            ```

            The pipeline then:

            - builds every app,
            - seals each into its package,
            - publishes the release.

            See the [release guide](https://example.com/releases) for rollbacks.
            """),
        ]),
        Chat(id: 15, agent: 2, title: "Cache the dependency install", updated: .now.addingTimeInterval(-3 * 86400), items: [
            .user(1, "Can we cache the dependency install in CI?"),
            .agent(2, "Yes: keying the cache on the lockfile cuts the install from 3 minutes to 20 seconds. I’ve opened a merge request."),
        ], archived: true),
        Chat(id: 16, agent: 1, title: "Old migration notes", updated: .now.addingTimeInterval(-6 * 86400), items: [
            .user(1, "Collect the notes from the old migration."),
            .agent(2, "The notes are in docs/migrations/2024.md. Nothing in them is still open."),
        ], deleted: true),
    ]
    /// The kinds this node can register and chat with; a program needs a runner this release does not have.
    /// Learnt in implementation: this node reaches only container assistants (it has no WebSocket client for a remote one).
    let unsupported: [AgentKind: String] = [.program: "This node has no restricted program runner for assistants.",
                                            .remote: "Only a container assistant can chat on this node."]
    let images = ["sysadmin:latest", "ghcr.io/example/coder:1.4"]
    let secrets = ["github · deploy-token", "anthropic · api-key"]
    let skills = ["flying-dice-infra", "release-notes"]

    var filter: Filter? = .all
    var selection: Selection?
    var effort: Effort = .medium
    var permissionMode: PermissionMode = .auto
    var drafts: [Selection: String] = [:]
    /// What will go with the next message (Add Files or Photos, Add Folder), shown as chips above the field.
    var attachments: [Selection: [String]] = [:]
    /// Why the last send failed, shown under the composer in red until the next one.
    var error: String?
    /// The composer's mic is listening (dictation itself is not in the prototype).
    var listening = false
    /// The chats couldn't be loaded from the node: the list offers Try Again.
    var failed = false

    func agent(_ id: Int) -> Agent? { agents.first { $0.id == id } }
    func chat(_ id: Int) -> Chat? { chats.first { $0.id == id } }
    func canChat(_ agent: Agent) -> Bool { unsupported[agent.kind] == nil }
    func chats(in filter: Filter) -> [Chat] { chats.filter(filter.matches).sorted { $0.updated > $1.updated } }

    /// Sends the draft: a new chat for an agent, or the next turn of a chat. The agent "works", then answers.
    func send(from selection: Selection) {
        let text = (drafts[selection] ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        error = nil
        drafts[selection] = ""
        attachments[selection] = nil
        var chatID: Int
        switch selection {
        case .chat(let id): chatID = id
        case .agent(let agentID):
            chatID = (chats.map(\.id).max() ?? 20) + 1
            chats.insert(Chat(id: chatID, agent: agentID, title: text, updated: .now, items: []), at: 0)
            self.selection = .chat(chatID)
        }
        guard let index = chats.firstIndex(where: { $0.id == chatID }) else { return }
        let next = (chats[index].items.map(\.id).max() ?? 0) + 1
        chats[index].items.append(.user(next, text))
        chats[index].times[next] = .now
        chats[index].working = true
        chats[index].updated = .now
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self] in
            guard let self, let i = self.chats.firstIndex(where: { $0.id == chatID }) else { return }
            self.chats[i].items.append(.agent(next + 1, "On it. I’ll report back here as I go."))
            self.chats[i].times[next + 1] = .now
            self.chats[i].working = false
        }
    }

    /// Adds an agent to a chat, making a group of a chat with one agent (Messages' Add Contact).
    func add(_ agentID: Int, to chatID: Int) {
        guard let i = chats.firstIndex(where: { $0.id == chatID }), !chats[i].agents.contains(agentID) else { return }
        chats[i].members.append(agentID)
    }

    /// Removes an agent from a chat; a chat always keeps one.
    func remove(_ agentID: Int, from chatID: Int) {
        guard let i = chats.firstIndex(where: { $0.id == chatID }), chats[i].agents.count > 1 else { return }
        if chats[i].agent == agentID { chats[i].agent = chats[i].members.removeFirst() }
        else { chats[i].members.removeAll { $0 == agentID } }
    }

    /// Acts on several chats at once (Select Chats).
    func update(_ ids: Set<Int>, _ change: (inout Chat) -> Void) {
        for i in chats.indices where ids.contains(chats[i].id) { change(&chats[i]) }
    }

    /// Brings chats back from Archived or Recently Deleted.
    func restore(_ ids: Set<Int>) { update(ids) { $0.archived = false; $0.deleted = false } }
    /// Deletes chats from Recently Deleted for good.
    func deleteForever(_ ids: Set<Int>) { chats.removeAll { ids.contains($0.id) && $0.deleted } }
    /// The slash commands an agent offers: one per skill.
    func commands(of agentID: Int) -> [(name: String, detail: String)] {
        (agent(agentID)?.skills ?? []).map { ("/" + $0, "Use the \($0) skill") }
    }

    func stop(_ chatID: Int) { if let i = chats.firstIndex(where: { $0.id == chatID }) { chats[i].working = false } }

    func answer(_ chatID: Int, request: Int, option: Option) {
        guard let i = chats.firstIndex(where: { $0.id == chatID }),
              let j = chats[i].items.firstIndex(where: { $0.id == request }),
              case let .permission(id, title, command, options, _) = chats[i].items[j] else { return }
        chats[i].items[j] = .permission(id, title: title, command: command, options: options, chosen: option.label)
    }

    func save(_ agent: Agent) {
        if let i = agents.firstIndex(where: { $0.id == agent.id }) { agents[i] = agent } else { agents.append(agent) }
        agents.sort { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }

    func remove(_ id: Int) {
        agents.removeAll { $0.id == id }
        if selection == .agent(id) { selection = nil }
    }
}

/// Messages' timestamp above a group of messages: the day in semibold ("Today", "Yesterday", "Monday", or the date
/// beyond a week), then the time.
func stamp(_ date: Date) -> Text {
    let calendar = Calendar.current
    let day: String
    if calendar.isDateInToday(date) { day = "Today" }
    else if calendar.isDateInYesterday(date) { day = "Yesterday" }
    else if let days = calendar.dateComponents([.day], from: date, to: .now).day, days < 7 { day = date.formatted(.dateTime.weekday(.wide)) }
    else { day = date.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated)) }
    return Text(day).fontWeight(.semibold) + Text(" " + date.formatted(date: .omitted, time: .shortened))
}

/// "4 min", "15:20" or "Yesterday", as Messages dates a conversation.
func ago(_ date: Date) -> String {
    let minutes = Int(Date.now.timeIntervalSince(date) / 60)
    if minutes < 1 { return "Now" }
    if minutes < 60 { return "\(minutes) min" }
    if Calendar.current.isDateInToday(date) { return date.formatted(date: .omitted, time: .shortened) }
    if Calendar.current.isDateInYesterday(date) { return "Yesterday" }
    return date.formatted(date: .numeric, time: .omitted)
}
