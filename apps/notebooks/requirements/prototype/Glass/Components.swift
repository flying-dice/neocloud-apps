import SwiftUI

/// A single interactive Liquid Glass circle with one flat glyph inside.
struct GlassIcon: View {
    let symbol: String
    let label: String
    let id: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: symbol).font(.system(size: 18, weight: .semibold))
                .frame(width: 44, height: 44).contentShape(.circle)
        }
        .buttonStyle(.plain).foregroundStyle(Color.brand)
        .glassEffect(.regular.interactive(), in: .circle)
        .accessibilityLabel(label).accessibilityIdentifier(id)
    }
}

/// Notebook identity: tinted book glyph and name.
struct NotebookMark: View {
    var label = "Studio"
    var body: some View {
        Label(label, systemImage: "book.closed.fill")
            .font(.footnote.weight(.semibold)).foregroundStyle(Color.brand)
            .labelStyle(.titleAndIcon)
    }
}

struct SectionTitle: View {
    let text: String
    var body: some View {
        Text(text).font(.title3.weight(.semibold)).accessibilityAddTraits(.isHeader)
    }
}

/// Quiet hairline row for a related note or backlink.
struct LinkRow: View {
    let symbol: String
    let title: String
    let detail: String?
    let id: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(alignment: .firstTextBaseline, spacing: 14) {
                Image(systemName: symbol).font(.system(size: 18)).foregroundStyle(Color.brand).frame(width: 22)
                VStack(alignment: .leading, spacing: 3) {
                    Text(title).font(.body.weight(.semibold)).foregroundStyle(Color.brand)
                    if let detail, !detail.isEmpty {
                        Text(detail).font(.subheadline).foregroundStyle(Color.dim)
                    }
                }
                Spacer(minLength: 8)
                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(Color.dim)
            }
            .padding(.vertical, 6).frame(minHeight: 44).contentShape(.rect)
        }
        .buttonStyle(.plain)
        .overlay(alignment: .bottom) { Divider() }
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier(id)
    }
}

/// Wrapping row for tag chips.
struct Flow: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let w = proposal.width ?? .infinity
        var x: CGFloat = 0, y: CGFloat = 0, row: CGFloat = 0, widest: CGFloat = 0
        for s in subviews {
            let z = s.sizeThatFits(ProposedViewSize(width: w, height: nil))
            if x > 0 && x + z.width > w { x = 0; y += row + spacing; row = 0 }
            x += z.width + spacing; widest = max(widest, x - spacing); row = max(row, z.height)
        }
        return CGSize(width: min(widest, w), height: y + row)
    }

    func placeSubviews(in b: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = b.minX, y = b.minY, row: CGFloat = 0
        for s in subviews {
            let z = s.sizeThatFits(ProposedViewSize(width: b.width, height: nil))
            if x > b.minX && x + z.width > b.maxX { x = b.minX; y += row + spacing; row = 0 }
            s.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(z))
            x += z.width + spacing; row = max(row, z.height)
        }
    }
}

struct TagChip: View {
    let tag: String
    let action: () -> Void
    var body: some View {
        Button(action: action) {
            Text("#" + tag).font(.subheadline.weight(.semibold)).lineLimit(1)
                .foregroundStyle(Color.brand)
                .padding(.horizontal, 12).padding(.vertical, 6)
                .background(Color.brand.opacity(0.12), in: .capsule)
                .frame(minHeight: 44).contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Tag \(tag)").accessibilityHint("Shows notes with this tag")
        .accessibilityIdentifier("tag.\(tag)")
    }
}

/// Launcher mock shown with -installed.
struct LauncherMenu: View {
    @Environment(Store.self) private var store
    var body: some View {
        Menu {
            Button("Home Screen", systemImage: "house") { store.flash("Would return to the NeoCloud Home Screen") }
            Button("Switch App", systemImage: "square.on.square") { store.flash("Would open the NeoCloud app switcher") }
        } label: {
            Image(systemName: "square.grid.2x2").font(.system(size: 18, weight: .semibold))
                .frame(width: 44, height: 44).contentShape(.circle)
        }
        .foregroundStyle(Color.brand)
        .glassEffect(.regular.interactive(), in: .circle)
        .accessibilityLabel("NeoCloud launcher").accessibilityIdentifier("launcher")
    }
}
