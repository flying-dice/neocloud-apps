// A chat's details, as Messages' conversation details: the agents in it, Add Agent to bring another in (a chat with
// one agent becomes a group), and a swipe to remove one. A chat always keeps at least one agent.
import SwiftUI

struct ChatDetailsView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let chatID: Int
    @State private var adding = false
    @State private var peopleOpen = false
    @State private var renaming = false
    @State private var newName = ""
    @State private var confirmingDelete = false
    @State private var card: Agent?

    var body: some View {
        NavigationStack {
            if let chat = store.chat(chatID) {
                let names = chat.agents.map { store.agent($0)?.name ?? "Removed assistant" }
                List {
                    // The group's picture with its members around it, its name, and Change Name and Photo.
                    Section {
                        VStack(spacing: 6) {
                            GroupPortrait(names: names).padding(.bottom, 4)
                            Text(chat.title).font(.title.bold()).multilineTextAlignment(.center)
                            Button("Change Name and Photo") { newName = chat.title; renaming = true }
                                .font(.subheadline).buttonStyle(.borderless)
                        }
                        .frame(maxWidth: .infinity)
                        .listRowBackground(Color.clear)
                    }
                    // "N People" with their names; its chevron opens the list of members and Add Agent.
                    Section {
                        Button { withAnimation { peopleOpen.toggle() } } label: {
                            HStack(spacing: 12) {
                                StackedAvatars(names: names)
                                VStack(alignment: .leading, spacing: 1) {
                                    Text("\(names.count) \(names.count == 1 ? "Assistant" : "Assistants")").foregroundStyle(.primary)
                                    Text(names.joined(separator: ", ")).font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
                                }
                                Spacer()
                                Image(systemName: peopleOpen ? "chevron.down.circle" : "chevron.right.circle")
                                    .font(.title3.weight(.light)).foregroundStyle(.secondary)
                            }
                        }
                        .tint(Color(.label))   // black text, as Messages: a list button's label otherwise takes the blue
                        if peopleOpen {
                            ForEach(chat.agents, id: \.self) { id in
                                if let agent = store.agent(id) {
                                    Button { card = agent } label: {
                                        HStack(spacing: 12) {
                                            Monogram(name: agent.name, size: 36)
                                            Text(agent.name).foregroundStyle(.primary)
                                            Spacer()
                                            Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                                        }
                                    }
                                    .tint(Color(.label))
                                    .swipeActions {
                                        if chat.agents.count > 1 {
                                            Button("Remove", role: .destructive) { store.remove(id, from: chatID) }
                                        }
                                    }
                                }
                            }
                            Button { adding = true } label: {
                                HStack(spacing: 12) {
                                    Image(systemName: "plus").font(.body.weight(.medium))
                                        .frame(width: 36, height: 36).background(Color(.systemGray5), in: Circle())
                                    Text("Add Assistant")
                                }
                            }
                            .disabled(store.agents.allSatisfy { chat.agents.contains($0.id) || !store.canChat($0) })
                        }
                    }
                    Section {
                        Toggle("Hide Alerts", isOn: Binding(get: { store.chat(chatID)?.muted ?? false },
                                                            set: { on in store.update([chatID]) { $0.muted = on } }))
                    }
                    Section {
                        Button("Delete this Conversation", role: .destructive) { confirmingDelete = true }
                    }
                }
                .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() }.fontWeight(.semibold) } }
                .sheet(isPresented: $adding) { AddToChatView(chat: chat) }
                .sheet(item: $card) { AgentCardView(agent: $0) }
                .alert("Name This Chat", isPresented: $renaming) {
                    TextField("Name", text: $newName)
                    Button("Cancel", role: .cancel) {}
                    Button("Done") { let name = newName.trimmingCharacters(in: .whitespaces)
                        if !name.isEmpty { store.update([chatID]) { $0.title = name } } }
                }
                .confirmationDialog("Delete this conversation?", isPresented: $confirmingDelete, titleVisibility: .visible) {
                    Button("Delete Conversation", role: .destructive) {
                        store.update([chatID]) { $0.deleted = true }
                        store.selection = nil
                        dismiss()
                    }
                }
            }
        }
    }
}

/// The group's picture as Messages' details shows it: the group large in the middle, its members small around it.
struct GroupPortrait: View {
    let names: [String]
    var body: some View {
        let spots: [CGPoint] = [CGPoint(x: -64, y: -22), CGPoint(x: 66, y: 2), CGPoint(x: -48, y: 40), CGPoint(x: 52, y: -40)]
        ZStack {
            GroupAvatar(names: names, size: 96)
            ForEach(Array(names.prefix(spots.count).enumerated()), id: \.offset) { index, name in
                Monogram(name: name, size: index == 2 ? 24 : 34).offset(x: spots[index].x, y: spots[index].y)
            }
        }
        .frame(width: 190, height: 110)
    }
}

/// Members' pictures overlapped in a row, as Messages' "3 People".
struct StackedAvatars: View {
    let names: [String]
    var body: some View {
        HStack(spacing: -26) {
            ForEach(Array(names.prefix(3).enumerated()), id: \.offset) { index, name in
                Monogram(name: name, size: 40)
                    .overlay(Circle().stroke(Color(.secondarySystemGroupedBackground), lineWidth: 2))
                    .zIndex(Double(3 - index))
            }
        }
    }
}

