// The reading pane: the chat as a Messages conversation with its composer, a new chat with an agent, an agent that can't
// chat, or nothing open.
import SwiftUI

struct DetailView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Binding var sheet: SheetRoute?

    var body: some View {
        switch store.selection {
        case .none:
            ContentUnavailableView("No Chat Open", systemImage: "bubble.left.and.bubble.right",
                                   description: Text(store.agents.isEmpty ? "Add a remote assistant to get started." : "Choose an assistant from the list."))
                // iPad: compose top right of the rightmost panel, with or without a chat open (STYLE-GUIDE rule 20).
                .toolbar {
                    if sizeClass == .regular {
                        ToolbarItem(placement: .primaryAction) {
                            Button { sheet = .compose(nil) } label: { Label("New Chat", systemImage: "square.and.pencil") }
                        }
                    }
                }
        case .agent(let id):
            if let agent = store.agent(id) {
                ConversationView(selection: .agent(id), agent: agent, chat: nil, sheet: $sheet)
            }
        case .chat(let id):
            if let chat = store.chat(id) {
                ConversationView(selection: .chat(id), agent: store.agent(chat.agent), chat: chat, sheet: $sheet)
            }
        }
    }
}

struct ConversationView: View {
    @Environment(Store.self) private var store
    let selection: Selection
    let agent: Agent?
    let chat: Chat?
    @Binding var sheet: SheetRoute?

    /// Whether two items are the same agent speaking on (an agent's item after another of the same agent's).
    static func sameSpeaker(_ chat: Chat, _ previous: Item, _ item: Item) -> Bool {
        guard case .agent = previous else { return false }
        return chat.sender(of: previous) == chat.sender(of: item)
    }

    var body: some View {
        let live = agent.map(store.canChat) ?? false
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 6) {
                    if let agent, !live {
                        ContentUnavailableView("Chat Unavailable", systemImage: "info.circle",
                                               description: Text(store.unsupported[agent.kind] ?? "This node has no provider for this assistant."))
                    } else if let chat, !chat.items.isEmpty {
                        ForEach(Array(chat.items.enumerated()), id: \.element.id) { index, item in
                            // Messages dates each group: above the first message, and after a gap of over 15 minutes.
                            let time = chat.time(of: item)
                            if index == 0 || time.timeIntervalSince(chat.time(of: chat.items[index - 1])) > 15 * 60 {
                                stamp(time).font(.caption).foregroundStyle(.secondary)
                                    .frame(maxWidth: .infinity).padding(.top, index == 0 ? 0 : 10).padding(.bottom, 2)
                            }
                            // In a group, who speaks is named when the speaker changes, as Messages names the sender.
                            if chat.isGroup, case .agent = item,
                               index == 0 || !Self.sameSpeaker(chat, chat.items[index - 1], item) {
                                let name = store.agent(chat.sender(of: item))?.name ?? "Removed assistant"
                                HStack(spacing: 6) {
                                    Monogram(name: name, size: 20)
                                    Text(name).font(.caption).foregroundStyle(.secondary)
                                }
                                .padding(.horizontal, 6).padding(.top, 6)
                            }
                            ItemView(item: item, chatID: chat.id).id(item.id)
                        }
                        if chat.working {
                            HStack(spacing: 6) { ProgressView().controlSize(.small); Text("Working…") }
                                .font(.footnote).foregroundStyle(.secondary).padding(.horizontal, 6).id(-1)
                        }
                    } else if let agent {
                        ContentUnavailableView("Start a Chat", systemImage: "bubble.left.and.bubble.right",
                                               description: Text("Ask \(agent.name) a question or describe a task. The chat is saved when you send the first message."))
                            .padding(.top, 80)
                    }
                }
                .padding(.horizontal, 12)
                .padding(.vertical, 12)
            }
            .defaultScrollAnchor(.bottom)
            .onChange(of: chat?.items.count) { withAnimation { proxy.scrollTo(chat?.items.last?.id, anchor: .bottom) } }
        }
        .safeAreaInset(edge: .bottom) {
            if agent != nil { ComposerView(selection: selection, agent: agent, chat: chat, live: live) }
        }
        .navigationTitle(chat?.title ?? (live ? "New Chat" : agent?.name ?? ""))
        // Messages' header: the system bar can't grow to fit an avatar over a name, so it is hidden here and the
        // header is drawn on the bar material, with the back chevron alone on iPhone.
        .toolbar(.hidden, for: .navigationBar)
        .safeAreaInset(edge: .top, spacing: 0) {
            if let agent { ConversationHeader(agent: agent, chat: chat, compose: { sheet = .compose(nil) }) }
        }
    }
}

