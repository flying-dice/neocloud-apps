// The first column: the overview of all lists. The five gatherings, then My Lists, each a white row in a rounded group
// on the grey ground with its symbol on a tile of its colour, its name, its count and a chevron (STYLE-GUIDE rules 10,
// 11 and 19; decision 007). Search sits on the page under the bar and finds todos across every list (story 014).
import SwiftUI

struct ListsView: View {
    @Environment(Store.self) private var store
    @Binding var sheet: SheetRoute?
    /// The window shows the todo beside the list (an iPad): New Todo then sits top right of the todo's panel (rule 20).
    var wide = false

    var body: some View {
        @Bindable var store = store
        let results = store.search(store.query)
        List(selection: $store.place) {
            if store.query.trimmingCharacters(in: .whitespaces).isEmpty {
                Section {
                    ForEach(SmartList.allCases) { smart in PlaceRow(place: .smart(smart)).tag(Place.smart(smart)) }
                }
                if !store.lists.isEmpty {
                    Section("My Lists") {
                        ForEach(store.lists) { list in PlaceRow(place: .list(list.id)).tag(Place.list(list.id)) }
                    }
                }
            } else {
                // Each todo found, under its list's name, can be ticked off or opened from here.
                ForEach(results, id: \.list.id) { found in
                    Section {
                        ForEach(found.todos) { todo in
                            Button { store.place = .list(found.list.id); store.todoID = todo.id } label: {
                                TodoRow(todo: todo, showList: false)
                            }
                            .buttonStyle(.plain)
                            .listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 16))
                            .alignmentGuide(.listRowSeparatorLeading) { _ in 43 }
                        }
                    } header: {
                        Text(found.list.name).foregroundStyle(found.list.colour.color)
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        // The first group close under the search field, as Reminders' (16 pt from the field), not the list's 35.
        .contentMargins(.top, 6, for: .scrollContent)
        .overlay {
            if !store.query.trimmingCharacters(in: .whitespaces).isEmpty && results.isEmpty {
                ContentUnavailableView.search(text: store.query)
            }
        }
        // The house search: on the page under the bar, not in the bar's drawer (rule 3).
        .safeAreaInset(edge: .top, spacing: 0) {
            PageSearchBar(text: $store.query).padding(.horizontal, 8).background(Color(.systemGroupedBackground))
        }
        .navigationTitle("Lists")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                // The rest in ⋯ (rule 4); Add List as the developer docs' Reminders pattern places it.
                Menu {
                    Button { sheet = .newList } label: { Label("Add List", systemImage: "plus.circle") }
                } label: { Label("More", systemImage: "ellipsis.circle") }
                // The primary action, outermost (rule 4). On iPad it is top right of the todo's panel instead (rule 20).
                if !wide {
                    Button { sheet = .newTodo } label: { Label("New Todo", systemImage: "plus") }
                        .disabled(store.lists.isEmpty)
                }
            }
        }
    }
}

/// A place: its symbol on a tile of its colour, its name, how many it holds, and (on iPhone) a chevron.
struct PlaceRow: View {
    @Environment(Store.self) private var store
    /// The window is wide enough for columns (an iPad): the sidebar column itself reports a compact width, so RootView says.
    @Environment(\.wideWindow) private var wide
    let place: Place

    var body: some View {
        HStack(spacing: 12) {
            Tile(symbol: place.symbol, color: store.color(place))
            Text(store.title(place)).lineLimit(1)
            Spacer(minLength: 8)
            Text("\(store.count(place))").foregroundStyle(.secondary)
            // A chevron where choosing the row pushes the list (one column); on iPad the chosen row is highlighted.
            if !wide {
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                    .accessibilityHidden(true)
            }
        }
        .accessibilityElement(children: .combine)
    }
}

/// A Settings-style icon: a symbol in white on a rounded square of its colour (the shell's `nc-row tile`).
struct Tile: View {
    let symbol: String
    let color: Color
    var size: CGFloat = 30

    var body: some View {
        Image(systemName: symbol)
            .font(.system(size: size * 0.5, weight: .semibold))
            .foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(color, in: RoundedRectangle(cornerRadius: size * 0.23, style: .continuous))
            .accessibilityHidden(true)
    }
}

extension ListColour {
    var color: Color {
        switch self {
        case .blue: .blue
        case .red: .red
        case .orange: .orange
        case .yellow: .yellow
        case .green: .green
        case .purple: .purple
        case .brown: .brown
        }
    }
}

extension Place {
    /// Reminders' symbols: a calendar for Today and Scheduled, a tray for All, a flag, a tick; a list's bullets.
    var symbol: String {
        switch self {
        case .smart(.today): "calendar"
        case .smart(.scheduled): "calendar"
        case .smart(.all): "tray.fill"
        case .smart(.flagged): "flag.fill"
        case .smart(.completed): "checkmark"
        case .list: "list.bullet"
        }
    }
}

extension Store {
    /// A place's colour: Reminders' for the gatherings, the person's choice for their lists.
    func color(_ place: Place) -> Color {
        switch place {
        case .smart(.today): .blue
        case .smart(.scheduled): .red
        case .smart(.all): Color(.darkGray)
        case .smart(.flagged): .orange
        case .smart(.completed): .gray
        case .list(let id): list(id)?.colour.color ?? .gray
        }
    }
}

/// The house search field: on the page's ground under the bar, not in the bar's drawer where `.searchable` puts it. A
/// UIKit search bar, so the spec extractor records a search field, as the web's is; its trailing button is the
/// dictation mic, as Settings', Contacts' and Reminders' search shows it. (As Chats' and Assistants'.)
struct PageSearchBar: UIViewRepresentable {
    @Binding var text: String

    func makeCoordinator() -> Coordinator { Coordinator(text: $text) }

    func makeUIView(context: Context) -> UISearchBar {
        let bar = UISearchBar()
        bar.searchBarStyle = .minimal
        bar.placeholder = "Search"
        bar.delegate = context.coordinator
        bar.setImage(UIImage(systemName: "mic.fill")?.withTintColor(.systemGray, renderingMode: .alwaysOriginal), for: .bookmark, state: .normal)
        bar.showsBookmarkButton = true
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { Self.nameDictation(in: bar) }
        return bar
    }

    func updateUIView(_ bar: UISearchBar, context: Context) {
        if bar.text != text { bar.text = text }
        Self.nameDictation(in: bar)
    }

    private static func nameDictation(in view: UIView) {
        for sub in view.subviews {
            // The bookmark button (the mic), not the field's clear button.
            if let button = sub as? UIButton, !(button.superview is UITextField) || button.currentImage?.isSymbolImage == true,
               button.accessibilityLabel != "Clear text" { button.accessibilityLabel = "Dictate" }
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
