// The first column: the places (story 002). All Items, then each account in use with how many items it holds, as
// Passwords' sidebar lists its categories and Contacts' Lists page lists its lists.
import SwiftUI

struct PlacesView: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var store = store
        List(selection: $store.scope) {
            Section {
                row(.all, name: "All Items", symbol: "key.fill", count: store.phase == .ready ? store.items.count : nil)
            }
            if store.phase == .ready && !store.accounts.isEmpty {
                Section("Accounts") {
                    ForEach(store.accounts, id: \.name) { account in
                        row(.account(account.name), name: account.name, symbol: "person.crop.circle", count: account.count)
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

    /// A place's row (STYLE-GUIDE rule 11, Patterns/Lists): its symbol, its name, a count in grey and a chevron, as
    /// Assistants' Lists and Contacts' Lists draw theirs. Drawn by hand, not as a Label with a badge: the sidebar style
    /// enlarges a Label's icon past Contacts' body-sized ones, and a badge has no chevron after it.
    private func row(_ scope: Scope, name: String, symbol: String, count: Int?) -> some View {
        HStack(spacing: 12) {
            Image(systemName: symbol).font(.system(size: 17)).foregroundStyle(Color.accentColor)
                .frame(width: 34)
                .accessibilityHidden(true)
            // A long account name is shortened in its middle, where it differs least.
            Text(name).lineLimit(1).truncationMode(.middle)
            Spacer(minLength: 4)
            if let count { Text("\(count)").foregroundStyle(.secondary) }
            Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                .accessibilityHidden(true)
        }
        .tag(scope)
    }
}