/// The top of a conversation, as iOS 18 Messages: back (iPhone), and the agent's picture over its name. The agent's
/// details live in the Agents app, so it opens nothing here.
struct ConversationHeader: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.expansion) private var expansion
    let agent: Agent
    var chat: Chat? = nil
    /// New Chat, top right of the conversation's panel on iPad (STYLE-GUIDE rule 20).
    var compose: (() -> Void)? = nil
    @State private var showingDetails = false

    var body: some View {
        ZStack {
            // Tapping the picture and names opens the chat's details, as in Messages.
            Button { showingDetails = chat != nil } label: { VStack(spacing: 4) {
                // A group shows its members' cluster and their names, as Messages ("Build Bot & Claude Code").
                if let chat, chat.isGroup {
                    let names = chat.agents.map { store.agent($0)?.name ?? "Removed assistant" }
                    GroupAvatar(names: names, size: 50)
                    Text(names.count == 2 ? names.joined(separator: " & ") : "\(names[0]) & \(names.count - 1) more")
                        .font(.caption).foregroundStyle(.primary)
                } else {
                    Monogram(name: agent.name, size: 50)
                    Text(agent.name).font(.caption).foregroundStyle(.primary)
                }
            } }
            .buttonStyle(.plain)
            .accessibilityElement(children: .combine)
            .accessibilityHint(chat?.isGroup == true ? "Shows who is in this chat" : "Shows the assistant's card")
            if sizeClass == .compact {
                HStack {
                    Button { store.selection = nil } label: {
                        Image(systemName: "chevron.backward").font(.system(size: 22, weight: .medium))
                    }
                    .accessibilityLabel("Chats")
                    Spacer()
                }
                .padding(.horizontal, 12)
            } else if let toggle = expansion.toggle {
                // As iPadOS Notes: expand to fill the window (hiding the Chats list), and collapse back.
                HStack {
                    Button(action: toggle) {
                        Image(systemName: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                            .font(.system(size: 19, weight: .medium))
                    }
                    .accessibilityLabel(expansion.expanded ? "Exit Full Screen" : "Full Screen")
                    Spacer()
                    if let compose {
                        Button(action: compose) { Image(systemName: "square.and.pencil").font(.system(size: 20, weight: .medium)) }
                            .accessibilityLabel("New Chat")
                    }
                }
                .padding(.horizontal, 16)
            }
        }
        .padding(.top, 4).padding(.bottom, 6)
        .frame(maxWidth: .infinity)
        .background(Color(uiColor: .solidBar))
        .overlay(alignment: .bottom) { Divider() }
        // As Messages: a group's header opens its details (who is in it, and adding someone); a one-to-one chat's opens
        // the other party's card.
        .sheet(isPresented: $showingDetails) {
            if let chat, chat.isGroup { ChatDetailsView(chatID: chat.id) } else { AgentCardView(agent: agent, chat: chat) }
        }
    }
}

/// One item of the conversation: the person's message (blue, trailing), the agent's words (grey, leading), its plan,
/// its tool calls and its permission requests.
struct ItemView: View {
    @Environment(Store.self) private var store
    let item: Item
    let chatID: Int

    var body: some View {
        switch item {
        case .user(_, let text): Bubble(text: text, mine: true)
        case .agent(_, let text):
            // The agent's words: plain text on the conversation's ground, full width, not in a bubble.
            MarkdownView(text: text).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 6).padding(.vertical, 4)
        case .plan(_, let steps):
            Card(title: "Plan", symbol: "list.bullet") {
                ForEach(steps, id: \.self) { step in
                    Label {
                        Text(step.text).fontWeight(step.state == "active" ? .semibold : .regular)
                            .foregroundStyle(step.state == "todo" ? .secondary : .primary)
                    } icon: {
                        Image(systemName: step.state == "done" ? "checkmark.circle.fill" : step.state == "active" ? "circle.inset.filled" : "circle")
                            .foregroundStyle(step.state == "todo" ? Color.secondary : Color.accentColor)
                    }
                    .font(.subheadline)
                }
            }
        case .tools(_, let tools):
            Label(tools.count == 1 ? tools[0] : "\(tools.count) tools: \(tools[0]) and \(tools.count - 1) more", systemImage: "wrench.and.screwdriver")
                .font(.footnote).foregroundStyle(.secondary).padding(.horizontal, 6)
        case let .permission(id, title, command, options, chosen):
            Card(title: "Permission Request", symbol: "hand.raised.fill") {
                Text(title)
                Text(command).font(.footnote.monospaced()).foregroundStyle(.secondary)
                if let chosen {
                    Text("You chose \(chosen).").font(.subheadline).foregroundStyle(.secondary)
                } else {
                    HStack(spacing: 8) {
                        ForEach(options) { option in
                            let first = options.first(where: \.allows) == option
                            Button(option.label) { store.answer(chatID, request: id, option: option) }
                                .buttonStyle(.bordered)
                                .buttonBorderShape(.capsule)
                                .controlSize(.small)
                                .tint(first ? .accentColor : option.allows ? .gray : .red)
                                .fontWeight(first ? .semibold : .regular)
                        }
                    }
                }
            }
        }
    }
}

