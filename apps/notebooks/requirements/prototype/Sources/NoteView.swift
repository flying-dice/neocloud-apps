// The note, on the white ground of a page of text (STYLE-GUIDE rule 10). It rests ready to read, as a Contacts card
// does (decisions/003): when it last changed, centred, as iOS 18 Notes shows it; the title; its tags; the text
// formatted; and the notes that link here. Edit writes it: the title at the top (renaming it, decisions/004) over the
// Markdown in a fixed-width face, with whether it is kept where the date was. Done goes back to reading.
import SwiftUI

struct NoteView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.expansion) private var expansion
    @Binding var sheet: SheetRoute?
    @FocusState private var focus: Field?

    enum Field: Hashable { case title, text }

    var body: some View {
        Group {
            if let note = store.openNote {
                if store.writing { writer(note) } else { reader(note) }
            } else {
                ContentUnavailableView("No Note Open", systemImage: "note.text",
                                       description: Text("Choose a note, or tap the compose button to write one."))
            }
        }
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { toolbar }
        .alert("“\(store.openNote?.title ?? "")” Changed Elsewhere", isPresented: Binding(get: { store.conflict }, set: { store.conflict = $0 })) {
            Button("Keep Mine") { keepMine() }
            Button("Use Theirs") { store.draft = store.openNote?.body ?? ""; store.conflict = false; store.save = .saved }
        } message: {
            Text("An agent changed this note while you were writing. Keep your text and replace theirs, or use theirs and lose your unsaved changes.")
        }
        .onChange(of: store.selection) { focus = nil }
        .onAppear { if store.fresh != nil && store.writing { focusSoon(.title) } }
        .onChange(of: store.fresh) { _, fresh in if fresh != nil { focusSoon(.title) } }
        // New things open ready to use (STYLE-GUIDE rule 16): a note made with its title opens with its text focused.
        .onAppear { if store.ready != nil && store.writing { focusSoon(.text) } }
        .onChange(of: store.ready) { _, ready in if ready != nil { focusSoon(.text) } }
        .navigationBarBackButtonHidden(store.locked)
    }

    // MARK: The bar

    @ToolbarContentBuilder private var toolbar: some ToolbarContent {
        // iPad, as iPadOS Notes: expand to fill the window (hiding the notes), and collapse back (STYLE-GUIDE rule 19).
        if sizeClass == .regular, store.openNote != nil, let toggle = expansion.toggle {
            ToolbarItem(placement: .topBarLeading) {
                Button(action: toggle) {
                    Image(systemName: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                }
                .accessibilityLabel(expansion.expanded ? "Exit Full Screen" : "Full Screen")
            }
        }
        // New Note is the outermost item, on iPhone and (top right of the rightmost panel) on iPad (rules 4 and 20).
        // Edit and Done take the same place, so reading and writing switch without the bar moving.
        ToolbarItemGroup(placement: .primaryAction) {
            if let note = store.openNote {
                if store.writing {
                    Button("Done") { finish() }.fontWeight(.semibold)
                        .disabled(store.save == .failed || store.conflict)
                } else {
                    Button("Edit") { store.writing = true; store.draft = note.body; store.draftTitle = note.title }
                }
                Menu {
                    Button { store.toggleBookmark(note.id) } label: {
                        Label(note.bookmarked ? "Remove Bookmark" : "Bookmark", systemImage: "bookmark.fill")
                    }
                    Button { rename(note) } label: { Label("Rename", systemImage: "pencil") }.disabled(store.locked)
                    Button { sheet = .goto("") } label: { Label("Go to Note…", systemImage: "arrow.right.circle") }
                    Section {
                        Button(role: .destructive) { store.asking = .deleteNote(note.id) } label: { Label("Delete Note", systemImage: "trash") }
                    }
                } label: { Label("More", systemImage: "ellipsis.circle") }
                .accessibilityIdentifier("note-more")
            }
            Button { store.newNote() } label: { Label("New Note", systemImage: "square.and.pencil") }
                .disabled(store.save == .failed || store.conflict)
        }
    }

    // MARK: Reading

    private func reader(_ note: Note) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text(Rules.edited(note.updated)).font(.caption).foregroundStyle(.secondary).frame(maxWidth: .infinity)
                Text(note.title).font(.title.bold()).fixedSize(horizontal: false, vertical: true)
                    .accessibilityAddTraits(.isHeader)
                let tags = Rules.tags(note.body)
                if !tags.isEmpty {
                    FlowLayout(spacing: 8) {
                        ForEach(tags, id: \.self) { tag in
                            Button("#" + tag) { store.showTag(tag) }
                                .font(.subheadline).lineLimit(1).truncationMode(.tail)
                                .padding(.horizontal, 10).padding(.vertical, 4)
                                .background(Color.accentColor.opacity(0.12), in: Capsule())
                                .accessibilityLabel("Tag " + tag)
                        }
                    }
                }
                if note.body.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                    ContentUnavailableView("Nothing Written", systemImage: "pencil",
                                           description: Text("Tap Edit to write this note in Markdown."))
                } else {
                    MarkdownView(note: note).padding(.top, 4)
                }
                LinkedFrom(note: note).padding(.top, 16)
            }
            .padding(.horizontal, 20)
            .padding(.top, 8).padding(.bottom, 32)
        }
        .background(Color(.systemBackground))
        .environment(\.openURL, OpenURLAction { url in
            switch url.scheme {
            case "note": store.follow(url.host(percentEncoded: false) ?? ""); return .handled
            case "tag": store.showTag(url.host(percentEncoded: false) ?? ""); return .handled
            case "task": if let line = Int(url.host() ?? "") { store.toggleTask(note.id, line: line) }; return .handled
            default: return .systemAction   // a web link opens in the browser, never in the app (stories/003)
            }
        })
    }

    // MARK: Writing

    private func writer(_ note: Note) -> some View {
        @Bindable var store = store
        let titleProblem = store.draftTitle.isEmpty ? nil : store.titleProblem(store.draftTitle, for: note.id)
        let renaming = !store.draftTitle.isEmpty && store.draftTitle.trimmingCharacters(in: .whitespaces) != note.title
        let following = store.linksChanging(note.id)
        return VStack(alignment: .leading, spacing: 6) {
            status.frame(maxWidth: .infinity)
            TextField(note.title, text: $store.draftTitle, axis: .vertical)
                .font(.title.bold())
                .focused($focus, equals: .title)
                .submitLabel(.next)
                .onSubmit { focus = .text }
                .accessibilityLabel("Title")
            // The title can't be used: one sentence says why, and nothing is renamed (stories/010).
            if let titleProblem {
                Text(titleProblem).font(.footnote).foregroundStyle(.red)
            } else if renaming && following > 0 {
                Text(following == 1 ? "Links in 1 other note will follow the new title." : "Links in \(following) other notes will follow the new title.")
                    .font(.footnote).foregroundStyle(.secondary)
            }
            TextEditor(text: $store.draft)
                .font(.body.monospaced())
                .focused($focus, equals: .text)
                .scrollContentBackground(.hidden)
                .padding(.horizontal, -5)
                .accessibilityLabel("Markdown")
                // Kept without saving: about 0.8 s after typing stops (stories/002). Typing again after a failed save
                // tries again (stories/016).
                .onChange(of: store.draft) { _, text in
                    guard !store.conflict else { return }
                    store.save = .saving
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) {
                        guard store.draft == text, store.save == .saving, let id = store.selection,
                              let i = store.notes.firstIndex(where: { $0.id == id }) else { return }
                        if text.count <= Rules.maxBody { store.notes[i].body = text; store.notes[i].updated = Date() }
                        store.save = .saved
                    }
                }
        }
        .padding(.horizontal, 20)
        .padding(.top, 8)
        .background(Color(.systemBackground))
        .onChange(of: focus) { old, new in if old == .title && new != .title { commitTitle(note) } }
    }

    /// Whether what is written is kept, where reading shows the date (stories/002 and 016).
    @ViewBuilder private var status: some View {
        let count = store.draft.count
        let counted = count >= Rules.warnBody ? " · \(count.formatted()) of \(Rules.maxBody.formatted()) characters" : ""
        switch store.conflict ? .failed : store.save {
        case .failed where store.conflict:
            Text("Not Saved. This note changed somewhere else.").font(.caption).foregroundStyle(.red)
        case .failed:
            Text("Not Saved. VOS didn’t answer; keep typing to try again.").font(.caption).foregroundStyle(.red)
                .multilineTextAlignment(.center)
        case .saving:
            Text("Saving…" + counted).font(.caption).foregroundStyle(.secondary)
        case .saved:
            if count > Rules.maxBody {
                Text("Not Saved. A note holds at most \(Rules.maxBody.formatted()) characters" + counted).font(.caption).foregroundStyle(.red)
            } else {
                Text("Saved" + counted).font(.caption).foregroundStyle(.secondary)
            }
        }
    }

    private func focusSoon(_ field: Field) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { focus = field }
    }

    private func commitTitle(_ note: Note) {
        let title = store.draftTitle.trimmingCharacters(in: .whitespaces)
        if !title.isEmpty, title != note.title, store.titleProblem(title, for: note.id) == nil { store.rename(note.id, to: title) }
    }

    private func rename(_ note: Note) {
        store.draft = note.body
        store.draftTitle = note.title
        store.writing = true
        focusSoon(.title)
    }

    private func finish() {
        focus = nil
        store.finishWriting()
    }

    private func keepMine() {
        if let id = store.selection, let i = store.notes.firstIndex(where: { $0.id == id }) { store.notes[i].body = store.draft }
        store.conflict = false
        store.save = .saved
    }
}

