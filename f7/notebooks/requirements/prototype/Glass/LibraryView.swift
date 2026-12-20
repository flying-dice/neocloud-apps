import SwiftUI

struct LibraryView: View {
    @Environment(Store.self) private var store
    let compact: Bool

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 2) {
                header.padding(.bottom, 12)
                row("All Notes", "doc.text", store.notes.count, .all)
                row("Bookmarked", "star", store.notes.filter(\.bookmarked).count, .bookmarked)
                if !store.tagCounts.isEmpty {
                    Text("Tags").font(.footnote.weight(.semibold)).foregroundStyle(Color.dim)
                        .textCase(.uppercase).padding(.top, 20).padding(.bottom, 4).padding(.horizontal, 12)
                        .accessibilityAddTraits(.isHeader)
                    ForEach(store.tagCounts, id: \.0) { t, c in row(t, "number", c, .tag(t)) }
                }
            }
            .padding(.horizontal, 6).padding(.vertical, 8)
        }
        .background(Color(.secondarySystemBackground))
        .accessibilityIdentifier("library")
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 10) {
            if store.installed { LauncherMenu() }
            HStack(spacing: 10) {
                Image(systemName: "book.closed.fill").font(.system(size: 20)).foregroundStyle(Color.brand)
                    .frame(width: 36, height: 36)
                    .background(Color.brand.opacity(0.14), in: .rect(cornerRadius: 9))
                VStack(alignment: .leading, spacing: 0) {
                    Text("Notebook").font(.caption).foregroundStyle(Color.dim)
                    Text("Studio").font(.title2.bold())
                }
                .accessibilityElement(children: .combine)
            }
        }
        .padding(.horizontal, 6).padding(.top, 8)
    }

    private func row(_ title: String, _ symbol: String, _ count: Int, _ f: Filter) -> some View {
        let on = !compact && store.filter == f
        return Button { store.choose(f) } label: {
            ViewThatFits {
                HStack(spacing: 8) {
                    Image(systemName: symbol).font(.system(size: 18)).foregroundStyle(Color.brand).frame(width: 20)
                    Text(title).lineLimit(1)
                    Spacer(minLength: 2)
                    Text("\(count)").foregroundStyle(Color.dim).monospacedDigit()
                }
                VStack(alignment: .leading, spacing: 2) {   // AX sizes: wrap, never clip.
                    Text(title)
                    Text(count == 1 ? "1 note" : "\(count) notes").font(.footnote).foregroundStyle(Color.dim)
                }
            }
            .padding(.horizontal, 8).padding(.vertical, 4).frame(minHeight: 44)
            .background(on ? Color.brand.opacity(0.14) : .clear, in: .rect(cornerRadius: 10))
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(title), \(count == 1 ? "1 note" : "\(count) notes")")
        .accessibilityAddTraits(on ? .isSelected : [])
        .accessibilityIdentifier("library.\(title)")
    }
}