/// Messages' bubble: blue on the trailing side for the person, grey on the leading side for the agent.
struct Bubble: View {
    let text: String
    let mine: Bool
    var body: some View {
        Text(text)
            .padding(.horizontal, 13).padding(.vertical, 8)
            .foregroundStyle(mine ? .white : .primary)
            .background(mine ? Color.blue : Color(.systemGray5), in: RoundedRectangle(cornerRadius: 18, style: .continuous))   // no tail
            .frame(maxWidth: 520, alignment: mine ? .trailing : .leading)
            .frame(maxWidth: .infinity, alignment: mine ? .trailing : .leading)
    }
}

/// Messages' bubble outline: an 18 pt rounded rectangle with a tail curling from the bottom corner on the speaker's side.
struct BubbleShape: Shape {
    let mine: Bool
    func path(in rect: CGRect) -> Path {
        var path = Path(roundedRect: rect, cornerRadius: 18, style: .continuous)
        var tail = Path()
        let x = mine ? rect.maxX : rect.minX, s: CGFloat = mine ? 1 : -1, y = rect.maxY
        tail.move(to: CGPoint(x: x - s * 14, y: y - 16))
        tail.addQuadCurve(to: CGPoint(x: x + s * 5, y: y), control: CGPoint(x: x - s * 2, y: y - 2))
        tail.addQuadCurve(to: CGPoint(x: x - s * 16, y: y - 4), control: CGPoint(x: x - s * 6, y: y + 1))
        tail.closeSubpath()
        path.addPath(tail)
        return path
    }
}

struct Card<Content: View>: View {
    let title: String
    let symbol: String
    @ViewBuilder var content: Content
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label(title, systemImage: symbol).font(.subheadline.weight(.semibold))
            content
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
        .padding(.vertical, 4)
    }
}

/// Messages' composer: + (what goes with the message and how the agent works), the capsule field, and Send, Stop or
/// the mic inside it. Attachments wait as chips above it; a failed send is explained in red beneath.
struct ComposerView: View {
    /// The gap under the composer: 6 above a home indicator (its safe area adds the rest), else 12, as at its sides
    /// (a home-button iPad, where nothing lies below it).
    private var bottomGap: CGFloat {
        let window = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first?.keyWindow
        return (window?.safeAreaInsets.bottom ?? 0) > 0 ? 6 : 12
    }
    @Environment(Store.self) private var store
    let selection: Selection
    let agent: Agent?
    let chat: Chat?
    let live: Bool
    @State private var showingCommands = false

