import SwiftUI

struct ListPane: View {
    var sectionsButton = false
    @Environment(Store.self) private var store
    @FocusState private var focus: Bool

    var body: some View {
        content
            .background(Color(.systemGroupedBackground))
            .safeAreaInset(edge: store.compact ? .bottom : .top) {   // phones: bottom; tablets: top
                if store.load == .ready { ControlBar(focus: $focus) }
            }
            .scrollDismissesKeyboard(.immediately)
            .navigationTitle("Processes")
            .toolbar {
                if sectionsButton { SectionsButton() }
                FixturesButton()
            }
    }

    @ViewBuilder private var content: some View {
        switch store.load {
        case .unavailable: Unavailable(kind: .provider)
        case .failed: Unavailable(kind: .failed)
        case .loading: LoadingList()
        case .ready: ready
        }
    }

    private var ready: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 10) {
                StatusLine()
                if let last = store.report {
                    Button { store.open(last.identity) } label: {
                        Label("Last result for PID \(String(last.identity.pid))", systemImage: "clock.arrow.circlepath")
                            .frame(minHeight: 44).contentShape(Rectangle())
                    }
                    .accessibilityIdentifier("end.last")
                }
                if store.procs.isEmpty {
                    Unavailable(kind: .empty)
                } else {
                    if let p = store.pinned {
                        Text("Selected · Hidden by Search")
                            .font(.footnote.weight(.semibold)).foregroundStyle(.primary.opacity(0.74))
                            .accessibilityIdentifier("pinned")
                        rows([p])
                    }
                    if store.visible.isEmpty {
                        ContentUnavailableView.search(text: store.search).accessibilityIdentifier("search.none")
                    } else {
                        ColumnHeader()
                        rows(store.visible)
                    }
                }
            }
            .padding(.horizontal)
            .padding(.bottom)
        }
    }

    private func rows(_ list: [Proc]) -> some View {
        VStack(spacing: 0) {
            ForEach(list) { p in
                Button {
                    focus = false
                    store.open(p.identity)
                } label: {
                    ProcRow(p: p, selected: store.selection == p.identity, busiest: store.busiest == p.identity)
                }
                .buttonStyle(.plain)
                if p.identity != list.last?.identity { Divider().padding(.leading, 58) }
            }
        }
        .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16))
    }
}

struct SectionsButton: ToolbarContent {
    @Environment(Store.self) private var store

    var body: some ToolbarContent {
        ToolbarItem(placement: .topBarLeading) {
            Button { store.showSections = true } label: { Label("Sections", systemImage: "sidebar.left") }
                .accessibilityIdentifier("sections.open")
        }
    }
}

/// One Liquid Glass layer above solid readings. Controls inside are flat.
struct ControlBar: View {
    @Environment(Store.self) private var store
    @Environment(\.dynamicTypeSize) private var type
    var focus: FocusState<Bool>.Binding

    var body: some View {
        @Bindable var s = store
        let iconOnly = type.isAccessibilitySize || !s.search.isEmpty
        HStack(spacing: 0) {
            Image(systemName: "magnifyingglass").foregroundStyle(.primary.opacity(0.74)).accessibilityHidden(true)
            TextField("Find a process", text: $s.search)
                .focused(focus)
                .submitLabel(.search)
                .onSubmit { focus.wrappedValue = false }
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .lineLimit(1)
                .frame(minHeight: 44)
                .contentShape(Rectangle())
                .onTapGesture { focus.wrappedValue = true }
                .padding(.leading, 6)
                .accessibilityIdentifier("search.field")
            if !s.search.isEmpty {
                Button { s.search = "" } label: {
                    Image(systemName: "xmark.circle.fill").frame(width: 44, height: 44).contentShape(Rectangle())
                }
                .foregroundStyle(.primary.opacity(0.74))
                .accessibilityLabel("Clear Search")
                .accessibilityIdentifier("search.clear")
            }
            Menu {
                Picker("Sort By", selection: $s.sort) {
                    ForEach(SortKey.allCases) { Text($0.rawValue).tag($0) }
                }
            } label: {
                HStack(spacing: 4) {
                    Image(systemName: "arrow.up.arrow.down")
                    if !iconOnly { Text(s.sort.short).lineLimit(1).fixedSize() }
                }
                .frame(minWidth: 44, minHeight: 44)
                .padding(.horizontal, iconOnly ? 0 : 6)
                .contentShape(Rectangle())
            }
            .foregroundStyle(.tint)
            .accessibilityLabel("Sort by \(s.sort.rawValue)")
            .accessibilityIdentifier("sort.menu")
            Button {
                Task { await store.refreshNow() }
            } label: {
                Image(systemName: "arrow.clockwise").frame(width: 44, height: 44).contentShape(Rectangle())
            }
            .foregroundStyle(.tint)
            .keyboardShortcut("r")
            .disabled(store.reading || store.pending != nil || store.showFixtures)
            .accessibilityLabel("Refresh Now")
            .accessibilityIdentifier("refresh.now")
        }
        .buttonStyle(.plain)
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        .padding(.leading, 14)
        .padding(.trailing, 4)
        .glassEffect(.regular.interactive(), in: .capsule)
        .padding(.horizontal)
        .padding(.vertical, 6)
    }
}