/// The notes that link here, each with the line that mentions it (stories/005), as a plain list under the text.
struct LinkedFrom: View {
    @Environment(Store.self) private var store
    let note: Note

    var body: some View {
        let links = store.backlinks(note)
        VStack(alignment: .leading, spacing: 0) {
            Text("Linked From").font(.footnote.weight(.semibold)).foregroundStyle(.secondary).textCase(.uppercase)
                .padding(.bottom, 8)
                .accessibilityAddTraits(.isHeader)
            Divider()
            if links.isEmpty {
                Text("No other note links here. Write [[\(note.title)]] in a note to link to this one.")
                    .font(.subheadline).foregroundStyle(.secondary).padding(.vertical, 10)
            }
            ForEach(links) { link in
                Button { store.open(link.note.id) } label: {
                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(link.note.title).font(.body).foregroundStyle(Color.primary).lineLimit(1)
                            Text(link.line).font(.subheadline).foregroundStyle(.secondary).lineLimit(2)
                                .multilineTextAlignment(.leading)
                        }
                        Spacer(minLength: 8)
                        Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                    }
                    .padding(.vertical, 8)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityElement(children: .combine)
                Divider()
            }
        }
    }
}

/// Lays its children out in lines, wrapping when a line is full (the note's tags).
struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? .infinity
        var x: CGFloat = 0, y: CGFloat = 0, line: CGFloat = 0, widest: CGFloat = 0
        for view in subviews {
            let size = view.sizeThatFits(ProposedViewSize(width: width, height: nil))
            if x > 0 && x + size.width > width { x = 0; y += line + spacing; line = 0 }
            x += size.width + spacing
            line = max(line, size.height)
            widest = max(widest, min(x - spacing, width))
        }
        return CGSize(width: widest, height: y + line)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX, y = bounds.minY, line: CGFloat = 0
        for view in subviews {
            let size = view.sizeThatFits(ProposedViewSize(width: bounds.width, height: nil))
            if x > bounds.minX && x + size.width > bounds.maxX { x = bounds.minX; y += line + spacing; line = 0 }
            view.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(width: min(size.width, bounds.width), height: size.height))
            x += size.width + spacing
            line = max(line, size.height)
        }
    }
}
