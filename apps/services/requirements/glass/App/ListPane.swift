import SwiftUI

/// State word beside a glyph tile: ink fill, glyph in the page background colour (contrasts in both appearances).
struct StateBadge: View {
    let state: ServiceState
    var body: some View {
        HStack(spacing: 6) {
            Image(systemName: state.glyph)
                .font(.caption2.weight(.heavy)).foregroundStyle(Color(.systemBackground))
                .frame(width: 18, height: 18)
                .background(state.ink, in: RoundedRectangle(cornerRadius: 5))
            Text(state.word).font(.subheadline.weight(.semibold)).foregroundStyle(state.ink)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(state.word)
    }
}

struct ServiceRow: View {
    let service: Service
    let selected: Bool
    let pinnedOutside: Bool
    @Environment(\.dynamicTypeSize) private var typeSize
    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            if !typeSize.isAccessibilitySize {   // AX sizes: full-width text, no leading icon
                Image(systemName: service.symbol).font(.body).foregroundStyle(Color(uiColor: .label))
                    .frame(width: 34, height: 34)
                    .background(Color(.tertiarySystemFill), in: RoundedRectangle(cornerRadius: 8))
                    .accessibilityHidden(true)
            }
            VStack(alignment: .leading, spacing: 3) {
                if typeSize.isAccessibilitySize {
                    Text(service.name).font(.headline)
                        .fixedSize(horizontal: false, vertical: true)   // wraps fully, never truncates
                    StateBadge(state: service.state)
                } else {
                    ViewThatFits(in: .horizontal) {
                        HStack(alignment: .firstTextBaseline) {
                            Text(service.name).font(.headline).lineLimit(2)
                            Spacer(minLength: 8)
                            StateBadge(state: service.state)
                        }
                        VStack(alignment: .leading, spacing: 3) {   // narrow widths: badge under the name
                            Text(service.name).font(.headline)
                            StateBadge(state: service.state)
                        }
                    }
                }
                Text(service.summary ?? "Description not available").font(.subheadline)
                    .foregroundStyle(service.summary == nil ? Ink.meta : Color(uiColor: .label))
                Text(service.reason).font(.footnote)
                    .foregroundStyle(service.state.alerting ? service.state.ink : Ink.meta)
                Text(service.auto.map { $0 ? "Starts automatically" : "Starts manually" } ?? "Start mode not available")
                    .font(.footnote).foregroundStyle(Ink.meta)
                if pinnedOutside {
                    Label("Shown because it is open", systemImage: "pin").font(.footnote)
                        .foregroundStyle(Ink.meta)
                }
            }
        }
        .padding(.vertical, 10).padding(.horizontal, 12)
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
        .background(selected ? Ink.selection : Color(.secondarySystemGroupedBackground))
        .overlay(alignment: .leading) {
            if selected { Rectangle().fill(Color.accentColor).frame(width: 4) }
        }
        .contentShape(Rectangle())
    }
}

struct StaleNotice: View {
    @EnvironmentObject var store: Store
    var body: some View {
        if let r = store.staleReason {
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .center, spacing: 10) { text(r); Spacer(minLength: 4); RetryButton() }
                VStack(alignment: .leading, spacing: 8) { text(r); RetryButton() }
            }
            .padding(12)
            .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 12))
            .accessibilityElement(children: .contain)
            .accessibilityIdentifier("notice.stale")
        }
    }
    private func text(_ r: String) -> some View {
        HStack(alignment: .top, spacing: 8) {
            Image(systemName: "clock.badge.exclamationmark").foregroundStyle(ServiceState.unknown.ink)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text("Showing the last good reading").font(.subheadline.weight(.semibold))
                Text(r).font(.footnote).foregroundStyle(Ink.meta)
            }
        }
    }
}

struct ListPane: View {
    @EnvironmentObject var store: Store
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let showsFiltersButton: Bool
    var searchFocused: FocusState<Bool>.Binding

    var body: some View {
        list
            .background(Color(.systemGroupedBackground))
            .navigationTitle(store.filter.title)
            .navigationBarTitleDisplayMode(store.compact ? .large : .inline)
            .toolbar {
                if showsFiltersButton {
                    ToolbarItem(placement: .topBarLeading) {
                        Button { withAnimation(reduceMotion ? nil : .default) { store.filtersOpen = true } } label: {
                            Label("Filters", systemImage: "line.3.horizontal.decrease")
                        }
                        .accessibilityIdentifier("filters.button")
                    }
                }
            }
            .safeAreaInset(edge: .bottom) { floatingBar }
            .onAppear { if store.searchActive { searchFocused.wrappedValue = true } }
    }

