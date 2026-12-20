// The first column: the places (story 002). All Items, then each account in use with how many items it holds, as
// Passwords' sidebar lists its categories and Contacts' Lists page lists its lists.
import SwiftUI

struct PlacesView: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var store = store
        List(selection: $store.scope) {
            Section {
                Label { Text("All Items") } icon: { Image(systemName: "key.fill") }
                    .badge(store.phase == .ready ? store.items.count : 0)
                    .tag(Scope.all)
            }
            if store.phase == .ready && !store.accounts.isEmpty {
                Section("Accounts") {
                    ForEach(store.accounts, id: \.name) { account in
                        Label { Text(account.name).lineLimit(1).truncationMode(.middle) } icon: { Image(systemName: "person.crop.circle") }
                            .badge(account.count)
                            .tag(Scope.account(account.name))
                    }
                }
            }
        }
        // A list of places: white rows in rounded groups on the grey ground, on iPhone and in the iPad column alike
        // (STYLE-GUIDE rules 10 and 19).
        .listStyle(.insetGrouped)
        .navigationTitle("Keychain")
        .navigationBarTitleDisplayMode(.inline)
    }
}
