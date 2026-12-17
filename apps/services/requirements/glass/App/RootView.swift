import SwiftUI

struct RootView: View {
    @EnvironmentObject var store: Store
    @Environment(\.scenePhase) private var scenePhase
    @ScaledMetric(relativeTo: .body) private var threeWide: CGFloat = 900
    @ScaledMetric(relativeTo: .body) private var twoWide: CGFloat = 700
    @FocusState private var searchFocused: Bool
    @State private var started = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @ScaledMetric(relativeTo: .subheadline) private var sidebarMin: CGFloat = 250
    private let poll = Timer.publish(every: 5, on: .main, in: .common).autoconnect()

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width
            Group {
                if store.phase != .ready {
                    NavigationStack { FullWindowState().toolbar { WindowMenu() } }
                } else if w >= threeWide {
                    HStack(spacing: 0) {   // proportions of the approved card (225 · 335 of 1032)
                        NavigationStack { FiltersPane(standalone: false).toolbar { WindowMenu() } }
                            .frame(width: max(sidebarMin, w * 225 / 1032))
                        Divider()
                        NavigationStack { listPane(menu: false, filters: false) }.frame(width: max(320, w * 335 / 1032))
                        Divider()
                        NavigationStack { DetailPane(compact: false) }
                    }
                } else if w >= twoWide {
                    HStack(spacing: 0) {
                        NavigationStack { listPane(menu: true, filters: true) }.frame(width: max(320, w * 0.42))
                        Divider()
                        NavigationStack { DetailPane(compact: false) }
                    }
                    .disabled(store.filtersOpen)                 // obscured controls are inert
                    .accessibilityHidden(store.filtersOpen)      // and skipped by VoiceOver
                    .overlay(alignment: .leading) { filtersOverlay }
                } else {
                    NavigationStack(path: $store.path) {
                        FiltersPane(standalone: true)
                            .toolbar { WindowMenu() }
                            .navigationDestination(for: Route.self) { r in
                                switch r {
                                case .list: listPane(menu: true, filters: false)
                                case .detail: DetailPane(compact: true).toolbar { WindowMenu() }
                                }
                            }
                    }
                }
            }
            // One watch covers both thresholds: closes the drawer and marks the focus-keeping transition.
            .onChange(of: w >= threeWide ? Layout.three : w >= twoWide ? .two : .stack, initial: true) { old, new in
                store.layoutChanged(new, initial: old == new)
            }
        }
        .onAppear {
            guard !started else { return }
            started = true
            store.refresh(manual: false)
        }
        .onReceive(poll) { _ in if scenePhase == .active { store.refresh(manual: false) } }
        .onChange(of: scenePhase) { _, p in if p == .active { store.refresh(manual: false) } }
        // Focus lost by the person (keyboard dismissed, scroll, submit) clears the intent; focus lost
        // while rotation or resize rebuilds the field keeps it, so the new field takes focus back.
        .onChange(of: searchFocused) { _, f in
            if f { store.searchActive = true } else if !store.layoutTransition { store.searchActive = false }
        }
        .background(shortcuts)
    }

    private func listPane(menu: Bool, filters: Bool) -> some View {
        ListPane(showsFiltersButton: filters, searchFocused: $searchFocused)
            .toolbar { if menu { WindowMenu() } }
    }

    @ViewBuilder private var filtersOverlay: some View {
        if store.filtersOpen {
            ZStack(alignment: .leading) {
                Color.black.opacity(0.3).ignoresSafeArea()
                    .onTapGesture { store.filtersOpen = false }
                    .accessibilityLabel("Close Filters").accessibilityAddTraits(.isButton)
                NavigationStack {
                    FiltersPane(standalone: false)
                        .toolbar {
                            ToolbarItem(placement: .confirmationAction) {
                                Button("Done") { store.filtersOpen = false }
                                    .accessibilityIdentifier("filters.done")
                            }
                        }
                }
                .frame(width: 320)
                .clipShape(RoundedRectangle(cornerRadius: 20))
                .padding(8)
                .shadow(radius: 12)
            }
            .transition(reduceMotion ? .opacity : .move(edge: .leading).combined(with: .opacity))
            .accessibilityAddTraits(.isModal)
        }
    }

    /// ⌘F find, ⌘R refresh, ⌘1–5 filters, Esc closes Filters. ⌘F/⌘n open the list on phones.
    private var shortcuts: some View {
        ZStack {
            Button("Find") {
                if store.compact { store.path = [.list] }
                Task { @MainActor in searchFocused = true }
            }.keyboardShortcut("f").disabled(store.filtersOpen)   // drawer open: only filters and Esc
            Button("Refresh") { store.refresh(manual: true) }.keyboardShortcut("r").disabled(store.filtersOpen)
            ForEach(Array(Filter.allCases.enumerated()), id: \.offset) { i, f in
                Button(f.title) { store.choose(f) }.keyboardShortcut(KeyEquivalent(Character("\(i + 1)")))
            }
            Button("Close") { store.filtersOpen = false }.keyboardShortcut(.escape, modifiers: [])
        }
        .opacity(0).accessibilityHidden(true).allowsHitTesting(false)
    }
}

