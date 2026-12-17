import SwiftUI

enum ListMode { case phone, column }

struct SitesList: View {
    let mode: ListMode
    var showsStatus = true
    @Environment(Store.self) private var store

    var body: some View {
        content
            .navigationTitle("Sites")
            .navigationBarTitleDisplayMode(mode == .column ? .inline : .large)
            .safeAreaInset(edge: .top, spacing: 0) {
                if mode == .column && store.provider == .alpha && store.phase == .ready { ColumnSearchField() }
            }
            .safeAreaInset(edge: .bottom) {
                if mode == .phone && (store.canAdd || (!store.sites.isEmpty && store.phase == .ready)) {
                    HStack { Spacer(minLength: 0); FloatingActions(showsSearch: mode == .phone && !store.sites.isEmpty) }
                        .padding(.horizontal, 16).padding(.bottom, 8)
                }
            }
            .refreshable { await store.refreshNow() }
    }

    @ViewBuilder private var content: some View {
        if store.phase == .loading {
            List { ForEach(0..<3, id: \.self) { _ in SiteRow(site: Store.atlas) } }
                .redacted(reason: .placeholder)
                .accessibilityLabel("Loading sites")
                .accessibilityIdentifier("sites.loading")
        } else if case .failed(let message) = store.phase {
            ContentUnavailableView {
                Label("Couldn't Load Sites", systemImage: "exclamationmark.triangle")
            } description: { Text(message) } actions: {
                Button { store.refresh() } label: {
                    Text("Try Again").frame(minWidth: 88, minHeight: 44).contentShape(Rectangle())
                }
                .buttonStyle(.borderedProminent)
                .disabled(store.isRefreshing)
                .accessibilityIdentifier("sites.tryAgain")
            }
        } else if store.provider == .stock {
            ContentUnavailableView {
                Label("Hosting Unavailable", systemImage: "xmark.octagon")
            } description: {
                Text("This node has no Pages provider, so it can't publish folders. Settings explains what each provider supports.")
            }
            .accessibilityIdentifier("sites.unavailable")
        } else {
            list
        }
    }

    private var list: some View {
        Group {
            if mode == .column {
                List { sections }.listStyle(.plain)
                    .contentMargins(.bottom, store.canAdd ? 72 : 0, for: .scrollContent)
            } else {
                List { sections }.listStyle(.insetGrouped)
            }
        }
        .accessibilityIdentifier("sites.list")
        .overlay {
            if store.isReadOnly || store.isRefreshing { EmptyView() } else if store.sites.isEmpty {
                ContentUnavailableView("No Sites Published", systemImage: "globe",
                    description: Text("Add a folder with its own port. It opens on the node's loopback address."))
                    .accessibilityIdentifier("sites.empty")
            } else if store.filtered.isEmpty && !store.query.isEmpty {
                ContentUnavailableView.search(text: store.query)
            }
        }
    }

    @ViewBuilder private var sections: some View {
        if showsStatus && mode == .column {
            Section { StatusCard() }.listRowSeparator(.hidden)
        }
        if store.isRefreshing || store.refreshError != nil || store.isStale {
            Section { RefreshBanner() }
        }
        Section {
            ForEach(store.filtered) { site in
                if mode == .phone {
                    NavigationLink(value: Route.site(site.id)) { SiteRow(site: site) }
                        .accessibilityIdentifier("site.row.\(site.name)")
                } else {
                    // A system selection can turn blue and hide the address tint.
                    let selected = store.selection == site.id
                    Button { store.selection = site.id } label: {
                        SiteRow(site: site, selected: selected)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .listRowBackground(selected ? Color.accentColor.opacity(0.13) : Color.clear)
                    .accessibilityAddTraits(selected ? .isSelected : [])
                    .accessibilityIdentifier("site.row.\(site.name)")
                }
            }
        } header: {
            if !store.sites.isEmpty {
                Text(store.query.isEmpty ? store.countText : "\(store.filtered.count) of \(store.countText)")
                    .accessibilityIdentifier("sites.count")
            }
        }
    }
}

/// iPad: a persistent standard field inside the column, on a plain fill.
struct ColumnSearchField: View {
    @Environment(Store.self) private var store
    @FocusState private var focused: Bool
    var body: some View {
        @Bindable var store = store
        HStack(spacing: 6) {
            Image(systemName: "magnifyingglass").foregroundStyle(.secondary).accessibilityHidden(true)
            TextField("Search Sites", text: $store.query)
                .focused($focused)
                .textInputAutocapitalization(.never).autocorrectionDisabled()
                .frame(minHeight: 44)
                .accessibilityIdentifier("sites.search")
            if !store.query.isEmpty {
                Button { store.query = "" } label: {
                    Image(systemName: "xmark.circle.fill").foregroundStyle(.secondary)
                        .frame(width: 44, height: 44).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Clear Search")
                .accessibilityIdentifier("sites.searchClose")
            }
        }
        .padding(.leading, 10)
        .background(Color(.tertiarySystemFill), in: .rect(cornerRadius: 10))
        .padding(.horizontal, 12).padding(.vertical, 6)
        .background(Color(.systemBackground))
        .onChange(of: store.query) { _, q in if q.count > 200 { store.query = String(q.prefix(200)) } }
        .onChange(of: store.searchRequest, initial: true) {
            if store.searchRequest { focused = true; store.searchRequest = false }
        }
    }
}
