// The pieces every screen shares: a container's state as a picture, an item card's header and its action tiles, a
// "label over value" row, and the house search field.
import SwiftUI

extension RunState {
    /// Five shapes, not only five colours (story 001): play, circling arrow, pause, stop square, empty circle.
    var symbol: String { ["running": "play.fill", "restarting": "arrow.clockwise", "paused": "pause.fill", "stopped": "square.fill", "created": "circle"][rawValue]! }
    /// Fixed colours, the same in light and dark, each at least 3:1 against the white symbol and the ground it sits on
    /// (measured; the system green and orange are 2.2:1 under white).
    var tint: Color { Color(hex: ["running": 0x248A3D, "restarting": 0xC93400, "paused": 0x5856D6, "stopped": 0x636366, "created": 0x8E8E93][rawValue]!) }
}

/// A container's state as Settings draws an icon: its symbol in white on a rounded square of its colour. While Docker
/// works on it, a spinner takes the symbol's place (story 005).
struct StateTile: View {
    let state: RunState
    var busy = false
    var size: CGFloat = 30
    var body: some View {
        ZStack {
            if busy { ProgressView().tint(.white).controlSize(size > 40 ? .regular : .small) }
            else { Image(systemName: state.symbol).font(.system(size: size * 0.45, weight: .bold)).foregroundStyle(.white) }
        }
        .frame(width: size, height: size)
        .background(state.tint, in: RoundedRectangle(cornerRadius: size * 0.225, style: .continuous))
        .accessibilityElement()
        .accessibilityLabel(busy ? "Changing" : state.title)
    }
}

extension Color {
    init(hex: UInt32) { self.init(red: Double(hex >> 16 & 0xFF) / 255, green: Double(hex >> 8 & 0xFF) / 255, blue: Double(hex & 0xFF) / 255) }
    /// The resources' tiles: images, volumes, networks, recipes (each at least 3:1, as RunState.tint).
    static let imageTile = Color(hex: 0x0071E3), volumeTile = Color(hex: 0x8E6A3C), networkTile = Color(hex: 0x0E7C86), recipeTile = Color(hex: 0x8944AB)
    static let danglingTile = Color(hex: 0x636366)
}

/// A resource's picture: its place's symbol in white on a rounded square.
struct PlaceTile: View {
    let symbol: String
    var tint: Color = .imageTile
    var size: CGFloat = 30
    var body: some View {
        Image(systemName: symbol).font(.system(size: size * 0.45, weight: .semibold)).foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(tint, in: RoundedRectangle(cornerRadius: size * 0.225, style: .continuous))
            .accessibilityHidden(true)
    }
}

/// The top of an item's card (decision 008), as Assistants' card (iOS 18 Contacts'): its picture, its name in
/// Contacts' large regular type, a grey line beneath, then its action tiles 4 pt lower, on the grouped ground (no
/// gradient: the bar stays the house's one colour).
struct CardHeader<Picture: View, Tiles: View>: View {
    let title: String
    let subtitle: String
    @ViewBuilder var picture: Picture
    @ViewBuilder var tiles: Tiles
    var body: some View {
        VStack(spacing: 14) {
            picture
            VStack(spacing: 4) {
                Text(title).font(.system(size: 36, weight: .regular)).multilineTextAlignment(.center)
                    .lineLimit(2).minimumScaleFactor(0.6).textSelection(.enabled)
                Text(subtitle).font(.subheadline).foregroundStyle(.secondary).multilineTextAlignment(.center)
            }
            tiles.padding(.top, 4)
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 8)
    }
}

extension CardHeader where Tiles == EmptyView {
    init(title: String, subtitle: String, @ViewBuilder picture: () -> Picture) {
        self.init(title: title, subtitle: subtitle, picture: picture, tiles: { EmptyView() })
    }
}

/// What this node's Docker doesn't share, said under a card's tiles (story 025): a grey footnote, centred, as a group's
/// footer reads.
struct NotSharedNote: View {
    let text: String
    var body: some View {
        Text(text).font(.footnote).foregroundStyle(.secondary).multilineTextAlignment(.center)
            .frame(maxWidth: .infinity).padding(.horizontal, 16).padding(.top, 2)
    }
}

/// The house card's row of action tiles: Assistants' spacing.
struct ActionTiles<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View { HStack(spacing: 8) { content } }
}

extension View {
    /// A card's grouped list with Assistants' geometry: groups 16 pt from the window's edges, 20 pt apart.
    func cardList() -> some View {
        listStyle(.insetGrouped)
            .listSectionSpacing(20)
            .contentMargins(.horizontal, 16, for: .scrollContent)
            .scrollBounceBehavior(.basedOnSize)
    }
}

/// One of a card's actions, as Assistants' (Contacts' message, call and mail) tiles: a filled symbol over a word, 58 pt
/// tall with 12 pt corners, dimmed when it doesn't apply. White tiles with accent glyphs, as there is no gradient under
/// them (decision 008).
struct ActionTile: View {
    let title: String
    let symbol: String
    var enabled = true
    let action: () -> Void
    var body: some View {
        Button(action: action) {
            VStack(spacing: 4) {
                Image(systemName: symbol).font(.system(size: 20)).frame(height: 24)
                Text(title).font(.caption)
            }
            .frame(maxWidth: .infinity, minHeight: 58)
            .foregroundStyle(enabled ? Color.accentColor : Color.secondary.opacity(0.6))
            .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        }
        .buttonStyle(.plain)
        .disabled(!enabled)
        .accessibilityLabel(title.capitalized)
    }
}

/// A setting as Contacts (and Assistants' card) shows a field: a small label in the primary colour over its value,
/// selectable so it can be copied (story 004).
struct FieldRow: View {
    let label: String
    let value: String
    var mono = false
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.subheadline)
            Text(value).font(mono ? .body.monospaced() : .body).textSelection(.enabled)
        }
        // Assistants' field: 10 pt above and below, 20 pt in from the card's edge.
        .listRowInsets(EdgeInsets(top: 10, leading: 20, bottom: 10, trailing: 16))
        .accessibilityElement(children: .combine)
    }
}

/// The house search field (STYLE-GUIDE rule 3): on the page's ground under the bar, its field 10 pt below the bar's
/// edge, not in the bar's drawer where `.searchable` puts it. A UIKit search bar, so the spec extractor records a search
/// field, as the web's is; its trailing button is the dictation mic, as Files' and Settings' search shows it.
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

extension View {
    /// The house search on a list page: on the page's ground under the bar (rule 3).
    func pageSearch(_ text: Binding<String>, shown: Bool = true) -> some View {
        safeAreaInset(edge: .top, spacing: 0) {
            if shown { PageSearchBar(text: text).padding(.horizontal, 8).background(Color(.systemBackground)) }
        }
    }
}

extension View {
    /// A card's title: the word its back button carries, but not drawn in the bar, where the card's header already
    /// names the item, as Contacts' card.
    func cardTitle(_ title: String) -> some View {
        navigationTitle(title).toolbar { ToolbarItem(placement: .principal) { Text("").accessibilityHidden(true) } }
    }
}
