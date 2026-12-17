import SwiftUI

/// Editorial reading view rendered from the raw Markdown draft.
struct Reader: View {
    @Environment(Store.self) private var store
    let note: Note

    var body: some View {
        let text = store.draft
        let links = Markdown.links(text)
        let back = store.backlinks(note)
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                VStack(alignment: .leading, spacing: 2) {
                    NotebookMark()
                    Text(note.title).font(.system(.largeTitle, design: .serif, weight: .bold))
                        .accessibilityAddTraits(.isHeader).accessibilityIdentifier("note.title")
                    Text(note.changed).font(.subheadline).foregroundStyle(Color.dim)
                }
                let tags = Markdown.tags(text)
                if !tags.isEmpty {
                    Flow { ForEach(tags, id: \.self) { t in TagChip(tag: t) { store.choose(.tag(t)) } } }
                }
                ForEach(Markdown.blocks(text, exists: { store.note(titled: $0).map { $0.id != note.id } ?? false })) { block($0) }
                if !links.isEmpty {
                    SectionTitle(text: links.count == 1 ? "Related note" : "Related notes").padding(.top, 4)
                    VStack(spacing: 0) {
                        ForEach(links, id: \.self) { l in
                            LinkRow(symbol: "link", title: l,
                                    detail: store.note(titled: l) == nil ? "Not written yet. Opens a new note." : nil,
                                    id: "related.\(l)") { store.follow(l) }
                        }
                    }
                }
                if !back.isEmpty {
                    SectionTitle(text: "Linked from").padding(.top, 4)
                    VStack(spacing: 0) {
                        ForEach(back, id: \.0.id) { n, s in
                            LinkRow(symbol: "arrow.turn.down.right", title: n.title, detail: s,
                                    id: "backlink.\(n.title)") { store.follow(n.title) }
                        }
                    }
                }
            }
            .frame(maxWidth: 680, alignment: .leading)
            .padding(.horizontal, 24).padding(.top, 4)
            .frame(maxWidth: .infinity)
        }
        .contentMargins(.bottom, 24, for: .scrollContent)   // Clearance above the rail.
        .environment(\.openURL, OpenURLAction { url in store.handle(url); return .handled })
    }

    @ViewBuilder
    private func block(_ b: Block) -> some View {
        switch b {
        case .heading(_, let level, let t):
            Text(Markdown.inline(t))
                .font(level <= 1 ? .title.bold() : level == 2 ? .title3.weight(.semibold) : .headline)
                .padding(.top, 2).accessibilityAddTraits(.isHeader)
        case .para(_, let t):
            Text(Markdown.inline(t)).font(.body).lineSpacing(3)
        case .bullet(_, let t):
            HStack(alignment: .firstTextBaseline, spacing: 10) {
                Text("•").foregroundStyle(Color.dim)
                Text(Markdown.inline(t))
            }
        case .task(let line, let done, let t):
            Button { store.tick(line: line) } label: {
                HStack(alignment: .firstTextBaseline, spacing: 12) {
                    Group {
                        if store.pendingTick == line { ProgressView() }
                        else {
                            Image(systemName: done ? "checkmark.square.fill" : "square")
                                .foregroundStyle(done ? Color.brand : Color.dim)
                        }
                    }
                    .imageScale(.large).frame(width: 26)
                    Text(Markdown.stripLinks(t)).foregroundStyle(.primary)
                    Spacer(minLength: 0)
                }
                .frame(minHeight: 44).contentShape(.rect)
            }
            .buttonStyle(.plain)
            .disabled(store.locked || store.pendingTick != nil)
            .accessibilityLabel(Markdown.stripLinks(t))
            .accessibilityValue(done ? "Done" : "Not done")
            .accessibilityHint("Ticks the task in the note’s Markdown")
            .accessibilityIdentifier("task.\(line)")
        case .code(_, let c):
            ScrollView(.horizontal) {
                Text(c).font(.callout.monospaced()).textSelection(.enabled)
                    .fixedSize(horizontal: true, vertical: false).padding(14)
            }
            .background(Color(.secondarySystemBackground), in: .rect(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(Color(.separator), lineWidth: 0.5))
            .accessibilityLabel("Code block")
            .accessibilityValue(c)
        }
    }
}
