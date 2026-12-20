// The places, as Files' Browse: All Containers, then each Compose stack, then Docker's images, volumes and networks and
// the app's recipes (decision 002). The ⋯ menu holds Connect to Docker, as Browse's holds Connect to Server
// (decision 001); the foot of the page names the Docker in use (story 018).
import SwiftUI

struct PlacesView: View {
    @Environment(Store.self) private var store
    @Binding var sheet: SheetRoute?

    var body: some View {
        @Bindable var store = store
        List(selection: $store.place) {
            Section { row(.all) }
            if !store.stacks.isEmpty {
                Section("Stacks") { ForEach(store.stacks, id: \.self) { row(.stack($0)) } }
            }
            Section {
                row(.images)
                row(.volumes)
                row(.networks)
                row(.recipes)
            } header: {
                Text("Resources")
            } footer: {
                // The Docker in use, and what of it this node shares when that is less than all (story 025).
                Text(["Docker \(store.version) on \(store.dockerName)",
                      store.notShared([.control, .logs, .change, .images, .volumes, .networks, .build]).map { $0 + " Its operator decides what it shares." }]
                    .compactMap { $0 }.joined(separator: "\n\n"))
            }
        }
        // A list of places: white rows in rounded groups on the grey ground (STYLE-GUIDE rule 10), on iPhone and in the
        // iPad's first column alike.
        .listStyle(.insetGrouped)
        .scrollBounceBehavior(.basedOnSize)
        .navigationTitle("Docker")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Menu {
                    Button { sheet = .connect } label: { Label("Connect to Docker…", systemImage: "server.rack") }
                } label: { Label("More", systemImage: "ellipsis.circle") }
            }
        }
    }

    /// A place's row (rule 11): its symbol, its name, a count in grey and a chevron. Drawn by hand, not as a Label: the
    /// sidebar style enlarges a Label's icon past Files' body-sized ones.
    private func row(_ place: Place) -> some View {
        HStack(spacing: 12) {
            Image(systemName: place.symbol).font(.system(size: 17)).foregroundStyle(Color.accentColor).frame(width: 28)
            Text(place.title).lineLimit(1)
            Spacer()
            // A place this node's Docker doesn't share says so in place of its count (story 025), as Settings says "Off".
            Text(store.shares(place) ? "\(store.count(place))" : "Not Shared").foregroundStyle(.secondary)
            Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
        }
        .tag(place)
        .accessibilityElement(children: .combine)
    }
}
