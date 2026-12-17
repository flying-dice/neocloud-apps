import SwiftUI

/// Launch-only labelled demo. Explicit responsive panes (decision 006):
/// ≥ 900 pt Library | Items | Item; 700–899 Items (Library pushed over it) | Item; below 700 one stack.
/// Widths come from the window; the bottom keyboard never changes them.
struct LibraryView: View {
    @Bindable var store: DemoStore
    @State private var adding = false

    enum Route: Hashable { case library, detail }

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width
            // Window height without the keyboard, so the inline/floating choice never jumps while typing.
            let tall = w >= 700 && geo.size.height + geo.safeAreaInsets.bottom > 760
            VStack(spacing: 0) {
                DemoMarker()
                if w >= 900 {
                    HStack(spacing: 0) {
                        NavigationStack { LibraryPane(store: store) }
                            .frame(width: min(300, w * 0.26))
                        Divider()
                        NavigationStack { list(libraryButton: false) }
                            .frame(width: store.items.isEmpty ? nil : min(380, w * 0.34))
                        if !store.items.isEmpty { Divider(); NavigationStack { detailPane(inline: tall) } }
                    }
                } else if w >= 700 {
                    HStack(spacing: 0) {
                        NavigationStack(path: listPath(compact: false)) {
                            list(libraryButton: true).navigationDestination(for: Route.self) { _ in LibraryPane(store: store) }
                        }
                        .frame(width: store.items.isEmpty ? nil : w * 0.44)
                        if !store.items.isEmpty { Divider(); NavigationStack { detailPane(inline: tall) } }
                    }
                } else {
                    NavigationStack(path: listPath(compact: true)) {
                        list(libraryButton: true).navigationDestination(for: Route.self) { r in
                            switch r {
                            case .library: LibraryPane(store: store)
                            case .detail: detailPane(inline: false)
                            }
                        }
                    }
                }
            }
        }
        .background(Color(.systemGroupedBackground))
        .sheet(isPresented: $adding) { AddSheet(store: store) }
        .onChange(of: adding) { _, open in if open { store.clearTransient() } }
    }

    /// The path is derived from model state, so rotation and remounts rebuild the same place.
    private func listPath(compact: Bool) -> Binding<[Route]> {
        Binding {
            if compact, store.selection != nil { return [.detail] }
            return store.libraryOpen ? [.library] : []
        } set: { path in
            store.libraryOpen = path.contains(.library)
            if compact, !path.contains(.detail), store.selection != nil { store.selection = nil }
        }
    }

    @ViewBuilder private func detailPane(inline: Bool) -> some View {
        if let item = store.selected {
            ItemDetail(store: store, item: item, inlineActions: inline).id(item.id)
        } else {
            ContentUnavailableView {
                Label("No Item Selected", systemImage: "key.horizontal")
            } description: {
                Text("Choose an item to see its account.").foregroundStyle(Color(.label))
            }
            .background(Color(.systemGroupedBackground))
            .accessibilityIdentifier("detail.none")
        }
    }

    private func list(libraryButton: Bool) -> some View {
        ItemsPane(store: store, libraryButton: libraryButton) { adding = true }
    }
}

struct ItemsPane: View {
    @Bindable var store: DemoStore
    let libraryButton: Bool
    let add: () -> Void

    var body: some View {
        let rows = store.visible
        List {
            if !rows.isEmpty {
                Section {
                    ForEach(rows) { item in
                        ItemRow(item: item, prefix: store.sharedPrefix(item.account), selected: item.id == store.selection) {
                            store.selection = item.id
                        }
                        .listRowBackground(item.id == store.selection ? Palette.selected : Color(.secondarySystemGroupedBackground))
                    }
                } header: {
                    Text(rows.count == 1 ? "1 item" : "\(rows.count) items")
                        .font(.subheadline.weight(.semibold))
                        .foregroundColor(Color(.label))
                        .textCase(nil)
                        .accessibilityLabel(rows.count == 1
                            ? (store.search.isEmpty ? "1 item" : "1 matching item")
                            : (store.search.isEmpty ? "\(rows.count) items" : "\(rows.count) matching items"))
                        .accessibilityIdentifier("list.count")
                }
            }
        }
        .listStyle(.insetGrouped)
        .listSectionSpacing(.compact)
        .scrollContentBackground(.hidden)
        .background(Color(.systemGroupedBackground))
        .overlay { emptyState(rows.isEmpty) }
        .modifier(SearchWhenItems(store: store))
        .refreshable { await store.refresh() }
        .navigationTitle(store.filterTitle)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if libraryButton {
                ToolbarItem(placement: .topBarLeading) {
                    Button { store.libraryOpen = true } label: { ToolbarLabel(title: "Library", icon: "sidebar.left") }
                        .accessibilityIdentifier("list.library")
                }
            }
            if !store.items.isEmpty {
                ToolbarItemGroup(placement: .topBarTrailing) {
                    Button { Task { await store.refresh() } } label: {
                        ToolbarLabel(title: store.refreshing ? "Refreshing" : "Refresh", icon: "arrow.clockwise")
                    }
                    .disabled(store.refreshing)
                    .accessibilityIdentifier("list.refresh")
                    Button(action: add) { ToolbarLabel(title: "Add Item", icon: "plus") }
                        .accessibilityIdentifier("list.add")
                }
            }
        }
    }

    @ViewBuilder private func emptyState(_ none: Bool) -> some View {
        if store.items.isEmpty {
            ContentUnavailableView {
                Label("No Passwords Yet", systemImage: "key.horizontal")
            } description: {
                Text("Keychain is reachable and holds nothing yet. Items you or an agent add appear here.")
                    .foregroundStyle(Color(.label))
            } actions: {
                Button(action: add) {
                    Label("Add Item", systemImage: "plus")
                        .font(.headline)
                        .foregroundStyle(.white)
                        .frame(minWidth: 160, minHeight: 50)
                        .contentShape(.capsule)
                }
                .buttonStyle(.borderedProminent)
                .buttonBorderShape(.capsule)
                .tint(Palette.action)
                .accessibilityIdentifier("empty.add")
            }
        } else if none {
            ContentUnavailableView.search(text: store.search.trimmingCharacters(in: .whitespaces))
                .accessibilityIdentifier("list.noResults")
        }
    }
}

