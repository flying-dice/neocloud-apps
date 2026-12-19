// The registry: the agents, each with ⓘ for its Info, then the chats, as Messages lists conversations.
import SwiftUI

/// The chat list, as Mail's message list: the large title, a search field, then each chat with its agent's picture,
/// its title, date and chevron on one line and a two-line preview of the latest words beneath.
struct SidebarView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Binding var sheet: SheetRoute?
    /// The window shows the conversation beside the list (an iPad): compose then sits top right of the conversation's
    /// panel, not here (STYLE-GUIDE rule 20). The list's own column reports a compact width there, so RootView says.
    var wide = false
    @State private var query = ""
    /// Select Chats: the chats ticked while choosing several (nil when not choosing).
    @State private var picked: Set<Int>? = nil
    /// Edit Pins: each row shows a pin to pin or unpin it.
    @State private var editingPins = false
    /// Delete for good, from Recently Deleted: the chats waiting on the confirmation.
    @State private var forgetting: Set<Int>?

    var body: some View {
        @Bindable var store = store
        let filter = store.filter ?? .all
        let chats = store.failed ? [] : store.chats(in: filter).filter { chat in
            query.isEmpty || [chat.title, chat.preview, store.agent(chat.agent)?.name ?? ""].contains { $0.localizedCaseInsensitiveContains(query) }
        }
        let pinned = chats.filter(\.pinned), others = chats.filter { !$0.pinned }
        Group {
            if picked != nil {
                List(selection: Binding(get: { picked ?? [] }, set: { picked = $0 })) { rows(pinned, others) }
                    .environment(\.editMode, .constant(.active))
            } else {
                List(selection: $store.selection) { rows(pinned, others) }
            }
        }
        .listStyle(.plain)
        .overlay {
            // Added during implementation: the node didn't answer, and each filter's own empty page.
            if store.failed {
                ContentUnavailableView {
                    Label("Chats Didn’t Load", systemImage: "exclamationmark.triangle")
                } description: {
                    Text("The node didn’t answer. Check your connection, then try again.")
                } actions: {
                    Button("Try Again") { store.failed = false }.buttonStyle(.bordered)
                }
            } else if chats.isEmpty {
                if query.isEmpty {
                    ContentUnavailableView(filter == .all ? "No Chats" : "No \(filter.title)", systemImage: filter.symbol,
                        description: Text(filter == .all ? "Chats you start appear here." : filter == .deleted
                            ? "Deleted chats wait here until you delete them for good." : "Chats appear here when they match."))
                }
                else { ContentUnavailableView.search(text: query) }
            }
        }
        // The house search: on the page under the bar (PageSearchBar), not in the bar's drawer.
        .safeAreaInset(edge: .top, spacing: 0) {
            PageSearchBar(text: $query).padding(.horizontal, 8).background(Color(.systemBackground))
        }
        .navigationTitle(filter == .all ? "Chats" : filter.title)
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog(forgetting?.count == 1 ? "Delete this chat for good?" : "Delete \(forgetting?.count ?? 0) chats for good?",
                            isPresented: Binding(get: { forgetting != nil }, set: { if !$0 { forgetting = nil } }), titleVisibility: .visible) {
            Button("Delete", role: .destructive) { if let ids = forgetting { store.deleteForever(ids) }; forgetting = nil }
        } message: { Text("You can’t undo this.") }
        .toolbar {
            if picked != nil || editingPins {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { picked = nil; editingPins = false }.fontWeight(.semibold)
                }
            } else {
                ToolbarItemGroup(placement: .primaryAction) {
                    // Messages' ⋯ menu: choose several chats, or pin and unpin them.
                    Menu {
                        Button { picked = [] } label: { Label("Select Chats", systemImage: "checkmark.circle") }
                        Button { editingPins = true } label: { Label("Edit Pins", systemImage: "pin") }
                    } label: { Label("More", systemImage: "ellipsis.circle") }
                    if !wide {
                        Button { sheet = .compose(nil) } label: { Label("New Chat", systemImage: "square.and.pencil") }
                    }
                }
            }
            if let picked {
                // Added during implementation: in Recently Deleted, Restore and Delete (for good, after asking); in
                // Archived, Restore takes Archive's place.
                ToolbarItemGroup(placement: .bottomBar) {
                    if filter == .deleted {
                        Button("Restore") { store.restore(picked); self.picked = [] }.disabled(picked.isEmpty)
                        Spacer()
                        Button("Delete", role: .destructive) { forgetting = picked; self.picked = [] }.disabled(picked.isEmpty)
                    } else {
                        Button("Read") { store.update(picked) { $0.unread = false }; self.picked = [] }.disabled(picked.isEmpty)
                        Spacer()
                        if filter == .archived {
                            Button("Restore") { store.restore(picked); self.picked = [] }.disabled(picked.isEmpty)
                        } else {
                            Button("Archive") { store.update(picked) { $0.archived = true; $0.pinned = false }; self.picked = [] }.disabled(picked.isEmpty)
                        }
                        Spacer()
                        Button("Delete", role: .destructive) { store.update(picked) { $0.deleted = true }; self.picked = [] }
                            .disabled(picked.isEmpty)
                    }
                }
            }
        }
    }

    /// Pinned chats as Messages shows them: a grid of large round pictures with the chat's title beneath, above the list
    /// with no heading. While choosing several or editing pins they join the list, so each can be ticked or unpinned.
    @ViewBuilder private func rows(_ pinned: [Chat], _ others: [Chat]) -> some View {
        if !pinned.isEmpty && picked == nil && !editingPins {
            PinnedGrid(chats: pinned)
                .listRowSeparator(.hidden)
                .listRowInsets(EdgeInsets(top: 8, leading: 16, bottom: 12, trailing: 16))
            ForEach(others) { row($0) }
        } else {
            ForEach(pinned + others) { row($0) }
        }
    }

    @ViewBuilder private func row(_ chat: Chat) -> some View {
        // Tags match the list's selection: chat ids while choosing several, otherwise the open chat.
        if picked != nil { rowContent(chat).tag(chat.id) } else { rowContent(chat).tag(Selection.chat(chat.id)) }
    }

    private func rowContent(_ chat: Chat) -> some View {
        HStack(spacing: 10) {
            if editingPins {
                Button { store.update([chat.id]) { $0.pinned.toggle() } } label: {
                    Image(systemName: chat.pinned ? "pin.slash.fill" : "pin.fill")
                        .foregroundStyle(.white).font(.footnote.weight(.semibold))
                        .frame(width: 28, height: 28).background(chat.pinned ? Color.gray : Color.orange, in: Circle())
                }
                .buttonStyle(.borderless)
                .accessibilityLabel(chat.pinned ? "Unpin \(chat.title)" : "Pin \(chat.title)")
            }
            ChatRow(chat: chat, agent: store.agent(chat.agent), chevron: sizeClass == .compact && picked == nil && !editingPins)
        }
        .swipeActions(edge: .leading) {
            Button { store.update([chat.id]) { $0.pinned.toggle() } } label: {
                Label(chat.pinned ? "Unpin" : "Pin", systemImage: chat.pinned ? "pin.slash.fill" : "pin.fill")
            }.tint(.orange)
        }
        // Swipe left: Delete (a full swipe deletes) and Archive, as Messages and Mail.
        .swipeActions(edge: .trailing, allowsFullSwipe: true) {
            Button(role: .destructive) { store.update([chat.id]) { $0.deleted = true } } label: { Label("Delete", systemImage: "trash") }
            Button { store.update([chat.id]) { $0.archived = true } } label: { Label("Archive", systemImage: "archivebox") }
                .tint(.indigo)
        }
    }
}

