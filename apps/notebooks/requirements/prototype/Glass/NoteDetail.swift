import SwiftUI

struct NoteDetail: View {
    @Environment(Store.self) private var store
    let compact: Bool
    let roomy: Bool
    @FocusState private var editing: Bool
    @State private var choice: Choice?
    @State private var short = false   // < 300 pt tall (landscape phone with keyboard)
    @Environment(\.scenePhase) private var phase

    enum Choice: Identifiable { case mine, theirs; var id: Self { self } }

    var body: some View {
        Group {
            if let note = store.current {
                VStack(spacing: 0) {
                    Banners(choice: $choice, short: short)
                    // Opacity alone can leave the inactive editor in the hit-test tree.
                    if store.mode == .read {
                        Reader(note: note).id(note.id)
                            .safeAreaInset(edge: .bottom, spacing: 0) { ModeRail(short: short) }
                    } else {
                        editor(note).id(note.id)
                            .onAppear { editing = store.theirs == nil }
                        if !roomy { ModeRail(short: short) }
                    }
                }
            } else {
                ContentUnavailableView(store.notes.isEmpty ? "No notes yet" : "No note open", systemImage: "book.closed",
                                       description: Text("Choose a note in Studio or start a new one."))
            }
        }
        .safeAreaInset(edge: .top, spacing: 0) { topBar }
        .background(Color(.systemBackground))
        .onGeometryChange(for: Bool.self) { $0.size.height < 300 } action: { short = $0 }
        .onChange(of: store.mode) { _, m in editing = m == .write && store.theirs == nil }
        .onChange(of: store.selected) { _, _ in editing = store.mode == .write && store.theirs == nil }
        .onChange(of: store.pane) { _, p in if p != .note && compact { editing = false } }
        // Conflict: drop the keyboard so the notice and both choices stay reachable.
        .onChange(of: store.theirs != nil) { _, c in if c { editing = false } else { choice = nil } }
        .onChange(of: phase) { _, p in if p != .active { choice = nil } }
        .alert(choice == .mine ? "Keep your version?" : "Use their version?",
                            isPresented: Binding(get: { choice != nil }, set: { if !$0 { choice = nil } }),
                            presenting: choice) { c in
            if c == .mine {
                Button("Keep Mine", role: .destructive) { store.keepMine() }
            } else {
                Button("Use Theirs", role: .destructive) { store.useTheirs() }
            }
            Button("Cancel", role: .cancel) {}
        } message: { c in
            let t = store.current?.title ?? "this note"
            Text(c == .mine ? "Your text replaces the other change to “\(t)”."
                            : "Your unsaved edits to “\(t)” will be dropped.")
        }
    }

    private var topBar: some View {
        HStack(spacing: 8) {
            if compact {
                GlassIcon(symbol: "chevron.backward", label: "Notes", id: "note.back") { store.back() }
                if store.installed { LauncherMenu() }
            }
            // The iPad keyboard can temporarily cover the lower inset on rotation.
            if roomy && store.mode == .write {
                ModeRail(short: true)
            } else if short, let note = store.current {
                // Compact single-row header: notebook + title.
                Text("Studio · \(note.title)").fontWeight(.semibold)
                    .font(.subheadline).lineLimit(1)
                    .accessibilityIdentifier("note.shortTitle")
            }
            Spacer(minLength: 0)
            if let note = store.current {
                HStack(spacing: 0) {
                    Button { store.toggleBookmark() } label: {
                        Image(systemName: note.bookmarked ? "star.fill" : "star")
                            .frame(width: 44, height: 44).contentShape(.rect)
                    }
                    .accessibilityLabel(note.bookmarked ? "Remove bookmark" : "Bookmark")
                    .accessibilityIdentifier("note.bookmark")
                    Menu { overflow } label: {
                        Image(systemName: "ellipsis").frame(width: 44, height: 44).contentShape(.rect)
                    }
                    .accessibilityLabel("More").accessibilityIdentifier("note.more")
                }
                .font(.system(size: 18, weight: .semibold)).foregroundStyle(Color.brand).buttonStyle(.plain)
                .padding(.horizontal, 4)
                .glassEffect(.regular.interactive(), in: .capsule)
            }
        }
        .padding(.horizontal, 16).padding(.vertical, short ? 0 : 6)
    }

    @ViewBuilder private var overflow: some View {
        Section("Simulate") {
            Button("Outside Change", systemImage: "arrow.triangle.2.circlepath") { store.outsideChange(stage: false) }
            Button("Conflict Demo (Stages Local Edit)", systemImage: "exclamationmark.2") { store.outsideChange(stage: true) }
        }
        .disabled(store.locked)
        Section("Failure Demos") {
            Toggle("Fail Next Save", systemImage: "icloud.slash",
                   isOn: Binding(get: { store.failNextSave }, set: { store.failNextSave = $0 }))
            Toggle("Fail Next Tick", systemImage: "xmark.square",
                   isOn: Binding(get: { store.failNextTick }, set: { store.failNextTick = $0 }))
        }
    }

    private func editor(_ note: Note) -> some View {
        let lines = store.draft.components(separatedBy: "\n").count, chars = store.draft.count
        return VStack(alignment: .leading, spacing: 4) {
            if !short || roomy {
                HStack(spacing: 6) {
                    NotebookMark()
                    Text("·  Markdown").font(.footnote).foregroundStyle(Color.dim)
                }
                Text(note.title).font(.title2.bold()).lineLimit(2)
            }
            Text("\(lines) \(lines == 1 ? "line" : "lines") · \(chars) \(chars == 1 ? "character" : "characters")")
                .font(.caption).monospacedDigit()
                .foregroundStyle(store.overLimit ? Color.primary : Color.dim)
                .accessibilityIdentifier("note.counts")
            TextEditor(text: Binding(get: { store.draft }, set: { store.type($0, for: note.id) }))
                .font(.system(.body, design: .monospaced))
                .scrollContentBackground(.hidden)
                .contentMargins(.bottom, 16, for: .scrollContent)
                .focused($editing)
                .padding(.horizontal, -5)
                .accessibilityLabel("Markdown text of \(note.title)")
                .autocorrectionDisabled()
                .accessibilityIdentifier("note.editor")
        }
        .padding(.horizontal, 24).padding(.top, short ? 0 : 4)
        .frame(maxWidth: 720).frame(maxWidth: .infinity)
    }
}