struct StatusLine: View {
    @Environment(Store.self) private var store
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            if store.stale { StaleBanner() }
            let count = Text("\(store.procs.count) processes")
            let when = Text(store.updated.map { "Updated \($0.formatted(date: .omitted, time: .standard))" } ?? "")
            if type.isAccessibilitySize {
                count; if !store.stale { when }
            } else {
                HStack { count; Spacer(); if !store.stale { when } }
            }
            Text(store.intervalText).accessibilityIdentifier("interval.status")
            Text(Fixtures.scope).accessibilityIdentifier("scope")
        }
        .font(.footnote).monospacedDigit().foregroundStyle(.primary.opacity(0.74))
        .padding(.top, 4)
    }
}

struct StaleBanner: View {
    @Environment(Store.self) private var store

    var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack { text; Spacer(minLength: 8); retry }
            VStack(alignment: .leading, spacing: 8) { text; retry }
        }
        .foregroundStyle(.primary)
        .padding(12)
        .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(.orange, lineWidth: 1.5))
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("stale.banner")
    }

    private var text: some View {
        Label("Stale: showing the last good reading\(store.updated.map { " from \($0.formatted(date: .omitted, time: .standard))" } ?? ""). Endings are paused.",
              systemImage: "exclamationmark.triangle.fill")
            .font(.subheadline)
            .fixedSize(horizontal: false, vertical: true)
    }

    private var retry: some View {
        Button { Task { await store.refreshNow() } } label: {
            Text("Retry").frame(minHeight: 44).contentShape(Rectangle())
            }
            .buttonStyle(.bordered)
            .accessibilityIdentifier("stale.retry")
    }
}

struct ColumnHeader: View {
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        if !type.isAccessibilitySize {
            HStack {
                Text("Process").padding(.leading, 58)
                Spacer()
                Text("CPU Ticks")
            }
            .font(.caption.weight(.semibold))
            .foregroundStyle(.primary.opacity(0.74))
            .padding(.trailing, 36)
            .accessibilityHidden(true)
        }
    }
}

struct ProcRow: View {
    let p: Proc
    let selected: Bool
    let busiest: Bool
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        HStack(spacing: 8) {
            Capsule().fill(selected ? Color.purple : .clear).frame(width: 4).padding(.vertical, 6)
            Tile(symbol: p.symbol, size: 32)
            VStack(alignment: .leading, spacing: 2) {
                Text(p.name)
                    .font(.body.weight(selected ? .semibold : .regular))
                    .foregroundStyle(.primary)
                    .lineLimit(3)
                    .fixedSize(horizontal: false, vertical: true)
                Text("PID \(String(p.pid)) · UID \(String(p.uid))")
                    .font(.footnote).foregroundStyle(.primary.opacity(0.74))
                    .fixedSize(horizontal: false, vertical: true)
                Text("\(Fmt.mem(p.rssKB)) resident")
                    .font(.footnote).foregroundStyle(.primary.opacity(0.74))
                    .fixedSize(horizontal: false, vertical: true)
                if type.isAccessibilitySize { Text("CPU ticks").font(.footnote); ticks }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            if !type.isAccessibilitySize { ticks.fixedSize().layoutPriority(1) }
            Image(systemName: "checkmark")
                .font(.footnote.bold())
                .foregroundStyle(.purple)
                .opacity(selected ? 1 : 0)
                .frame(width: 18)
        }
        .monospacedDigit()
        .padding(.vertical, 8)
        .padding(.trailing, 10)
        .frame(minHeight: 56)
        .background(selected ? Color.purple.opacity(0.12) : .clear)
        .contentShape(Rectangle())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(p.name), PID \(String(p.pid)), UID \(String(p.uid)), \(p.ticks.formatted()) CPU ticks since start, \(Fmt.mem(p.rssKB)) resident")
        .accessibilityAddTraits(selected ? [.isButton, .isSelected] : .isButton)
        .accessibilityIdentifier("row.\(p.pid)")
    }

    private var ticks: some View {
        Text(p.ticks.formatted())
            .font(.body.weight(busiest ? .semibold : .regular))
            .foregroundStyle(.primary)
    }
}

struct LoadingList: View {
    var body: some View {
        VStack(spacing: 0) {
            ForEach(0..<7, id: \.self) { _ in
                ProcRow(p: Fixtures.sample()[5], selected: false, busiest: false)
            }
        }
        .redacted(reason: .placeholder)
        .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16))
        .padding()
        .frame(maxHeight: .infinity, alignment: .top)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Loading processes")
        .accessibilityIdentifier("loading")
    }
}