/// An agent's kind as a Settings-style icon: its symbol in white on a rounded square of its colour.
struct KindTile: View {
    let kind: AgentKind
    var size: CGFloat = 32
    var body: some View {
        Image(systemName: kind.symbol)
            .font(.system(size: size * 0.5, weight: .medium))
            .foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(kind.tint.gradient, in: RoundedRectangle(cornerRadius: size * 0.225, style: .continuous))
    }
}

/// Messages' pinned conversations: up to three across, each a 76 pt picture over its title; tapping one opens it.
struct PinnedGrid: View {
    @Environment(Store.self) private var store
    let chats: [Chat]
    var body: some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: 3), spacing: 16) {
            ForEach(chats) { chat in
                Button { store.selection = .chat(chat.id) } label: {
                    VStack(spacing: 6) {
                        ChatAvatar(chat: chat, size: 76)
                            .overlay(alignment: .topLeading) {
                                if chat.unread { Circle().fill(Color.accentColor).frame(width: 14, height: 14).accessibilityLabel("Unread") }
                            }
                        Text(chat.title).font(.caption).foregroundStyle(.primary).lineLimit(1)
                    }
                }
                .buttonStyle(.plain)
                .contextMenu {
                    Button { store.update([chat.id]) { $0.pinned = false } } label: { Label("Unpin", systemImage: "pin.slash") }
                    // Added during implementation, as Messages' pinned menu.
                    Button { store.update([chat.id]) { $0.unread.toggle() } } label: {
                        Label(chat.unread ? "Mark as Read" : "Mark as Unread", systemImage: chat.unread ? "envelope.open" : "envelope.badge")
                    }
                    Button(role: .destructive) { store.update([chat.id]) { $0.deleted = true } } label: { Label("Delete", systemImage: "trash") }
                }
            }
        }
    }
}

