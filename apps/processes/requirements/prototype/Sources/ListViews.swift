// The places and the list of programs.
import SwiftUI

/// The first column, as Chats' Filters: the places as white rows in rounded groups on the grey ground (rule 10), each
/// with its symbol and, for the programs, how many there are (rule 11).
struct PlacesView: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var store = store
        List(selection: $store.place) {
            Section {
                Label { Text(Place.processes.title) } icon: { Image(systemName: Place.processes.symbol) }
                    .badge(store.processes.count)
                    .tag(Place.processes)
            }
            Section {
                // Which machine this is, in grey where a count would be.
                Label { Text(Place.machine.title) } icon: { Image(systemName: Place.machine.symbol) }
                    .badge(Text(store.machine.name))
                    .tag(Place.machine)
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Processes")
        .navigationBarTitleDisplayMode(.inline)
    }
}

/// The programs, as iPhone Storage lists apps: one row each, its figures at the trailing edge, busiest first. A list
/// of items, so plain and white, edge to edge (rule 10), as Chats' list.
struct ProcessListView: View {
    @Environment(Store.self) private var store
    @Environment(\.wide) private var wide

    var body: some View {
        @Bindable var store = store
        let shown = Rules.visible(store.processes, query: store.query, sort: store.sort, open: store.selection)
        List(selection: $store.selection) {
            // A failed reading is said where the readings are, and stays until the next good one (story 013): not a
            // passing banner (rule 18).
            if store.stale && store.phase == .ready {
                Section { FailedReadingNotice() }
            }
            // The open program stays in view when the search hides it (story 002).
            if let open = shown.open {
                Section("Open") { row(open) }
            }
            if !shown.rows.isEmpty {
                Section {
                    ForEach(shown.rows) { row($0) }
                } header: {
                    if shown.open != nil { Text("Results") }
                } footer: {
                    // As Files counts a folder's items under its list: how many, and how often they refresh (stories 001
                    // and 004).
                    VStack(spacing: 2) {
                        Text(store.query.isEmpty ? "\(store.processes.count) Processes" : "\(shown.rows.count) of \(store.processes.count) Processes")
                        Text(store.interval == .never ? "Refreshing is off" : "Updates \(store.interval.title.lowercased())")
                    }
                    .font(.footnote).foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity).padding(.vertical, 12)
                }
                // The list begins under the search with no line above its first row, as Chats'.
                .listSectionSeparator(.hidden, edges: .top)
            }
        }
        .listStyle(.plain)
        .overlay { emptyState(shown) }
        .safeAreaInset(edge: .top, spacing: 0) {
            PageSearchBar(text: $store.query).padding(.horizontal, 8).background(Color(.systemBackground))
        }
        .navigationTitle(Place.processes.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .primaryAction) { MoreMenu(sorting: true) }
        }
    }

    private func row(_ proc: Proc) -> some View {
        ProcessRow(proc: proc, chevron: !wide).tag(proc.id)
    }

    @ViewBuilder private func emptyState(_ shown: (open: Proc?, rows: [Proc])) -> some View {
        switch store.phase {
        case .loading:
            ProgressView("Reading the Machine…")
        case .unreachable:
            ReadingsUnavailable()
        case .ready:
            if store.processes.isEmpty {
                ContentUnavailableView("No Processes", systemImage: "list.bullet",
                                       description: Text("This machine didn’t report any running programs."))
            } else if shown.rows.isEmpty && shown.open == nil {
                ContentUnavailableView.search(text: store.query)
            }
        }
    }
}

/// One program: its name over its PID and user, its CPU over its memory at the trailing edge (rule 11: the title over
/// a grey second line). On iPhone the chevron says it opens.
struct ProcessRow: View {
    let proc: Proc
    var chevron = true

    var body: some View {
        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 2) {
                Text(proc.name).lineLimit(1)
                Text(proc.hasQuit ? "Has Quit" : "PID \(String(proc.pid)) · \(proc.user)")
                    .font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer(minLength: 8)
            VStack(alignment: .trailing, spacing: 2) {
                if let cpu = proc.cpu {
                    Text(Rules.percent(cpu)).monospacedDigit()
                } else {
                    Text("No CPU yet").foregroundStyle(.secondary)
                }
                Text(Rules.bytes(proc.memory)).font(.subheadline).foregroundStyle(.secondary).monospacedDigit()
            }
            if chevron {
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                    .accessibilityHidden(true)
            }
        }
        .padding(.vertical, 2)
    }
}

