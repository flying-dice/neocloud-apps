import SwiftUI

/// Contacts' Lists, as one list: all agents, then one row per kind (Remote, Container, Program).
struct ListsView: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var store = store
        List(selection: $store.scope) {
            Section {
                row(.all, symbol: "person.3")
                ForEach(AgentKind.allCases) { kind in row(.kind(kind), symbol: kind.symbol) }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Lists")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func row(_ scope: Scope, symbol: String) -> some View {
        // Drawn by hand, not as a Label: the sidebar style enlarges a Label's icon past Contacts' body-sized ones.
        HStack(spacing: 12) {
            Image(systemName: symbol).font(.system(size: 17)).foregroundStyle(Color.accentColor)
                .frame(width: 34)
            Text(scope.title)
            Spacer()
            Text("\(store.agents(in: scope).count)").foregroundStyle(.secondary)
            Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
        }
        .tag(scope)
    }
}
