// The note: its text on the white page (rule 10), editable, with where it is filed and when it was edited above it.
// A deleted note reads but doesn't change, with Recover and Delete. Nothing open: "No Note Open".
import SwiftUI

struct NoteView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    let ask: (Question) -> Void
    let compose: () -> Void

    var body: some View {
        if let note = store.note(store.selection) {
            if note.deleted == nil {
                NoteEditor(note: note, compose: compose).id(note.id)
            } else {
                DeletedNoteView(note: note, ask: ask)
            }
        } else {
            ContentUnavailableView("No Note Open", systemImage: "note.text",
                                   description: Text("Choose a note, or start a new one."))
                .toolbar {
                    // iPad: compose top right of the rightmost panel, with a note open or none (rule 20).
                    if sizeClass == .regular {
                        ToolbarItem(placement: .primaryAction) { ComposeButton(compose: compose) }
                    }
                }
        }
    }
}

/// Compose: outermost at the trailing edge (rules 4 and 20); unavailable while Recently Deleted is shown (decision 007).
struct ComposeButton: View {
    @Environment(Store.self) private var store
    let compose: () -> Void
    var body: some View {
        Button(action: compose) { Label("New Note", systemImage: "square.and.pencil") }
            .keyboardShortcut("n")
            .disabled(store.place == .deleted)
    }
}

/// The expand button at the leading edge of the note's bar on iPad: the note fills the window, then the collapse arrows
/// bring the notes back (rule 19, story 015).
struct ExpandButton: View {
    @Environment(\.expansion) private var expansion
    var body: some View {
        if let toggle = expansion.toggle {
            Button(action: toggle) {
                Label(expansion.expanded ? "Exit Full Screen" : "Full Screen",
                      systemImage: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
            }
        }
    }
}

struct NoteEditor: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    let note: Note
    let compose: () -> Void
    @FocusState private var typing: Bool

    var body: some View {
        VStack(spacing: 0) {
            NoteMeta(note: note)
            // One plain text; its first line is its title (decision 002). The text wraps, never scrolling sideways.
            TextEditor(text: Binding(get: { store.note(note.id)?.text ?? "" }, set: { store.edit(note.id, $0) }))
                .font(.body)
                .focused($typing)
                .scrollContentBackground(.hidden)
                .padding(.horizontal, 11)
                .accessibilityLabel("Note")
        }
        .background(Color(.systemBackground))
        .scrollDismissesKeyboard(.interactively)
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar(removing: .sidebarToggle)
        .toolbar {
            if sizeClass == .regular {
                ToolbarItem(placement: .topBarLeading) { ExpandButton() }
            }
            ToolbarItemGroup(placement: .primaryAction) {
                // Left to right: ⋯, then compose, the outermost, typing or not (rules 4 and 20). No Done: the bar never
                // changes when the keyboard comes up, and the keyboard goes away by the system's own means, a drag
                // down the text (iPhone, above) or the keyboard's hide key (iPad) (decision 009).
                Menu { NoteMenu(note: note) } label: { Label("More", systemImage: "ellipsis.circle") }
                ComposeButton(compose: compose)
            }
        }
        // A new note opens ready to type (rule 16).
        .task {
            guard note.text.isEmpty else { return }
            try? await Task.sleep(for: .milliseconds(600))   // once the push has finished
            typing = true
        }
    }
}

/// Above the text: the folder and when the note was edited; how much of the limit it uses from 19,000 characters; or,
/// after a failed save, the failure and Try Again, in red, in the same place (decision 005).
struct NoteMeta: View {
    @Environment(Store.self) private var store
    let note: Note

    var body: some View {
        VStack(spacing: 4) {
            if store.saveFailed {
                HStack(spacing: 6) {
                    Image(systemName: "exclamationmark.triangle.fill").accessibilityHidden(true)
                    Text("Not saved. Your text is still here.")
                    Button("Try Again") { store.saveFailed = false }.fontWeight(.semibold)
                }
                .foregroundStyle(.red)
            } else {
                Text("\(store.folderName(note.folder)) · \(note.edited.formatted(date: .long, time: .shortened))")
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            if let usage = store.usage(note) {
                Text(usage).foregroundStyle(note.text.count >= Store.limit ? Color.red : Color.secondary)
            }
        }
        .font(.footnote)
        .multilineTextAlignment(.center)
        .padding(.horizontal, 16)
        .padding(.top, 8)
        .frame(maxWidth: .infinity)
    }
}

/// A deleted note: read, not changed, with when it was deleted and edited, Recover (the primary action) and Delete.
struct DeletedNoteView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    let note: Note
    let ask: (Question) -> Void

    var body: some View {
        ScrollView {
            VStack(spacing: 12) {
                VStack(spacing: 4) {
                    Text("Deleted \(note.deleted!.formatted(date: .long, time: .shortened))")
                    Text("Edited \(note.edited.formatted(date: .long, time: .shortened))")
                }
                .font(.footnote).foregroundStyle(.secondary).multilineTextAlignment(.center)
                .frame(maxWidth: .infinity)
                Text(note.text)
                    .textSelection(.enabled)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(.horizontal, 16)
            .padding(.top, 8)
        }
        .background(Color(.systemBackground))
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar(removing: .sidebarToggle)
        .toolbar {
            if sizeClass == .regular {
                ToolbarItem(placement: .topBarLeading) { ExpandButton() }
            }
            ToolbarItemGroup(placement: .primaryAction) {
                // Left to right: Delete, then Recover, the primary action; on iPad compose stays outermost, dimmed here.
                Button { ask(.deleteForever(note.id)) } label: { Label("Delete Now", systemImage: "trash") }
                Button("Recover") { store.recover(note.id) }
                if sizeClass == .regular { ComposeButton(compose: {}) }
            }
        }
    }
}
