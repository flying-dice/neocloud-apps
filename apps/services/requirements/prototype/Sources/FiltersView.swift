// The first column: the services by state, as Mail's mailboxes or Notes' folders, in three groups (everything; by
// state; by how it starts), each with its symbol and how many it holds.
import SwiftUI

struct FiltersView: View {
    @Environment(Store.self) private var store

    var body: some View {
        List(selection: Binding(get: { store.filter }, set: { if let f = $0 { store.choose(filter: f) } })) {
            ForEach(0..<3) { group in
                Section {
                    ForEach(Filter.allCases.filter { $0.group == group }) { filter in
                        Label { Text(filter.title) } icon: { Image(systemName: filter.symbol) }
                            .badge(store.phase == .ready ? store.count(filter) : 0)
                            .tag(filter)
                    }
                }
            }
        }
        // A list of places: white rows in rounded groups on the grey ground, on iPhone and in the iPad's first column
        // alike (rule 10, rule 19).
        .listStyle(.insetGrouped)
        .navigationTitle("Filters")
        .navigationBarTitleDisplayMode(.inline)
    }
}

extension Filter {
    /// The title of a filter with nothing in it.
    var emptyTitle: String { self == .auto ? "None Start Automatically" : self == .all ? "No Services" : "No \(title) Services" }
    var symbol: String {
        switch self {
        case .all: "server.rack"
        case .running: "play.fill"
        case .stopped: "square.fill"
        case .failed: "exclamationmark.triangle"
        case .auto: "bolt.fill"
        }
    }
}