/// Icon toolbar label with a 44 pt hit area inside the button's own label.
struct ToolbarLabel: View {
    let title: String
    let icon: String
    var body: some View {
        Label(title, systemImage: icon)
            .labelStyle(.iconOnly)
            .frame(minWidth: 44, minHeight: 44)
            .contentShape(.rect)
    }
}

/// Search appears only when there is something to search.
private struct SearchWhenItems: ViewModifier {
    @Bindable var store: DemoStore
    func body(content: Content) -> some View {
        if store.items.isEmpty {
            content
        } else {
            content.searchable(text: $store.search, placement: .navigationBarDrawer(displayMode: .always),
                               prompt: "Service or account")
        }
    }
}

struct LibraryPane: View {
    @Bindable var store: DemoStore
    var body: some View {
        List {
            row("All Items", "key.horizontal", store.items.count, .all, id: "library.all")
            if !store.accounts.isEmpty {
                Section {
                    ForEach(store.accounts, id: \.self) { a in
                        row(a, "person.crop.circle", store.count(a), .account(a), id: "library.account.\(a)")
                    }
                } header: {
                    Text("Accounts").foregroundStyle(Color(.label)).font(.subheadline.weight(.semibold))
                }
            }
        }
        .scrollContentBackground(.hidden)
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Library")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func row(_ title: String, _ icon: String, _ n: Int, _ f: Filter, id: String) -> some View {
        let on = store.filter == f
        return Button {
            store.filter = f
            store.libraryOpen = false
        } label: {
            HStack(spacing: 12) {
                Image(systemName: icon).foregroundStyle(Palette.action).accessibilityHidden(true)
                if case .account = f { AccountText(account: title, sharedPrefix: store.sharedPrefix(title)) }
                else { Text(title).foregroundStyle(Color(.label)) }
                Spacer(minLength: 8)
                Text("\(n)").monospacedDigit().foregroundStyle(Color(.label))
                if on { Image(systemName: "checkmark").foregroundStyle(Color(.label)).fontWeight(.bold) }
            }
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .listRowBackground(on ? Palette.selected : Color(.secondarySystemGroupedBackground))
        .accessibilityLabel(f == .all ? title : "Account \(title)")
        .accessibilityValue(n == 1 ? "1 item" : "\(n) items")
        .accessibilityAddTraits(on ? .isSelected : [])
        .accessibilityIdentifier(id)
    }
}

struct ItemRow: View {
    let item: Item
    let prefix: Int
    let selected: Bool
    let select: () -> Void
    var body: some View {
        Button(action: select) {
            HStack(spacing: 16) {
                ItemArt(item: item)
                VStack(alignment: .leading, spacing: 2) {
                    Text(item.service).font(.body.weight(.semibold)).foregroundStyle(Color(.label))
                    AccountText(account: item.account, sharedPrefix: prefix).font(.subheadline)
                }
                Spacer(minLength: 0)
            }
            .padding(.vertical, 4)
            .frame(maxWidth: .infinity, minHeight: 52, alignment: .leading)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(item.label)
        .accessibilityAddTraits(selected ? [.isButton, .isSelected] : .isButton)
        .accessibilityIdentifier("row.\(item.service).\(item.account)")
    }
}

/// Short, unobtrusive marker; collapses to "Demo" at accessibility sizes.
struct DemoMarker: View {
    @Environment(\.dynamicTypeSize) private var size
    var body: some View {
        Text(size.isAccessibilitySize ? "Demo" : "Demo · invented items")
            .font(.caption.weight(.semibold))
            .foregroundStyle(.white)
            .padding(.horizontal, 10).padding(.vertical, 3)
            .background(Color(red: 0.30, green: 0.18, blue: 0.55), in: .capsule)
            .padding(.vertical, 2)
            .frame(maxWidth: .infinity)
            .accessibilityLabel("Demo with invented items. Nothing is stored.")
            .accessibilityIdentifier("demo.banner")
    }
}
