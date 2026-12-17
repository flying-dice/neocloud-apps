import SwiftUI

/// A solid bar in system chrome. Each side is one glass cluster of flat 44 × 44 controls, sized to its contents.
/// The centre holds the title, or the installed launcher's window menu.
struct TopBar<Leading: View, Trailing: View, Centre: View>: View {
    let wide: Bool
    @ViewBuilder let leading: Leading
    @ViewBuilder let centre: Centre
    @ViewBuilder let trailing: Trailing
    static var side: CGFloat { 44 * 2 }

    var body: some View {
        HStack(spacing: 8) {
            GlassCluster { leading }.frame(width: Self.side, alignment: .leading)
            centre.frame(maxWidth: .infinity)
            GlassCluster { trailing }.frame(width: Self.side, alignment: .trailing)
        }
        .padding(.horizontal, wide ? 16 : 10)
        .padding(.vertical, 6)
        .background(Color(uiColor: .systemBackground).ignoresSafeArea(edges: [.top, .horizontal]))
    }
}

struct GlassCluster<Content: View>: View {
    @Environment(\.studyReduced) private var reduced
    @Environment(\.accessibilityReduceTransparency) private var systemReduced
    @ViewBuilder let content: Content

    var body: some View {
        let row = HStack(spacing: 0) { content }.frame(height: 44)
        if reduced || systemReduced {
            row.background(Color(uiColor: .secondarySystemBackground), in: Capsule())
        } else {
            row.glassEffect(.regular, in: .capsule)
        }
    }
}

/// A flat icon control with a full 44 × 44 hit area, for use inside a cluster.
struct BarIcon: View {
    let symbol: String
    var body: some View {
        Image(systemName: symbol)
            .font(.system(size: 17, weight: .semibold))
            .foregroundStyle(Color.studyTint)
            .frame(width: 44, height: 44)
            .contentShape(Rectangle())
    }
}

struct BarButton: View {
    let title: String
    let symbol: String
    let id: String
    let action: () -> Void
    var body: some View {
        Button(action: action) { BarIcon(symbol: symbol) }
            .buttonStyle(.plain)
            .frame(width: 44, height: 44)
            .accessibilityLabel(title)
            .accessibilityIdentifier(id)
    }
}

struct BarTitle: View {
    let wide: Bool
    var body: some View {
        Text("Terminal")
            .font(wide ? .title3.weight(.semibold) : .headline)
            .foregroundStyle(.primary)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .accessibilityAddTraits(.isHeader)
    }
}