    private var list: some View {
        let rows = store.visible
        return ScrollView {
            VStack(alignment: .leading, spacing: 8) {
                StaleNotice()
                Text(store.summary).font(.subheadline).foregroundStyle(Ink.meta)
                    .padding(.horizontal, 4)
                    .accessibilityIdentifier("list.count")
                if store.services.isEmpty {
                    ContentUnavailableView("No Services", systemImage: "square.stack.3d.up.slash",
                                           description: Text("The service manager reports no approved services."))
                        .accessibilityIdentifier("state.empty")
                } else if rows.isEmpty {
                    ContentUnavailableView {
                        Label(store.query.isEmpty ? "No Services Here" : "No Results", systemImage: "line.3.horizontal.decrease.circle")
                    } description: {
                        Text(store.query.isEmpty ? "No service is in this state right now." : "No service here matches “\(store.query)”.")
                    } actions: {
                        Button { store.query = ""; store.choose(.all) } label: {
                            Text("Show All Services").frame(minHeight: 44).contentShape(Rectangle())
                        }
                        .accessibilityIdentifier("state.showAll")
                    }
                    .accessibilityIdentifier("state.emptyFilter")
                } else {
                    VStack(spacing: 0) {
                        ForEach(rows) { s in
                            Button { open(s) } label: {
                                ServiceRow(service: s, selected: s.id == store.selectedID,
                                           pinnedOutside: s.id == store.pinned && !store.filter.matches(s))
                            }
                            .buttonStyle(.plain)
                            .accessibilityIdentifier("service.row.\(s.name)")
                            .accessibilityLabel("\(s.name), \(s.state.word), \(s.summary ?? "description not available")")
                            .accessibilityValue(s.reason)
                            .accessibilityAddTraits(s.id == store.selectedID ? .isSelected : [])
                            if s.id != rows.last?.id { Divider().padding(.leading, 58) }
                        }
                    }
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }
            }
            .padding(.horizontal, 16).padding(.top, 8).padding(.bottom, 12)
        }
        .scrollDismissesKeyboard(.interactively)
    }

    private func open(_ s: Service) {
        searchFocused.wrappedValue = false
        store.searchActive = false
        store.select(s.id)
        if store.compact { store.path = [.list, .detail] }
    }

    /// The one Liquid Glass layer: content-sized, floating over solid rows, flat controls inside.
    private var floatingBar: some View {
        HStack(spacing: 0) {
            HStack(spacing: 6) {
                Image(systemName: "magnifyingglass").foregroundStyle(Ink.meta)
                    .dynamicTypeSize(...DynamicTypeSize.xxxLarge)   // decorative glyph capped; field text stays dynamic
                    .accessibilityHidden(true)
                TextField("Find a service", text: $store.query)
                    .focused(searchFocused).submitLabel(.search)
                    .onSubmit { store.searchActive = false }
                    .accessibilityIdentifier("search.field")
            }
            .padding(.leading, 14)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .contentShape(Rectangle())
            .onTapGesture { searchFocused.wrappedValue = true }
            if !store.query.isEmpty {
                Button { store.query = "" } label: {
                    Image(systemName: "xmark.circle.fill").font(.body)
                        .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
                        .frame(width: 44, height: 44).contentShape(Rectangle())
                }
                .buttonStyle(.plain).foregroundStyle(Ink.meta)
                .accessibilityLabel("Clear search").accessibilityIdentifier("search.clear")
            }
            RefreshButton(id: "refresh.button")
        }
        .padding(2)
        .glassEffect(.regular.interactive(), in: Capsule())
        .padding(.horizontal, 16).padding(.bottom, 8)
    }
}

/// Manual refresh. Silent polling never spins it; a running poll never swallows the tap.
struct RefreshButton: View {
    @EnvironmentObject var store: Store
    let id: String
    var body: some View {
        Button { store.refresh(manual: true) } label: {
            ZStack {
                if store.manualRefreshing { ProgressView() } else { Image(systemName: "arrow.clockwise").font(.body.weight(.semibold)) }
            }
            .dynamicTypeSize(...DynamicTypeSize.xxxLarge)   // glyph and spinner fit the 44 pt label
            .frame(width: 44, height: 44).contentShape(Rectangle())
        }
        .buttonStyle(.plain).foregroundStyle(Color.accentColor)
        .disabled(store.manualRefreshing)
        .accessibilityLabel(store.manualRefreshing ? "Refreshing" : "Refresh")
        .accessibilityIdentifier(id)
    }
}