/// Adding to a chat, as Messages' Add Contact: the chat's name as the title, an "Add:" field taking one or more agents
/// as chips, its ⊕ listing every agent not yet in the chat, matches beneath as you type, and Done adding them all.
struct AddToChatView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let chat: Chat
    @State private var chosen: [Int] = []
    @State private var query = ""
    @State private var browsing = false
    @FocusState private var focused: Bool

    var body: some View {
        let available = store.agents.filter { !chat.agents.contains($0.id) && !chosen.contains($0.id) }
        let matches = available.filter { browsing || (!query.isEmpty && ($0.name.localizedCaseInsensitiveContains(query)
            || $0.kind.title.localizedCaseInsensitiveContains(query))) }
        NavigationStack {
            VStack(spacing: 0) {
                HStack(spacing: 6) {
                    Text("Add:").foregroundStyle(.secondary)
                    ForEach(chosen, id: \.self) { id in
                        Button { chosen.removeAll { $0 == id } } label: {
                            Text(store.agent(id)?.name ?? "Assistant")
                                .padding(.horizontal, 8).padding(.vertical, 3)
                                .foregroundStyle(Color.accentColor)
                                .background(Color.accentColor.opacity(0.12), in: RoundedRectangle(cornerRadius: 6, style: .continuous))
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("\(store.agent(id)?.name ?? "Assistant"), remove")
                    }
                    TextField("", text: $query).focused($focused)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .onChange(of: query) { if !query.isEmpty { browsing = false } }
                        .accessibilityLabel("Add")
                    Button { browsing.toggle(); query = "" } label: {
                        Image(systemName: "plus.circle").font(.title2.weight(.light))
                    }
                    .accessibilityLabel("Choose from all assistants")
                }
                .padding(.horizontal, 16).padding(.vertical, 10)
                Divider()
                if matches.isEmpty && !query.isEmpty {
                    ContentUnavailableView.search(text: query)
                } else {
                    List(matches) { agent in
                        Button {
                            chosen.append(agent.id)
                            query = ""
                            browsing = false
                        } label: {
                            HStack(spacing: 12) {
                                KindTile(kind: agent.kind)
                                VStack(alignment: .leading, spacing: 1) {
                                    Text(agent.name).foregroundStyle(.primary)
                                    Text(store.canChat(agent) ? agent.subtitle : (store.unsupported[agent.kind] ?? ""))
                                        .font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
                                }
                            }
                        }
                        .disabled(!store.canChat(agent))
                    }
                    .listStyle(.plain)
                }
            }
            .navigationTitle(chat.title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") {
                        for id in chosen { store.add(id, to: chat.id) }
                        dismiss()
                    }
                    .fontWeight(.semibold).disabled(chosen.isEmpty)
                }
            }
            .onAppear { focused = true }
        }
    }
}

/// An agent's card, as Contacts shows a person: the picture and name, the kind, the agent's details, and a way to the
/// Agents app, where agents are edited. Read-only here.
struct AgentCardView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let agent: Agent
    /// The chat the card was opened from: any chat can become a group by adding an agent here.
    var chat: Chat? = nil
    @State private var adding = false

    var body: some View {
        NavigationStack {
            List {
                Section {
                    VStack(spacing: 8) {
                        Monogram(name: agent.name, size: 96)
                        Text(agent.kind.title.uppercased()).font(.footnote).foregroundStyle(.secondary)
                        Text(agent.name).font(.largeTitle)
                    }
                    .frame(maxWidth: .infinity)
                    .listRowBackground(Color.clear)
                }
                // Each detail as Contacts' fields: a small label over its value.
                Section {
                    if agent.kind == .remote { field("address", agent.endpoint) }
                    if agent.kind == .container { field("image", agent.image) }
                    if !agent.command.isEmpty { field("command", agent.command) }
                    field("work folder", agent.folder.isEmpty ? "—" : agent.folder)
                }
                Section {
                    LabeledContent("Chats", value: "\(store.chats.filter { $0.agents.contains(agent.id) && !$0.deleted }.count)")
                    if let reason = store.unsupported[agent.kind] {
                        Text(reason).font(.subheadline).foregroundStyle(.secondary)
                    }
                }
                Section {
                    if chat != nil {
                        Button { adding = true } label: { Label("Add Assistant to Chat", systemImage: "person.badge.plus") }
                    }
                    Button { } label: { Label("Open in Assistants", systemImage: "arrow.up.forward.app") }
                }
            }
            // Adding an agent makes this chat a group; the card has done its job, so it closes onto the group.
            .sheet(isPresented: $adding, onDismiss: { if store.chat(chat?.id ?? -1)?.isGroup == true { dismiss() } }) {
                if let chat { AddToChatView(chat: chat) }
            }
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() }.fontWeight(.semibold) } }
        }
    }

    private func field(_ label: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.subheadline)
            Text(value).foregroundStyle(Color.accentColor).textSelection(.enabled)
        }
        .padding(.vertical, 2)
    }
}
