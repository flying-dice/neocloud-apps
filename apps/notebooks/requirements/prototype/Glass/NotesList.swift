import SwiftUI

struct NotesList: View {
    @Environment(Store.self) private var store
    let compact: Bool
    let medium: Bool
    @FocusState private var searching: Bool

    var body: some View {
        // Header scrolls with the rows so large text is never clipped.
        ScrollView {
            VStack(spacing: 0) {
                header
                searchRow.padding(.horizontal, 12).padding(.bottom, 10)
                Divider()
                if store.visible.isEmpty {
                    empty.padding(.top, 40)
                } else {
                    ForEach(store.visible) { NoteRow(note: $0, selected: !compact && $0.id == store.selected) }
                }
            }
        }
        .onChange(of: store.searchPending, initial: true) { _, pending in
            guard pending else { return }
            searching = true
            store.searchPending = false
        }
    }

    private var header: some View {
        HStack(alignment: .top, spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                if compact || (medium && store.installed) {
                    HStack(spacing: 8) {
                        if compact {
                            GlassIcon(symbol: "chevron.backward", label: "Library", id: "list.back") { store.back() }
                        }
                        if store.installed { LauncherMenu() }
                    }
                    .padding(.bottom, 6)
                }
                let titleNamesNotebook = store.filter == .all && store.query.isEmpty
                NotebookMark(label: titleNamesNotebook ? "Notebook" : "Studio")
                Text(store.query.isEmpty ? store.filterTitle : "Search").font(.largeTitle.bold()).lineLimit(2).minimumScaleFactor(0.7)
                    .accessibilityAddTraits(.isHeader).accessibilityIdentifier("list.title")
                Text(store.visible.count == 1 ? "1 note" : "\(store.visible.count) notes")
                    .font(.subheadline).foregroundStyle(Color.dim)
            }
            Spacer(minLength: 0)
            if medium { moreMenu }
        }
        .padding(.horizontal, 12).padding(.top, 8).padding(.bottom, 12)
    }

    private var moreMenu: some View {
        Menu {
            Button(store.libraryOpen ? "Hide Library" : "Show Library", systemImage: "sidebar.left") {
                store.libraryOpen.toggle()
            }
            Button("New Note", systemImage: "square.and.pencil") { store.compose() }
        } label: {
            Image(systemName: "ellipsis").font(.system(size: 18, weight: .semibold))
                .frame(width: 44, height: 44).contentShape(.circle)
        }
        .foregroundStyle(Color.brand)
        .glassEffect(.regular.interactive(), in: .circle)
        .accessibilityLabel("More").accessibilityIdentifier("list.more")
    }

    private var searchRow: some View {
        HStack(spacing: 10) {
            HStack(spacing: 8) {
                Image(systemName: "magnifyingglass").foregroundStyle(Color.dim)
                TextField("Search", text: Binding(get: { store.query }, set: { store.query = String($0.prefix(200)) }))
                    .focused($searching).submitLabel(.search)
                    .frame(minHeight: 44).contentShape(.rect).onTapGesture { searching = true }
                    .accessibilityLabel("Search notes in Studio")
                    .accessibilityIdentifier("list.search")
                if !store.query.isEmpty {
                    Button { store.query = "" } label: {
                        Image(systemName: "xmark.circle.fill").foregroundStyle(Color.dim).frame(width: 44, height: 44)
                    }
                    .buttonStyle(.plain).accessibilityLabel("Clear search")
                }
            }
            .padding(.leading, 12).frame(minHeight: 44)
            .background(Color(.tertiarySystemFill), in: .capsule)
            GlassIcon(symbol: "square.and.pencil", label: "New note", id: "list.compose") { store.compose() }
        }
    }

    @ViewBuilder private var empty: some View {
        if !store.query.isEmpty {
            ContentUnavailableView("No results in Studio", systemImage: "magnifyingglass",
                                   description: Text("Nothing matches “\(store.query)”."))
        } else if store.notes.isEmpty {
            ContentUnavailableView("No notes yet", systemImage: "book.closed",
                                   description: Text("Use New Note to start writing in Studio."))
        } else {
            ContentUnavailableView("Nothing here", systemImage: store.filter == .bookmarked ? "star" : "number",
                                   description: Text("No notes in \(store.filterTitle)."))
        }
    }
}

struct NoteRow: View {
    @Environment(Store.self) private var store
    let note: Note
    let selected: Bool

    var body: some View {
        Button { store.open(note.id) } label: {
            HStack(alignment: .firstTextBaseline, spacing: 10) {
                Image(systemName: note.symbol).font(.system(size: 16)).foregroundStyle(note.tint).frame(width: 20)
                VStack(alignment: .leading, spacing: 3) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(note.title).font(.headline).lineLimit(1)
                        Spacer(minLength: 4)
                        if note.bookmarked {
                            Image(systemName: "star.fill").font(.caption).foregroundStyle(Color.brand)
                                .accessibilityLabel("Bookmarked")
                        }
                    }
                    Text(Markdown.excerpt(note.body)).font(.subheadline).foregroundStyle(Color.dim).lineLimit(2)
                    Text(([note.stamp] + Markdown.tags(note.body).map { "#" + $0 }).joined(separator: " · "))
                        .font(.caption).foregroundStyle(Color.dim).lineLimit(2)
                }
            }
            .padding(.horizontal, 12).padding(.vertical, 10)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .background(selected ? Color.brand.opacity(0.12) : .clear)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .overlay(alignment: .bottom) { Divider().padding(.leading, 42) }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(selected ? .isSelected : [])
        .accessibilityIdentifier("row.\(note.title)")
    }
}
