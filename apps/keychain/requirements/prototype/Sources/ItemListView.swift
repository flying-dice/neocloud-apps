// The items (stories 001, 003): the chosen place's items as Passwords lists them, each with its service over its account,
// a search field on the page, and the count at the foot of the list, as Contacts counts its contacts.
import SwiftUI

struct ItemListView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Binding var adding: Bool
    /// The window shows the item beside the list (an iPad): Add Item then sits top right of the item's panel, not here
    /// (STYLE-GUIDE rule 20). The list's own column reports a compact width there, so RootView says.
    var wide = false

    var body: some View {
        @Bindable var store = store
        let items = store.visible
        List(selection: $store.selection) {
            ForEach(items) { item in
                ItemRow(item: item, chevron: sizeClass == .compact && !wide).tag(item.id)
            }
            // The count closes the list, as Contacts' "N Contacts" (story 001). Not while finding.
            if !items.isEmpty && store.query.trimmingCharacters(in: .whitespaces).isEmpty {
                Text(Words.count(items.count))
                    .font(.subheadline).foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity)
                    .listRowSeparator(.hidden)
                    .selectionDisabled()
            }
        }
        // Items are entries, as people in Contacts: white, edge to edge (STYLE-GUIDE rule 10).
        .listStyle(.plain)
        .overlay { states(items) }
        // The house search: on the page under the bar (PageSearchBar), not in the bar's drawer (rule 3).
        .safeAreaInset(edge: .top, spacing: 0) {
            if store.phase == .ready && !store.scoped.isEmpty {
                PageSearchBar(text: $store.query).padding(.horizontal, 8).background(Color(.systemBackground))
            }
        }
        .navigationTitle((store.scope ?? .all).title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            // The primary action, outermost at the trailing edge (rule 4); on iPad it is the item's panel's (rule 20).
            // Nothing that needs the keychain is offered while it can't be used (story 014).
            if !wide && store.phase == .ready {
                ToolbarItem(placement: .primaryAction) {
                    Button { adding = true } label: { Label("Add Item", systemImage: "plus") }
                }
            }
        }
    }

    @ViewBuilder private func states(_ items: [Item]) -> some View {
        switch store.phase {
        case .opening:
            VStack(spacing: 12) {
                ProgressView()
                Text("Opening the Keychain").font(.subheadline).foregroundStyle(.secondary)
            }
            .accessibilityElement(children: .combine)
        case .unavailable(let reason):
            // An answer, not an error (story 014): the node's own reason, and nothing that needs the keychain.
            ContentUnavailableView("No Keychain", systemImage: "server.rack", description: Text(reason))
        case .failed:
            ContentUnavailableView {
                Label("Keychain Didn’t Open", systemImage: "exclamationmark.triangle")
            } description: {
                Text("The node didn’t answer. Check your connection, then try again.")
            } actions: {
                Button("Try Again") { store.retry() }.buttonStyle(.bordered)
            }
        case .ready:
            if items.isEmpty {
                if !store.query.trimmingCharacters(in: .whitespaces).isEmpty {
                    ContentUnavailableView.search(text: store.query)
                } else {
                    // As Passwords' "No Saved Passwords": no button of its own; Add Item in the bar is the one step to the
                    // first item (story 001).
                    ContentUnavailableView("No Items", systemImage: "key",
                                           description: Text("Passwords you keep on this node appear here."))
                }
            }
        }
    }
}

/// An item as Passwords lists one: its tile, the service over the account in grey (STYLE-GUIDE rule 11).
struct ItemRow: View {
    let item: Item
    var chevron = true

    var body: some View {
        HStack(spacing: 12) {
            ServiceTile(service: item.service)
            VStack(alignment: .leading, spacing: 2) {
                // A long name is shortened in its middle, where it differs least (…internal.example.com keeps its end).
                Text(item.service).font(.body).lineLimit(1).truncationMode(.middle)
                Text(item.account).font(.subheadline).foregroundStyle(.secondary).lineLimit(1).truncationMode(.middle)
            }
            Spacer(minLength: 4)
            if chevron {
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                    .accessibilityHidden(true)
            }
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .combine)
        // The divider starts where the names do: past the 32 pt tile and its 12 pt gap.
        .alignmentGuide(.listRowSeparatorLeading) { _ in 44 }
    }
}

/// A service's tile, as Passwords draws a site with no icon: its first letter, white on a grey rounded square.
struct ServiceTile: View {
    let service: String
    var size: CGFloat = 32

    var body: some View {
        let letter = service.first.map { String($0).uppercased() } ?? "?"
        Text(letter)
            .font(.system(size: size * 0.5, weight: .semibold, design: .rounded))
            .foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(LinearGradient(colors: [Color(white: 0.66), Color(white: 0.53)], startPoint: .top, endPoint: .bottom),
                        in: RoundedRectangle(cornerRadius: size * 0.225, style: .continuous))
            .accessibilityHidden(true)   // a picture: the name beside it is what's read
    }
}

/// The house search field (packages/shell/STYLE-GUIDE.md rule 3): on the page's ground under the bar, not in the bar's
/// drawer where `.searchable` puts it. A UIKit search bar, so the spec extractor records a search field, as the web's is;
/// its trailing button is the dictation mic, as Settings' and Contacts' search shows it. (As Chats and Assistants.)
struct PageSearchBar: UIViewRepresentable {
    @Binding var text: String

    func makeCoordinator() -> Coordinator { Coordinator(text: $text) }

    func makeUIView(context: Context) -> UISearchBar {
        let bar = UISearchBar()
        bar.searchBarStyle = .minimal
        bar.placeholder = "Search"
        bar.autocapitalizationType = .none
        bar.autocorrectionType = .no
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
