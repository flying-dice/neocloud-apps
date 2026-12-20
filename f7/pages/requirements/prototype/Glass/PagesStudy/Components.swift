import SwiftUI

/// Hosting status on a solid surface: symbol, words and tint together, never colour alone.
struct StatusCard: View {
    @Environment(Store.self) private var store

    private var state: (symbol: String, title: String, detail: String, tint: Color) {
        if store.phase == .loading { return ("hourglass", "Checking hosting", "Asking this node's provider.", .secondary) }
        if store.provider == .stock {
            return ("xmark.octagon", "Hosting unavailable", "This node has no Pages provider, so no folders are published.", .secondary)
        }
        if store.isRefreshing { return ("arrow.clockwise", "Refreshing", "Checking what the node serves.", .blue) }
        if store.phase != .ready || store.isStale { return ("clock", "Status unknown", "Open Sites to check this node.", .orange) }
        if store.refreshError != nil {
            return ("exclamationmark.triangle.fill", "Status unknown", "The last refresh failed. The list may be out of date.", .orange)
        }
        let n = store.sites.count
        return ("checkmark.circle.fill", "Hosting available",
                n == 0 ? "No sites published yet." : store.countText, .green)
    }

    var body: some View {
        let s = state
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            Group {
                if store.isRefreshing || store.phase == .loading { ProgressView() }
                else { Image(systemName: s.symbol).foregroundStyle(s.tint).font(.title3) }
            }
            .frame(minWidth: 28)
            VStack(alignment: .leading, spacing: 2) {
                Text(s.title).font(.headline)
                Text(s.detail).font(.subheadline).foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .background(Color(.secondarySystemGroupedBackground), in: .rect(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(s.tint.opacity(0.35), lineWidth: 1))
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Hosting status: \(s.title). \(s.detail)")
        .accessibilityIdentifier("status.card")
    }
}

/// Explicit refresh states over a list that is still shown.
struct RefreshBanner: View {
    @Environment(Store.self) private var store
    var body: some View {
        if store.isRefreshing {
            row("arrow.clockwise", "Refreshing…", nil, .secondary, id: "banner.refreshing", busy: true)
        } else if let error = store.refreshError {
            row("exclamationmark.triangle.fill", "Couldn't refresh",
                "\(error) Showing the list from \(stamp).", .orange, id: "banner.failed", action: "Try Again")
        } else if store.isStale {
            row("arrow.triangle.2.circlepath", "Sites changed on the node",
                "Refresh to see the current list.", .blue, id: "banner.stale", action: "Refresh")
        }
    }

    private var stamp: String { store.lastUpdated?.formatted(date: .omitted, time: .shortened) ?? "earlier" }

    private func row(_ symbol: String, _ title: String, _ detail: String?, _ tint: Color,
                     id: String, busy: Bool = false, action: String? = nil) -> some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 12) { label(symbol, title, detail, tint, busy); Spacer(minLength: 8); button(action, id) }
            VStack(alignment: .leading, spacing: 10) { label(symbol, title, detail, tint, busy); button(action, id) }
        }
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier(id)
    }

    private func label(_ symbol: String, _ title: String, _ detail: String?, _ tint: Color, _ busy: Bool) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 10) {
            if busy { ProgressView() } else { Image(systemName: symbol).foregroundStyle(tint) }
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.subheadline.weight(.semibold))
                if let detail { Text(detail).font(.footnote).foregroundStyle(.secondary) }
            }
        }
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder private func button(_ title: String?, _ id: String) -> some View {
        if let title {
            Button { store.refresh() } label: {
                Text(title).frame(minWidth: 72, minHeight: 44).contentShape(Rectangle())
            }
                .buttonStyle(.bordered)
                .disabled(store.isRefreshing)
                .accessibilityIdentifier(title == "Try Again" ? "banner.tryAgain" : "banner.refresh")
        }
    }
}

struct SiteTile: View {
    let site: Site
    var size: CGFloat = 40
    var body: some View {
        let tint: Color = site.folderMissing ? .gray : .accentColor
        Image(systemName: site.folderMissing ? "folder.badge.questionmark" : "globe")
            .font(.system(size: size * 0.48, weight: .medium))
            .foregroundStyle(tint)
            .frame(width: size, height: size)
            .background(tint.opacity(0.14), in: .rect(cornerRadius: size * 0.26))
            .accessibilityHidden(true)
    }
}

