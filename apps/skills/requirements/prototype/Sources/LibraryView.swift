// The Library: where the list looks. All Skills, then each tag in use with how many skills carry it, as iOS 18 Files'
// Browse page lists its Locations and then its Tags (proven on the iOS 18.6 simulator).
import SwiftUI

struct LibraryView: View {
    @Environment(Store.self) private var store
    /// iPhone (one column): the Library is a page in the stack and its rows step into a list. iPad: the places column.
    var compact: Bool
    /// iPhone: show the chosen place's list (also when it is the place already chosen).
    var open: () -> Void = {}

    var body: some View {
        Group {
            if compact {
                // The phone's form (STYLE-GUIDE rule 11, as Assistants' Lists): symbol, name, grey count, chevron, and no
                // row left selected, since the list it opens covers the Library.
                List { rows }
            } else {
                // The iPad places column: the open place highlighted, no chevron (rule 19).
                List(selection: Binding(get: { store.place }, set: { if let place = $0 { store.choose(place) } })) { rows }
            }
        }
        // A list of places: white rows in rounded groups on the grey ground, on iPhone and in the iPad sidebar alike
        // (STYLE-GUIDE rules 10 and 19).
        .listStyle(.insetGrouped)
        .navigationTitle("Library")
        .navigationBarTitleDisplayMode(.inline)
    }

    @ViewBuilder private var rows: some View {
        Section {
            row(.all, title: "All Skills", symbol: "book", count: store.failed ? 0 : store.count(.all))
        }
        // The Tags group shows only while a skill carries a tag.
        if !store.failed && !store.tags.isEmpty {
            Section("Tags") {
                ForEach(store.tags, id: \.tag) { entry in
                    row(.tag(entry.tag), title: entry.tag, symbol: "tag", count: entry.count)
                }
            }
        }
    }

    @ViewBuilder private func row(_ place: Place, title: String, symbol: String, count: Int) -> some View {
        if compact {
            Button { store.choose(place); open() } label: {
                // A button's label takes its tint, so the colours are the system's named ones: a blue symbol, the name
                // in the label colour, the count and chevron in grey.
                HStack(spacing: 12) {
                    Label { Text(title).lineLimit(1).foregroundStyle(Color(.label)) } icon: {
                        Image(systemName: symbol).foregroundStyle(Color.accentColor)
                    }
                    Spacer()
                    Text("\(count)").foregroundStyle(Color(.secondaryLabel))
                    Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(Color(.tertiaryLabel))
                        .accessibilityHidden(true)
                }
                .contentShape(Rectangle())
            }
        } else {
            Label { Text(title).lineLimit(1) } icon: { Image(systemName: symbol) }
                .badge(count)
                .tag(place)
        }
    }
}