    var body: some View {
        @Bindable var store = store
        let draft = Binding(get: { store.drafts[selection] ?? "" }, set: { store.drafts[selection] = $0 })
        let attached = store.attachments[selection] ?? []
        VStack(alignment: .leading, spacing: 6) {
            // Added during implementation: what goes with the next message, each removable.
            if !attached.isEmpty {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 6) {
                        ForEach(attached, id: \.self) { name in
                            HStack(spacing: 4) {
                                Image(systemName: "paperclip").font(.footnote)
                                Text(name).font(.footnote).lineLimit(1)
                                Button { store.attachments[selection]?.removeAll { $0 == name } } label: {
                                    Image(systemName: "xmark").font(.caption2.weight(.semibold))
                                }
                                .buttonStyle(.plain)
                                .accessibilityLabel("Remove \(name)")
                            }
                            .padding(.horizontal, 10).padding(.vertical, 5)
                            .background(Color(.systemGray5), in: Capsule())
                        }
                    }
                    .padding(.leading, 56)
                }
            }
            HStack(alignment: .bottom, spacing: 8) {
                // The + menu: what to send with the message and how the agent works, as Claude's own composer.
                Menu {
                    Button { store.attachments[selection, default: []].append("screenshot.png") } label: { Label("Add Files or Photos", systemImage: "paperclip") }
                    Button { store.attachments[selection, default: []].append("src/") } label: { Label("Add Folder", systemImage: "folder") }
                    Button { showingCommands = true } label: { Label("Slash Commands", systemImage: "slash.circle") }
                    Divider()
                    Picker(selection: $store.effort) {
                        ForEach(Effort.allCases, id: \.self) { Text($0.rawValue) }
                    } label: { Label("Effort", systemImage: "gauge.with.dots.needle.50percent"); Text(store.effort.rawValue) }
                    .pickerStyle(.menu)
                    Picker(selection: $store.permissionMode) {
                        ForEach(PermissionMode.allCases, id: \.self) { Text($0.rawValue) }
                    } label: { Label("Permission Mode", systemImage: "lock.shield"); Text(store.permissionMode.rawValue) }
                    .pickerStyle(.menu)
                } label: {
                    // Messages' +: a 36 pt circle in the lightest grey, as tall as the field, with a thin + in solid mid-grey
                    // (opaque, so it doesn't read as disabled).
                    Image(systemName: "plus")
                        .font(.system(size: 18, weight: .regular))
                        .foregroundStyle(Color(.systemGray))
                        .frame(width: 36, height: 36)
                        .background(Color(.systemGray5), in: Circle())
                }
                .tint(Color(.systemGray))
                .disabled(!live)
                .accessibilityLabel("Add and options")

                HStack(alignment: .bottom, spacing: 4) {
                    TextField(chat?.isGroup == true ? "Message the group" : live ? "Message \(agent?.name ?? "")" : agent == nil ? "Message" : "Chat unavailable", text: draft, axis: .vertical)
                        .lineLimit(1...6)
                        .padding(.vertical, 3)
                        .disabled(!live)
                        .onSubmit { store.send(from: selection) }
                    if chat?.working == true {
                        Button { if let id = chat?.id { store.stop(id) } } label: {
                            Image(systemName: "stop.circle.fill").resizable().frame(width: 28, height: 28)
                        }
                        .accessibilityLabel("Stop")
                    } else if !draft.wrappedValue.trimmingCharacters(in: .whitespaces).isEmpty {
                        Button { store.send(from: selection) } label: {
                            Image(systemName: "arrow.up.circle.fill").resizable().frame(width: 28, height: 28)
                        }
                        .accessibilityLabel("Send")
                    } else {
                        // Messages' mic at the end of an empty field. Added during implementation: it dictates (red while
                        // listening), and stays, dimmed, while the composer is off.
                        Button { store.listening.toggle() } label: {
                            Image(systemName: "mic.fill").font(.system(size: 17))
                                .foregroundStyle(store.listening ? Color.red : Color(.systemGray))
                                .frame(width: 28, height: 28)
                        }
                        .buttonStyle(.plain)
                        .disabled(!live)
                        .accessibilityLabel(store.listening ? "Stop Dictating" : "Dictate")
                    }
                }
                // Send (or Stop) sits 4 pt from the top, bottom and right of the 36 pt capsule, as Messages.
                .padding(.leading, 14).padding(.trailing, 4).padding(.vertical, 4)
                .overlay(Capsule().strokeBorder(Color(.systemGray3), lineWidth: 1))
            }
            // Added during implementation: why the last message didn't go.
            if let error = store.error {
                Text(error).font(.footnote).foregroundStyle(.red).padding(.leading, 56)
            }
        }
        .padding(.horizontal, 12).padding(.top, 6).padding(.bottom, bottomGap)
        .background(Color(.systemBackground))
        .sheet(isPresented: $showingCommands) {
            CommandsView(agents: chat?.agents ?? (agent.map { [$0.id] } ?? [])) { command in
                let rest = (store.drafts[selection] ?? "").replacingOccurrences(of: #"^/\S*\s*"#, with: "", options: .regularExpression)
                store.drafts[selection] = command + " " + rest
            }
        }
    }
}

/// Added during implementation: Slash Commands, the commands the chat's agents offer (one per skill), by agent in a
/// group. Choosing one starts the message with it.
struct CommandsView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let agents: [Int]
    let choose: (String) -> Void

    var body: some View {
        NavigationStack {
            let offered = agents.filter { !store.commands(of: $0).isEmpty }
            Group {
                if offered.isEmpty {
                    ContentUnavailableView("No Commands", systemImage: "command",
                                           description: Text("Give the assistant skills in Assistants to use them as commands here."))
                } else {
                    List {
                        ForEach(offered, id: \.self) { id in
                            Section(agents.count > 1 ? store.agent(id)?.name ?? "" : "") {
                                ForEach(store.commands(of: id), id: \.name) { command in
                                    Button { choose(command.name); dismiss() } label: {
                                        VStack(alignment: .leading, spacing: 2) {
                                            Text(command.name).foregroundStyle(.primary)
                                            Text(command.detail).font(.subheadline).foregroundStyle(.secondary)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            .navigationTitle("Slash Commands")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() }.fontWeight(.semibold) } }
        }
    }
}
