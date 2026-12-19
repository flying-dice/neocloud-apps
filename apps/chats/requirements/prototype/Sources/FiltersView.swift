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
        .navigationTitle("Filters")
        .navigationBarTitleDisplayMode(.inline)
    }
}
