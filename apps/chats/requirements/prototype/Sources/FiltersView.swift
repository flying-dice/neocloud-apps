// The first column, as Messages' filters page: the chats by state in three groups, each with its symbol and how many
// it holds.
import SwiftUI

struct FiltersView: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var store = store
        List(selection: $store.filter) {
            ForEach(0..<3) { group in
                Section {
                    ForEach(Filter.allCases.filter { $0.group == group }) { filter in
                        Label { Text(filter.title) } icon: { Image(systemName: filter.symbol) }
                            .badge(store.chats(in: filter).count)
                            .tag(filter)
                    }
                }
            }
        }
        // A list of places: white rows in rounded groups on the grey ground, with a line between rows, on iPhone and in
        // the iPad sidebar alike (STYLE-GUIDE rule 10).
        .listStyle(.insetGrouped)
        .navigationTitle("Filters")
        .navigationBarTitleDisplayMode(.inline)
    }
}
