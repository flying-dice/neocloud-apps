// Names: every name the server answers for, one row per name and address, as Contacts lists people: a plain list
// under the page's search field, each row its name over its address in grey, the count at the foot of the list.
import SwiftUI

struct NamesView: View {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav
    /// The window shows the open name beside the list (an iPad): New Name then sits top right of that panel, not here
    /// (STYLE-GUIDE rule 20), and rows carry no chevron.
    let wide: Bool

    var body: some View {
        @Bindable var store = store
        let shown = store.loadFailed ? [] : store.shown
        List(selection: selection) {
            // The server's problem where the person is (story 006): the DNS page's own words, at the top of the list,
            // as iOS 18 Settings puts what needs attention at the top of its list. It opens the DNS page. Proposed to
            // the product owner (decision 006); shown only while the server is wanted on and not answering, and not
            // while the iPad's places column, which says it, is out beside the list.
            if let problem = store.problem, !store.loadFailed, !(wide && nav.placesShown) {
                Button { if wide { nav.placesShown = true } else { nav.path = [] } } label: {
                    ProblemRow(problem: problem, chevron: true)
                }
                .buttonStyle(.plain)
                .selectionDisabled()
                .accessibilityHint("Opens DNS")
            }
            ForEach(shown) { record in
                NameRow(record: record, chevron: !wide).tag(record.id)
                    .swipeActions {
                        Button("Delete", role: .destructive) { deleting = record }
                    }
            }
            if !shown.isEmpty {
                // The count, as Contacts gives its own at the foot of the list: what is shown, counted (stories 003, 014).
                Text(Rules.count(shown))
                    .font(.subheadline).foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity)
                    .listRowSeparator(.hidden, edges: .bottom)
                    .selectionDisabled()
            }
        }
        .listStyle(.plain)
        .overlay {
            if store.loadFailed {
                ContentUnavailableView {
                    Label("Names Didn’t Load", systemImage: "exclamationmark.triangle")
                } description: {
                    Text("The node didn’t answer. Check your connection, then try again.")
                } actions: {
                    Button("Try Again") { store.loadFailed = false }.buttonStyle(.bordered)
                }
            } else if shown.isEmpty {
                if store.query.isEmpty {
                    ContentUnavailableView {
                        Label("No Names", systemImage: "globe")
                    } description: {
                        Text("A name lets your other machines reach a machine by name, like nas.home, instead of by its address.")
                    } actions: {
                        Button("Add Name") { nav.draft = NameDraft(); nav.adding = true }.buttonStyle(.bordered)
                    }
                } else {
                    ContentUnavailableView.search(text: store.query)
                }
            }
        }
        // The house search: on the page under the bar (PageSearchBar), not in the bar's drawer.
        .safeAreaInset(edge: .top, spacing: 0) {
            if !store.loadFailed {
                PageSearchBar(text: $store.query).padding(.horizontal, 8).background(Color(.systemBackground))
            }
        }
        .navigationTitle("Names")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if !wide {
                ToolbarItem(placement: .primaryAction) {
                    Button { nav.draft = NameDraft(); nav.adding = true } label: { Image(systemName: "plus") }
                        .accessibilityLabel("New Name")
                }
            }
        }
        // A swipe's Delete asks first, as the detail's does (decision 001).
        .modifier(DeleteConfirmation(record: deleting, isPresented: Binding(get: { deleting != nil }, set: { if !$0 { deleting = nil } })))
    }

    @State private var deleting: DnsRecord?

    private var selection: Binding<Int?> {
        Binding(get: { if case .name(let id) = nav.open, wide { id } else { nil } },
                set: { if let id = $0 { nav.choose(id) } })
    }
}

/// A name's row: its name over its address in grey, and the names under it when it answers for them (rule 11).
struct NameRow: View {
    let record: DnsRecord
    var chevron = true
    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(record.name).lineLimit(1)
                Text(record.subtitle).font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer(minLength: 8)
            if chevron {
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
            }
        }
        .padding(.vertical, 2)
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
        bar.autocapitalizationType = .none
        bar.autocorrectionType = .no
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
