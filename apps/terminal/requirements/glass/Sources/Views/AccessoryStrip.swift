import SwiftUI

/// One glass strip, sized to the window, with seven flat 44 pt keys inside (decision 007).
/// It sits below the grid in the layout, so it takes rows rather than covering them, and it rides above
/// the software keyboard because the column ends where the keyboard begins.
struct AccessoryStrip: View {
    @ObservedObject var model: TerminalModel
    let width: CGFloat
    let onKey: () -> Void

    struct Item: Identifiable {
        let id: String
        let label: String
        let symbol: String?
        let spoken: String
        let action: Action
    }

    enum Action { case key(Key), ctrl }

    static let items: [Item] = [
        Item(id: "key.esc", label: "esc", symbol: nil, spoken: "Escape", action: .key(.esc)),
        Item(id: "key.tab", label: "tab", symbol: nil, spoken: "Tab", action: .key(.tab)),
        Item(id: "key.ctrl", label: "ctrl", symbol: nil, spoken: "Control", action: .ctrl),
        Item(id: "key.left", label: "", symbol: "arrow.left", spoken: "Left arrow", action: .key(.left)),
        Item(id: "key.up", label: "", symbol: "arrow.up", spoken: "Up arrow", action: .key(.up)),
        Item(id: "key.down", label: "", symbol: "arrow.down", spoken: "Down arrow", action: .key(.down)),
        Item(id: "key.right", label: "", symbol: "arrow.right", spoken: "Right arrow", action: .key(.right)),
    ]

    /// Side margin: tight at 320 so every key keeps a 44 pt hit area.
    static func margin(for width: CGFloat) -> CGFloat { width < 360 ? 4 : (width < 700 ? 8 : 16) }
    static func keyWidth(for width: CGFloat) -> CGFloat {
        let usable = min(width - margin(for: width) * 2, 560)
        return usable / CGFloat(items.count)
    }

    @Environment(\.studyReduced) private var reduced
    @Environment(\.accessibilityReduceTransparency) private var systemReduced

    var body: some View {
        let row = HStack(spacing: 0) {
            ForEach(Self.items) { item in key(item) }
        }
        .frame(width: Self.keyWidth(for: width) * CGFloat(Self.items.count), height: 44)
        return Group {
            if reduced || systemReduced {
                row.background(Color(uiColor: .secondarySystemBackground), in: Capsule())
            } else {
                row.glassEffect(.regular, in: .capsule)
            }
        }
        .padding(.horizontal, Self.margin(for: width))
        .padding(.top, 4)
        .padding(.bottom, 6)
        .frame(maxWidth: .infinity)
        .background(Color(uiColor: .systemBackground))
    }

    private func key(_ item: Item) -> some View {
        let isCtrl: Bool
        if case .ctrl = item.action { isCtrl = true } else { isCtrl = false }
        let on = isCtrl && model.ctrlLatched
        let shown = model.token
        return Button {
            switch item.action {
            case .key(let k): model.press(k, expecting: shown)
            case .ctrl: model.toggleCtrl(expecting: shown)
            }
            onKey()
        } label: {
            Group {
                if let s = item.symbol { Image(systemName: s).font(.body.weight(.semibold)) }
                else {
                    Text(item.label).font(.system(.callout, design: .monospaced).weight(.semibold))
                        .lineLimit(1).minimumScaleFactor(0.5)
                }
            }
            .foregroundStyle(on ? Color.onStudyTint : Color.primary)
            .padding(.horizontal, 4)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background {
                if on { Capsule().fill(Color.studyTint).padding(.vertical, 5).padding(.horizontal, 2) }
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .frame(width: Self.keyWidth(for: width), height: 44)
        .accessibilityLabel(item.spoken)
        .accessibilityValue(isCtrl ? (on ? "on" : "off") : "")
        .accessibilityAddTraits(on ? .isSelected : [])
        .accessibilityIdentifier(item.id)
        .dynamicTypeSize(...DynamicTypeSize.accessibility2)
    }
}
