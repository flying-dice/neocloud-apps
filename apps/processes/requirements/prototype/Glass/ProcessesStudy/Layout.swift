import SwiftUI

/// Phones, widths below 700 and accessibility sizes use the stack.
/// Tablets use explicit columns: sidebar (238) only from 900, list 340–420, inspector.
struct RootView: View {
    @Environment(Store.self) private var store
    @Environment(\.scenePhase) private var phase
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        GeometryReader { g in
            let w = g.size.width
            let stacked = UIDevice.current.userInterfaceIdiom == .phone || w < 700 || type.isAccessibilitySize
            Group {
                if stacked { PhoneRoot() } else { TabletRoot(width: w) }
            }
            .onAppear { store.setCompact(stacked) }
            .onChange(of: stacked) { _, c in store.setCompact(c) }
        }
        .onChange(of: phase) { _, p in store.setActive(p == .active) }
        .sheet(isPresented: Binding(get: { store.showFixtures }, set: { store.showFixtures = $0 })) {
            FixturePanel()
        }
    }
}

struct PhoneRoot: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var s = store
        NavigationStack(path: $s.path) {
            SectionMenu()
                .navigationDestination(for: Route.self) { r in
                    switch r {
                    case .pane(.processes): ListPane()
                    case .pane(.machine): MachineView()
                    case .process(let id): InspectorPane(id: id)
                    }
                }
        }
    }
}

struct TabletRoot: View {
    let width: CGFloat
    @Environment(Store.self) private var store

    var body: some View {
        let sidebar: CGFloat = width >= 900 ? 238 : 0
        let rest = width - sidebar
        let list = min(420, max(340, rest * 0.44))
        HStack(spacing: 0) {
            if sidebar > 0 {
                NavigationStack { SectionMenu(docked: true) }.frame(width: sidebar)
                Divider()
            }
            if store.pane == .processes {
                NavigationStack { ListPane(sectionsButton: sidebar == 0) }.frame(width: list)
                Divider()
                NavigationStack { InspectorPane(id: store.selection) }
            } else {
                NavigationStack { MachineView(sectionsButton: sidebar == 0) }
            }
        }
        .sheet(isPresented: Binding(get: { store.showSections }, set: { store.showSections = $0 })) {
            NavigationStack {
                SectionMenu()
                    .toolbar {
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Done") { store.showSections = false }.accessibilityIdentifier("sections.done")
                        }
                    }
            }
            .presentationDetents([.medium, .large])
        }
    }
}

/// The section menu: the phone root, the tablet sidebar and the narrow-tablet sheet.
struct SectionMenu: View {
    var docked = false
    @Environment(Store.self) private var store

    var body: some View {
        List {
            Section {
                ForEach(Pane.allCases) { p in
                    Button { store.go(p) } label: {
                        HStack {
                            Label(p.title, systemImage: p.symbol).minimumScaleFactor(0.85)
                            Spacer()
                            if !store.compact && store.pane == p {
                                Image(systemName: "checkmark").accessibilityHidden(true)
                            }
                        }
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        .contentShape(Rectangle())
                    }
                    .accessibilityAddTraits(!store.compact && store.pane == p ? .isSelected : [])
                    .accessibilityIdentifier("section.\(p.rawValue)")
                }
            }
            Section("Refresh") { IntervalPicker() }
        }
        .navigationTitle(docked ? "Sections" : "Processes")
        .toolbar { if !docked { FixturesButton() } }
    }
}

struct IntervalPicker: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var s = store
        Picker(selection: $s.interval) {
            ForEach(Store.intervals, id: \.self) { i in
                Text(i == 0 ? "Never" : i == 1 ? "Every Second" : "Every \(i) Seconds").tag(i)
            }
        } label: {
            Label("Interval", systemImage: "clock.arrow.circlepath")
        }
        .pickerStyle(.menu)
        .frame(minHeight: 44)
        .accessibilityIdentifier("interval.menu")
        Button {
            Task { await store.refreshNow() }
        } label: {
            Label("Refresh Now", systemImage: "arrow.clockwise")
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                .contentShape(Rectangle())
        }
        .disabled(store.reading || store.pending != nil)
        .accessibilityIdentifier("interval.now")
    }
}
