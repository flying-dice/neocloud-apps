// The Library: where the list looks. All Skills, then each tag in use with how many skills carry it, as iOS 18 Files'
// Browse page lists its Locations and then its Tags (proven on the iOS 18.6 simulator).
import SwiftUI

struct LibraryView: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var store = store
        List(selection: Binding(get: { store.place }, set: { if let place = $0 { store.choose(place) } })) {
            Section {
                Label { Text("All Skills") } icon: { Image(systemName: "book") }
                    .badge(store.failed ? 0 : store.count(.all))
                    .tag(Place.all)
            }
            // The Tags group shows only while a skill carries a tag.
            if !store.failed && !store.tags.isEmpty {
                Section("Tags") {
                    ForEach(store.tags, id: \.tag) { entry in
                        Label { Text(entry.tag).lineLimit(1) } icon: { Image(systemName: "tag") }
                            .badge(entry.count)
                            .tag(Place.tag(entry.tag))
                    }
                }
            }
        }
        // A list of places: white rows in rounded groups on the grey ground, on iPhone and in the iPad sidebar alike
        // (STYLE-GUIDE rules 10 and 19).
        .listStyle(.insetGrouped)
        .navigationTitle("Library")
        .navigationBarTitleDisplayMode(.inline)
    }
}