/// Note-specific messages. Solid, hairline-bound, never glass.
struct Banners: View {
    @Environment(Store.self) private var store
    @Binding var choice: NoteDetail.Choice?
    let short: Bool

    var body: some View {
        if store.message != nil || store.theirs != nil {
            ViewThatFits(in: .vertical) {
                content
                ScrollView { content }.frame(maxHeight: short ? 110 : 220)   // Bounded on short screens.
            }
            .background(Color(.secondarySystemBackground))
            .overlay(alignment: .bottom) { Divider() }
        }
    }

    private var content: some View {
            VStack(alignment: .leading, spacing: 10) {
                if let m = store.message {
                    Label(m, systemImage: store.messageIsError ? "exclamationmark.triangle.fill" : "arrow.triangle.2.circlepath")
                        .font(.subheadline)
                        .foregroundStyle(store.messageIsError ? Color.warning : Color.primary)
                        .fixedSize(horizontal: false, vertical: true)
                        .accessibilityElement(children: .ignore).accessibilityLabel(m)
                        .accessibilityIdentifier("note.message")
                }
                if store.theirs != nil {
                    ViewThatFits(in: .horizontal) {
                        HStack(spacing: 10) { buttons }
                        VStack(alignment: .leading, spacing: 6) { buttons }
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 24).padding(.vertical, short ? 6 : 12)
    }

    @ViewBuilder private var buttons: some View {
        choiceButton("Keep Mine", prominent: true, id: "conflict.keepMine") { choice = .mine }
        choiceButton("Use Theirs", prominent: false, id: "conflict.useTheirs") { choice = .theirs }
    }

    private func choiceButton(_ title: String, prominent: Bool, id: String, _ action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title).font(.subheadline.weight(.semibold))
                .padding(.horizontal, 16).frame(minWidth: 44, minHeight: 44)
                .foregroundStyle(prominent ? Color.primary : Color.brand)
                .background(prominent ? Color.brand.opacity(0.18) : Color.clear, in: .capsule)
                .overlay(Capsule().strokeBorder(Color.brand.opacity(0.5), lineWidth: prominent ? 0 : 1))
                .contentShape(.capsule)
        }
        .buttonStyle(.plain)
        .accessibilityIdentifier(id)
    }
}

/// Pinned Read/Write rail: one glass capsule, flat segments, save status.
/// Reader bottom inset, below compact and split editors, or in the three-column editor header.
struct ModeRail: View {
    @Environment(Store.self) private var store
    let short: Bool

    var body: some View {
        // At AX sizes, icons drop first so Read / Write stay legible.
        ViewThatFits(in: .horizontal) {
            rail(icons: true, statusText: true)
            rail(icons: false, statusText: true)
            rail(icons: false, statusText: false)
        }
        .padding(.horizontal, 12).padding(.bottom, short ? 2 : 8)
    }

    private func rail(icons: Bool, statusText: Bool) -> some View {
        HStack(spacing: 2) {
            segment(.read, "book", icons)
            segment(.write, "square.and.pencil", icons)
            Divider().frame(height: 22).padding(.horizontal, 6)
            HStack(spacing: 6) {
                glyph(status.1)
                if statusText { Text(status.0).lineLimit(1) }
            }
            .font(.footnote.weight(.medium))
            .foregroundStyle(store.saveState == .failed || store.overLimit ? Color.warning : Color.dim)
            .padding(.trailing, 12).frame(minHeight: 44)
            .accessibilityElement(children: .ignore).accessibilityLabel(status.0)
            .accessibilityIdentifier("save.status")
        }
        .padding(4)
        .fixedSize()
        .glassEffect(.regular.interactive(), in: .capsule)
    }

    private func glyph(_ s: String) -> some View {
        Image(systemName: s).font(.system(size: 17)).frame(width: 22, height: 22)
    }

    private var status: (String, String) {
        if store.theirs != nil { return ("Paused", "pause.circle") }
        switch store.saveState {
        case .saved: return ("Saved", "checkmark.circle")
        case .pending: return ("Edited", "pencil.circle")
        case .saving: return ("Saving…", "arrow.up.circle")
        case .failed: return (store.overLimit ? "Too long" : "Couldn’t save", "exclamationmark.circle")
        }
    }

    private func segment(_ m: Mode, _ symbol: String, _ icon: Bool) -> some View {
        let on = store.mode == m
        return Button { store.setMode(m) } label: {
            HStack(spacing: 6) {
                if icon { glyph(symbol) }
                Text(m.rawValue).lineLimit(1)
            }
            .font(.subheadline.weight(on ? .semibold : .regular))
            .padding(.horizontal, 14).frame(minHeight: 44)
            .foregroundStyle(Color.primary)
            .background(on ? Color.brand.opacity(0.18) : Color.clear, in: .capsule)
            .overlay(Capsule().strokeBorder(Color.brand.opacity(on ? 0.45 : 0), lineWidth: 1))
            .contentShape(.capsule)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(m.rawValue)
        .accessibilityAddTraits(on ? .isSelected : [])
        .accessibilityIdentifier("mode.\(m.rawValue.lowercased())")
    }
}
