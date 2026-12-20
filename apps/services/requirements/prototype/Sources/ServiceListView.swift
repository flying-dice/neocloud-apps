// The list: the services the filter and search leave, in natural name order, each with its state in words and the
// manager's detail, then how many are running.
import SwiftUI

struct ServiceListView: View {
    @Environment(Store.self) private var store
    let add: (() -> Void)?
    /// The window shows the service beside the list (iPad): Add then sits top right of the service's panel (rule 20).
    var wide = false

    var body: some View {
        let services = store.phase == .ready ? store.visible : []
        List(selection: Binding(get: { store.selection }, set: { store.choose($0) })) {
            // A failed refresh keeps the last readings, and says how old they are (stories/011).
            if let since = store.staleSince, store.phase == .ready {
                Label {
                    Text("Not updated since \(since.formatted(date: .omitted, time: .shortened)). The machine didn’t answer; Services keeps trying.")
                } icon: { Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(.orange) }
                .font(.footnote).foregroundStyle(.secondary)
                .listRowSeparator(.hidden)
            }
            ForEach(services) { service in
                ServiceRow(service: service, work: store.work[service.label], chevron: !wide).tag(service.label)
                    // The list starts under the search field with no line above its first row.
                    .listRowSeparator(service.id == services.first?.id ? .hidden : .automatic, edges: .top)
            }
            // How many are running, at the end of the list, as Files and Notes count what a list holds.
            if !services.isEmpty {
                Text(store.summary)
                    .font(.footnote).foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity)
                    .listRowSeparator(.hidden, edges: .bottom)
                    .selectionDisabled()
            }
        }
        // A list of things, not places: plain, edge to edge, as Mail's messages and Chats' list (rule 10).
        .listStyle(.plain)
        .overlay { emptyPage(services) }
        // The house search: on the page under the bar, not in the bar's drawer (rule 3).
        .safeAreaInset(edge: .top, spacing: 0) {
            PageSearchBar(text: Binding(get: { store.query }, set: { store.search($0) }))
                .padding(.horizontal, 8).background(Color(.systemBackground))
        }
        .navigationTitle(store.filter.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if !wide {
                ToolbarItem(placement: .primaryAction) {
                    Button { add?() } label: { Label("New Service", systemImage: "plus") }.disabled(add == nil)
                }
            }
        }
    }

    /// What the list says when it has nothing to show, and why (stories/012).
    @ViewBuilder private func emptyPage(_ services: [Service]) -> some View {
        if store.phase == .loading {
            ContentUnavailableView {
                ProgressView().controlSize(.large)
            } description: { Text("Asking the service manager…") }
        } else if store.phase == .failed {
            ContentUnavailableView {
                Label("Services Didn’t Load", systemImage: "exclamationmark.triangle")
            } description: {
                Text("The machine didn’t answer. Check that it’s connected, then try again.")
            } actions: {
                Button("Try Again") { store.services = sample; store.phase = .ready }.buttonStyle(.bordered)
            }
        } else if !store.manager.available {
            // An answer, not an error: there is nothing to retry.
            ContentUnavailableView("No Service Manager", systemImage: "server.rack", description: Text(store.manager.problem))
        } else if store.services.isEmpty {
            ContentUnavailableView {
                Label("No Services", systemImage: "server.rack")
            } description: { Text(Filter.all.nothing) } actions: {
                if let add { Button("Add Service…", action: add).buttonStyle(.bordered) }
            }
        } else if services.isEmpty {
            if store.searching { ContentUnavailableView.search(text: store.query.trimmingCharacters(in: .whitespaces)) }
            else { ContentUnavailableView(store.filter.emptyTitle, systemImage: store.filter.symbol, description: Text(store.filter.nothing)) }
        }
    }
}

/// A service as an item (rule 11): its state's tile, its name, then in grey its state in words with the manager's
/// detail, and the start of its description.
struct ServiceRow: View {
    let service: Service
    let work: Work?
    var chevron = true

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            // While the operating system works, the tile turns into a spinner and the state reads what is happening.
            Group {
                if work != nil { ProgressView().frame(width: 30, height: 30) } else { StateTile(state: service.state) }
            }
            .padding(.top, 2)
            VStack(alignment: .leading, spacing: 2) {
                HStack(alignment: .firstTextBaseline) {
                    Text(service.label).font(.headline).lineLimit(1)
                    Spacer(minLength: 8)
                    if chevron { Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary) }
                }
                Text(stateLine).font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
                if let text = service.description.value, !text.isEmpty {
                    Text(text).font(.subheadline).foregroundStyle(.secondary).lineLimit(2)
                }
            }
        }
        .padding(.vertical, 2)
        // The divider starts where the names do: past the 30 pt tile and its 12 pt gap.
        .alignmentGuide(.listRowSeparatorLeading) { _ in 42 }
    }

    private var stateLine: String {
        if let work { return work.rawValue + " Waiting for the operating system" }
        return service.detail.isEmpty ? service.state.word : service.state.word + " · " + service.detail
    }
}

/// The house search field (STYLE-GUIDE rule 3): on the page's ground under the bar, 10 pt below its edge. A UIKit search
/// bar, so the spec records a search field as the web's is; its trailing button is dictation, as Settings' search.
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