/// Loading, No Service Manager and a failed first load take the whole window: no false zero counts.
struct FullWindowState: View {
    @EnvironmentObject var store: Store
    var body: some View {
        Group {
            switch store.phase {
            case .noManager(let r):
                ContentUnavailableView {
                    Label("No Service Manager", systemImage: "desktopcomputer.trianglebadge.exclamationmark")
                } description: { Text(r) } actions: { RetryButton() }
                .accessibilityIdentifier("state.unavailable")
            case .failed(let r):
                ContentUnavailableView {
                    Label("Services Didn’t Load", systemImage: "exclamationmark.icloud")
                } description: { Text(r) } actions: { RetryButton() }
                .accessibilityIdentifier("state.failed")
            default:
                ProgressView("Asking the service manager…")
                    .accessibilityIdentifier("state.loading")
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Services")
    }
}

struct RetryButton: View {
    @EnvironmentObject var store: Store
    var body: some View {
        Button { store.refresh(manual: true) } label: {
            Text(store.manualRefreshing ? "Trying…" : "Try Again").frame(minWidth: 88, minHeight: 44).contentShape(Rectangle())
        }
        .buttonStyle(.borderedProminent)
        .disabled(store.manualRefreshing)
        .accessibilityIdentifier("notice.retry")
    }
}

struct FiltersPane: View {
    @EnvironmentObject var store: Store
    let standalone: Bool   // phone root: titled Filters, no Back, tapping opens the list
    @ScaledMetric(relativeTo: .subheadline) private var iconSize: CGFloat = 18
    var body: some View {
        List {
            ForEach(Filter.allCases) { f in
                let on = !standalone && store.filter == f
                Button { store.choose(f) } label: {
                    HStack(spacing: 6) {
                        // Selected filter shows a check in place of its symbol.
                        Image(systemName: on ? "checkmark" : f.symbol)
                            .fontWeight(on ? .bold : .regular)
                            .frame(width: iconSize).foregroundStyle(Color.accentColor)
                        Text(f.title).foregroundStyle(Color(uiColor: .label))
                            .fontWeight(on ? .semibold : .regular)
                            .lineLimit(3).layoutPriority(1)
                            .fixedSize(horizontal: false, vertical: true)
                        Spacer(minLength: 4)
                        Text("\(store.counts[f] ?? 0)").monospacedDigit().foregroundStyle(Color(uiColor: .label))
                        if standalone { Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(Ink.meta) }
                    }
                    .font(.subheadline)   // 15 pt at the default size, scales with Dynamic Type
                    .frame(minHeight: 44)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .listRowInsets(EdgeInsets(top: 0, leading: 10, bottom: 0, trailing: 10))
                .listRowBackground(on ? Ink.selection : Color(.secondarySystemGroupedBackground))
                .accessibilityIdentifier("filter.\(f.rawValue)")
                .accessibilityLabel("\(f.title), \(store.counts[f] ?? 0)")
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(standalone ? "Filters" : "Services")
        .safeAreaInset(edge: .bottom) {
            Label("Local service manager · read only", systemImage: "desktopcomputer")
                .font(.footnote).foregroundStyle(Ink.meta).padding(8)
        }
    }
}