/// The last reading failed: the person is told, the last reading stays, and they can try again (story 013).
struct FailedReadingNotice: View {
    @Environment(Store.self) private var store

    var body: some View {
        HStack(alignment: .center, spacing: 12) {
            Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(.orange).font(.title3)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text("This machine couldn’t be measured.").font(.subheadline.weight(.semibold))
                Text("Showing the last reading.").font(.subheadline).foregroundStyle(.secondary)
            }
            Spacer(minLength: 8)
            Button("Try Again") { store.tryAgain() }.buttonStyle(.bordered).controlSize(.small)
        }
        .padding(.vertical, 4)
    }
}

/// No reading has ever succeeded (stories 013 and 017).
struct ReadingsUnavailable: View {
    @Environment(Store.self) private var store

    var body: some View {
        ContentUnavailableView {
            Label("Readings Unavailable", systemImage: "exclamationmark.triangle")
        } description: {
            Text("The node didn’t answer. Check your connection, then try again.")
        } actions: {
            Button("Try Again") { store.tryAgain() }.buttonStyle(.bordered)
        }
    }
}

/// The ⋯ menu (rule 4), as Patterns/Menus and the house's Notes: Refresh Now first, then each view choice a submenu
/// ("Sort By", "Refresh") that shows its current choice as a subtitle and checks it inside, as iOS 18 Reminders' Sort By
/// (proven on the 18.6 simulator: "Sort By" over "Manual", read as "Sort By, Manual"). A submenu's label of two texts
/// and an image is what gives the subtitle; a menu-style Picker gives none. Refresh Now stands in for pull to refresh,
/// which rule 15 (no overscroll) rules out. Decision 009.
struct MoreMenu: View {
    @Environment(Store.self) private var store
    var sorting = false

    var body: some View {
        @Bindable var store = store
        Menu {
            Button { store.tryAgain() } label: { Label("Refresh Now", systemImage: "arrow.clockwise") }
            if sorting {
                Menu {
                    Picker("Sort By", selection: $store.sort) {
                        ForEach(SortKey.allCases) { Text($0.title).tag($0) }
                    }
                    .pickerStyle(.inline)
                } label: {
                    Text("Sort By"); Text(store.sort.title); Image(systemName: "arrow.up.arrow.down")
                }
            }
            Menu {
                Picker("Refresh", selection: $store.interval) {
                    ForEach(Interval.allCases) { Text($0.title).tag($0) }
                }
                .pickerStyle(.inline)
            } label: {
                Text("Refresh"); Text(store.interval.title); Image(systemName: "timer")
            }
        } label: {
            Label("More", systemImage: "ellipsis.circle")
        }
    }
}

/// The house search field: on the page's ground under the bar, not in the bar's drawer (rule 3). A UIKit search bar,
/// so the spec records a search field, as the web's is; its trailing button is the dictation mic, as Settings' search.
struct PageSearchBar: UIViewRepresentable {
    @Binding var text: String

    func makeCoordinator() -> Coordinator { Coordinator(text: $text) }

    func makeUIView(context: Context) -> UISearchBar {
        let bar = UISearchBar()
        bar.searchBarStyle = .minimal
        bar.placeholder = "Search"
        bar.delegate = context.coordinator
        bar.text = text
        bar.setImage(UIImage(systemName: "mic.fill")?.withTintColor(.systemGray, renderingMode: .alwaysOriginal), for: .bookmark, state: .normal)
        bar.showsBookmarkButton = true
        DispatchQueue.main.async { Self.nameDictation(in: bar) }
        return bar
    }

    func updateUIView(_ bar: UISearchBar, context: Context) {
        if bar.text != text { bar.text = text }
    }

    /// The mic button's name, for VoiceOver and the spec ("Dictate", as the web's).
    private static func nameDictation(in view: UIView) {
        for sub in view.subviews {
            if let button = sub as? UIButton, button.frame.width < 40 { button.accessibilityLabel = "Dictate" }
            nameDictation(in: sub)
        }
    }

    final class Coordinator: NSObject, UISearchBarDelegate {
        @Binding var text: String
        init(text: Binding<String>) { _text = text }
        func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) { text = searchText }
        func searchBarSearchButtonClicked(_ searchBar: UISearchBar) { searchBar.resignFirstResponder() }
    }
}