/// A chat as Mail lists a message: the agent's picture, then the title with the date and a chevron, and two lines of
/// the latest words beneath.
/// A group's picture, as Messages draws one: its members' pictures, smaller, clustered in the space of one.
struct GroupAvatar: View {
    let names: [String]
    var size: CGFloat = 40
    var body: some View {
        ZStack {
            if names.count >= 2 {
                Monogram(name: names[1], size: size * 0.62).offset(x: size * 0.18, y: size * 0.18)
                Monogram(name: names[0], size: size * 0.62)
                    .overlay(Circle().stroke(Color(.systemBackground), lineWidth: 1.5))
                    .offset(x: -size * 0.16, y: -size * 0.14)
            } else {
                Monogram(name: names.first ?? "", size: size)
            }
        }
        .frame(width: size, height: size)
    }
}

/// A chat's picture: its agent's, or the group's cluster.
struct ChatAvatar: View {
    @Environment(Store.self) private var store
    let chat: Chat
    var size: CGFloat = 40
    var body: some View {
        let names = chat.agents.map { store.agent($0)?.name ?? "Removed assistant" }
        if chat.isGroup { GroupAvatar(names: names, size: size) } else { Monogram(name: names[0], size: size) }
    }
}

struct ChatRow: View {
    @Environment(Store.self) private var store
    let chat: Chat
    let agent: Agent?
    var chevron = true
    /// In a group the preview names who spoke, as Messages does ("Build Bot: …").
    private var preview: String {
        guard chat.isGroup, let item = chat.lastWords, case .agent = item, let name = store.agent(chat.sender(of: item))?.name
        else { return chat.preview }
        return name + ": " + chat.preview
    }

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            // An unread chat's blue dot sits in the margin before the avatar, as Mail's, so titles stay aligned.
            ChatAvatar(chat: chat)
                .overlay(alignment: .leading) {
                    if chat.unread {
                        Circle().fill(Color.accentColor).frame(width: 9, height: 9).offset(x: -14).accessibilityLabel("Unread")
                    }
                }
            VStack(alignment: .leading, spacing: 2) {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text(chat.title).font(.headline).lineLimit(1)
                    Spacer(minLength: 8)
                    Text(ago(chat.updated)).font(.subheadline).foregroundStyle(.secondary)
                    if chevron {
                        Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                    }
                }
                Text(preview).font(.subheadline).foregroundStyle(.secondary)
                    .lineLimit(2, reservesSpace: true)   // every row two lines tall, as Mail
            }
        }
        .padding(.vertical, 4)
        // The divider starts where the titles do: past the 40 pt avatar and its 12 pt gap. (Left to itself the list
        // lines it up with the first text in the row, the avatar's initials.)
        .alignmentGuide(.listRowSeparatorLeading) { _ in 52 }
    }
}

struct Monogram: View {
    let name: String
    var size: CGFloat = 40
    var body: some View {
        let initials = name.split(separator: " ").prefix(2).compactMap(\.first).map(String.init).joined()
        Text(initials)
            .font(.system(size: size * 0.4, weight: .semibold, design: .rounded))
            .foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(LinearGradient(colors: [Color(white: 0.66), Color(white: 0.53)], startPoint: .top, endPoint: .bottom), in: Circle())
            .accessibilityHidden(true)   // a picture: the name beside it is what's read
    }
}



/// The house search field (packages/shell/STYLE-GUIDE.md): on the page's ground under the bar, its field 10 pt below the
/// bar's edge, not in the bar's drawer where `.searchable` puts it. A UIKit search bar, so the spec extractor records a
/// search field, as the web's is; its trailing button is the dictation mic, as Settings' and Contacts' search shows it.
struct PageSearchBar: UIViewRepresentable {
    @Binding var text: String

    func makeCoordinator() -> Coordinator { Coordinator(text: $text) }

    func makeUIView(context: Context) -> UISearchBar {
        let bar = UISearchBar()
        bar.searchBarStyle = .minimal
        bar.placeholder = "Search"
        bar.delegate = context.coordinator
        bar.setImage(UIImage(systemName: "mic.fill")?.withTintColor(.systemGray, renderingMode: .alwaysOriginal), for: .bookmark, state: .normal)
        bar.showsBookmarkButton = true
        DispatchQueue.main.async { Self.nameDictation(in: bar) }
        return bar
    }

    func updateUIView(_ bar: UISearchBar, context: Context) {
        if bar.text != text { bar.text = text }
    }

    /// The mic button's name, for VoiceOver and the spec ("Dictate", as the web's).
    private static func nameDictation(in view: UIView) {
        for sub in view.subviews {
            if let button = sub as? UIButton, button.frame.width < 40 { button.accessibilityLabel = "Dictate" }
            nameDictation(in: sub)
        }
    }

    final class Coordinator: NSObject, UISearchBarDelegate {
        @Binding var text: String
        init(text: Binding<String>) { _text = text }
        func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) { text = searchText }
        func searchBarSearchButtonClicked(_ searchBar: UISearchBar) { searchBar.resignFirstResponder() }
    }
}
