import SwiftUI

/// Contacts' list of people: the list's name as a large title, a search field with dictation, agents in A–Z sections
/// with the last word of each name in bold, the letters down the right edge, and + for a new agent.
struct AgentListView: View {
    @Environment(Store.self) private var store
    @State private var query = ""
    @State private var creating = false
    /// Added during implementation: a swipe's Delete asks first, as Contacts does.
    @State private var deleting: Agent?

    var body: some View {
        @Bindable var store = store
        let scope = store.scope ?? .all
        let shown = store.failed ? [] : store.agents(in: scope).filter {
            query.isEmpty || $0.name.localizedCaseInsensitiveContains(query) || $0.kind.title.localizedCaseInsensitiveContains(query)
        }
        let letters = Array(Set(shown.map(\.letter))).sorted()
        ScrollViewReader { proxy in
            List(selection: $store.selection) {
                ForEach(letters, id: \.self) { letter in
                    Section(letter) {
                        ForEach(shown.filter { $0.letter == letter }) { agent in
                            NameText(agent: agent).tag(agent.id)
                                .swipeActions {
                                    Button("Delete", role: .destructive) { deleting = agent }
                                }
                        }
                    }
                    .id(letter)
                }
            }
            .listStyle(.plain)
            .overlay {
                if store.failed {
                    ContentUnavailableView {
                        Label("Assistants Didn’t Load", systemImage: "exclamationmark.triangle")
                    } description: {
                        Text("The node didn’t answer. Check your connection, then try again.")
                    } actions: {
                        Button("Try Again") { store.failed = false }.buttonStyle(.bordered)
                    }
                } else if shown.isEmpty {
                    if query.isEmpty {
                        ContentUnavailableView("No Assistants", systemImage: "person.crop.circle",
                                               description: Text("Assistants you add appear here."))
                    } else {
                        ContentUnavailableView.search(text: query)
                    }
                }
            }
            .overlay(alignment: .trailing) {
                if query.isEmpty && !shown.isEmpty { LetterIndex { proxy.scrollTo($0, anchor: .top) } }
            }
        }
        .navigationTitle(scope.title)
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("Delete “\(deleting?.name ?? "")”?", isPresented: Binding(get: { deleting != nil }, set: { if !$0 { deleting = nil } }),
                            titleVisibility: .visible) {
            Button("Delete Assistant", role: .destructive) { if let id = deleting?.id { store.remove(id) }; deleting = nil }
        } message: { Text("This removes the assistant and its chats.") }
        // The house search: on the page under the bar (PageSearchBar), not in the bar's drawer.
        .safeAreaInset(edge: .top, spacing: 0) {
            PageSearchBar(text: $query).padding(.horizontal, 8).background(Color(.systemBackground))
        }
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button { creating = true } label: { Image(systemName: "plus") }.accessibilityLabel("New Assistant")
            }
        }
        .sheet(isPresented: $creating) {
            var blank = Agent.blank(id: store.nextID)
            if case .kind(let kind) = scope { blank.kind = kind }
            return AgentFormView(agent: blank, isNew: true)
        }
        .onAppear {
            if ProcessInfo.processInfo.arguments.contains("-new") { creating = true }
        }
    }
}

/// A name as Contacts sets it: the first words regular, the last bold.
struct NameText: View {
    let agent: Agent
    var body: some View {
        let first = agent.firstWords
        (Text(first.isEmpty ? "" : first + " ") + Text(agent.lastWord).bold())
            .lineLimit(1)
    }
}

/// The A–Z letters down the right edge: tap or drag along them to jump to a section.
struct LetterIndex: View {
    let jump: (String) -> Void
    private let letters = (65...90).map { String(UnicodeScalar($0)!) } + ["#"]
    var body: some View {
        GeometryReader { geo in
            VStack(spacing: 0) {
                ForEach(letters, id: \.self) { letter in
                    Text(letter).font(.system(size: 11, weight: .semibold)).frame(width: 18, height: 15)
                }
            }
            .foregroundStyle(Color.accentColor)
            .frame(maxHeight: .infinity)
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0).onChanged { value in
                let top = (geo.size.height - CGFloat(letters.count) * 15) / 2
                let index = Int((value.location.y - top) / 15)
                if letters.indices.contains(index) { jump(letters[index]) }
            })
        }
        .frame(width: 18)
        .padding(.trailing, 1)
        .accessibilityHidden(true)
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