struct SiteRow: View {
    let site: Site
    var selected = false
    var body: some View {
        HStack(spacing: 12) {
            SiteTile(site: site)
            VStack(alignment: .leading, spacing: 2) {
                Text(site.name).font(.body.weight(.semibold))
                Text(site.folder).font(.footnote.monospaced()).foregroundStyle(.secondary)
                if site.folderMissing {
                    Label { Text("Not served · folder missing") } icon: {
                        Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(.orange)
                    }
                    .font(.footnote)
                } else if store.isReadOnly {
                    Label { Text("Last known · \(site.address)") } icon: {
                        Image(systemName: "clock.badge.questionmark").foregroundStyle(.orange)
                    }
                    .font(.footnote.monospaced()).foregroundStyle(.secondary)
                } else {
                    Text(site.address).font(.footnote.monospaced())
                        .foregroundStyle(selected ? Color.primary : Color.accentColor)
                }
            }
        }
        .padding(.vertical, 4)
        .frame(minHeight: 44)
        .accessibilityElement(children: .combine)
        .accessibilityValue(site.folderMissing ? "Not served, folder missing"
                            : store.isReadOnly ? "Address may be out of date" : "Serving")
    }
    @Environment(Store.self) private var store
}

/// The single floating glass element: flat Search and Add inside one capsule.
struct FloatingActions: View {
    let showsSearch: Bool
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(Store.self) private var store
    @FocusState private var focused: Bool
    @State private var searching = false

    var body: some View {
        @Bindable var store = store
        let open = showsSearch && (searching || !store.query.isEmpty)
        HStack(spacing: 2) {
            if showsSearch && open {
                Image(systemName: "magnifyingglass").font(.system(size: 19)).foregroundStyle(.secondary).padding(.leading, 10)
                TextField("Search Sites", text: $store.query)
                    .focused($focused)
                    .textInputAutocapitalization(.never).autocorrectionDisabled()
                    .submitLabel(.search)
                    .frame(minHeight: 44)
                    .accessibilityIdentifier("sites.search")
                    .onChange(of: store.query) { _, q in if q.count > 200 { store.query = String(q.prefix(200)) } }
                Button { store.query = ""; searching = false; focused = false } label: {
                    Image(systemName: "xmark.circle.fill").font(.system(size: 20)).foregroundStyle(.secondary)
                        .frame(width: 44, height: 44).contentShape(Rectangle())
                }
                .accessibilityLabel("Close Search")
                .accessibilityIdentifier("sites.searchClose")
            } else if showsSearch {
                Button { searching = true; focused = true } label: {
                    Image(systemName: "magnifyingglass").font(.system(size: 19)).frame(width: 44, height: 44).contentShape(Rectangle())
                }
                .accessibilityLabel("Search Sites")
                .accessibilityIdentifier("sites.searchButton")
            }
            if store.canAdd {
                Button { store.beginAdd() } label: {
                    ViewThatFits {
                        if !typeSize.isAccessibilitySize {
                            Label("Add Site", systemImage: "plus").fixedSize().padding(.horizontal, 12)
                        }
                        Image(systemName: "plus").font(.system(size: 19, weight: .semibold)).frame(width: 44)
                    }
                    .font(.body.weight(.semibold))
                    .frame(minHeight: 44).contentShape(Rectangle())
                }
                .disabled(store.isBusy)
                .accessibilityLabel("Add Site")
                .accessibilityIdentifier("sites.add")
            }
        }
        .buttonStyle(.plain)
        .foregroundStyle(.tint)
        .padding(4)
        .frame(maxWidth: open ? .infinity : nil)
        .glassEffect(.regular.interactive(), in: .capsule)
        .onChange(of: store.searchRequest, initial: true) {
            if showsSearch && store.searchRequest {
                searching = true
                focused = true
                store.searchRequest = false
            }
        }
    }
}

/// Discreet study controls. Not part of the product.
struct FixtureMenu: View {
    @Environment(Store.self) private var store
    var body: some View {
        @Bindable var store = store
        Menu {
            Section("Study fixtures") {
                Toggle("Fail Refreshes", isOn: $store.failNextRefresh)
                    .accessibilityIdentifier("fixture.failRefresh")
                Button("Refresh Now", systemImage: "arrow.clockwise") { store.refresh() }
                    .accessibilityIdentifier("fixture.refresh")
                Button("Change Sites Elsewhere", systemImage: "arrow.triangle.2.circlepath") { store.simulateExternalChange() }
                    .accessibilityIdentifier("fixture.externalChange")
                Button(store.provider == .stock ? "Use Alpha Provider" : "Use Stock Node", systemImage: "server.rack") {
                    store.switchProvider()
                }
                .disabled(store.isBusy)
                .accessibilityIdentifier("fixture.switchProvider")
            }
        } label: {
            Image(systemName: "testtube.2")
        }
        .accessibilityLabel("Study Fixtures")
        .accessibilityIdentifier("fixture.menu")
    }
}

struct NoticeToast: View {
    @Environment(Store.self) private var store
    var body: some View {
        if let notice = store.notice {
            Text(notice)
                .font(.subheadline)
                .padding(.horizontal, 16).padding(.vertical, 12)
                .background(Color(.tertiarySystemBackground), in: .capsule)
                .overlay(Capsule().strokeBorder(.separator))
                .shadow(color: .black.opacity(0.12), radius: 10, y: 4)
                .lineLimit(2)
                .padding(.horizontal, 16).padding(.bottom, 4)
                .accessibilityIdentifier("notice.toast")
                .transition(.opacity)
        }
    }
}
