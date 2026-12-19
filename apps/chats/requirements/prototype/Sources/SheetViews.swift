// New Chat, as Messages' New Message: a To: field at the top with matching agents beneath it as you type, and the
// composer at the foot. Sending the first message creates the chat and opens it, so there is never an empty chat.
// One agent per chat for now: once one is chosen the field takes no more (the list of recipients allows for groups).
import SwiftUI

struct NewChatView: View {
    @Environment(Store.self) private var store
    @Binding var sheet: SheetRoute?
    /// The chosen agents. Limited to one while chats have a single agent.
    @State private var recipients: [Int]
    @State private var query = ""
    @FocusState private var toFocused: Bool
    private let limit = 1

    init(recipient: Int? = nil, sheet: Binding<SheetRoute?>) {
        _sheet = sheet
        _recipients = State(initialValue: recipient.map { [$0] } ?? [])
    }

    var body: some View {
        let agent = recipients.first.flatMap(store.agent)
        NavigationStack {
            VStack(spacing: 0) {
                toField
                Divider()
                if recipients.count < limit {
                    suggestions
                } else {
                    Spacer()
                }
            }
            .safeAreaInset(edge: .bottom) {
                ComposerView(selection: .agent(recipients.first ?? 0), agent: agent, chat: nil,
                             live: agent.map(store.canChat) ?? false)
            }
            .navigationTitle("New Chat")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancel") { sheet = nil } } }
            .onAppear { if recipients.isEmpty { toFocused = true } }
            // The first message sent: the new chat is open, so this sheet goes.
            .onChange(of: store.selection) { _, selection in if case .chat = selection { sheet = nil } }
        }
    }

    /// "To:" then the chosen agent as a blue chip (tap it to remove it), or the field to find one.
    private var toField: some View {
        HStack(spacing: 6) {
            Text("To:").foregroundStyle(.secondary)
            ForEach(recipients, id: \.self) { id in
                Button { recipients.removeAll { $0 == id }; toFocused = true } label: {
                    Text(store.agent(id)?.name ?? "Removed assistant")
                        .padding(.horizontal, 8).padding(.vertical, 3)
                        .foregroundStyle(Color.accentColor)
                        .background(Color.accentColor.opacity(0.12), in: RoundedRectangle(cornerRadius: 6, style: .continuous))
                }
                .buttonStyle(.plain)
                .accessibilityLabel("\(store.agent(id)?.name ?? "Assistant"), remove")
            }
            if recipients.count < limit {
                TextField("", text: $query)
                    .focused($toFocused)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .accessibilityLabel("To")
            } else {
                Spacer()
            }
        }
        .padding(.horizontal, 16).padding(.vertical, 11)
    }

    /// The agents matching what is typed (all of them before anything is), as Messages suggests contacts.
    private var suggestions: some View {
        // By name, as Messages suggests contacts (settled in implementation).
        let agents = store.agents.filter { query.isEmpty || $0.name.localizedCaseInsensitiveContains(query) }
            .sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
        return List(agents) { agent in
            Button {
                recipients = [agent.id]
                query = ""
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
