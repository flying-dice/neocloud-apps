// The first column, as Assistants' Lists and Chats' Filters: the sites by state, each with its symbol and how many it
// holds, then the server's own pages. White rows in rounded groups on the grey ground (STYLE-GUIDE rule 10).
import SwiftUI

struct PlacesView: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var store = store
        List(selection: $store.place) {
            Section {
                ForEach([Place.all, .on, .off, .missing]) { place in
                    row(place, count: store.load == .ready ? store.sites(in: place).count : nil)
                }
            }
            Section {
                row(.log, count: nil)
                row(.settings, count: nil)
            } header: {
                Text("Server")
            } footer: {
                // Which Docker the server runs on, readable from the places (story 001).
                Text("The server runs on \(store.local ? "this machine’s Docker" : store.dockerLabel.replacingOccurrences(of: "Docker at ", with: "the Docker at "))." )
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Pages")
        .navigationBarTitleDisplayMode(.inline)
    }

    /// Drawn by hand, as Assistants' Lists: a Label's icon grows past body size in the sidebar.
    private func row(_ place: Place, count: Int?) -> some View {
        HStack(spacing: 12) {
            Image(systemName: place.symbol).font(.system(size: 17)).foregroundStyle(Color.accentColor).frame(width: 28)
            Text(place.title)
            Spacer()
            if let count { Text("\(count)").foregroundStyle(.secondary) }
            Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
        }
        .tag(place)
    }
}
