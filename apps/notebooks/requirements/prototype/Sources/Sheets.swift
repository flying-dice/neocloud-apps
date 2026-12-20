// The sheets: Go to Note (stories/008) and New Notebook (stories/013). Each is a small page of its own with Cancel at
// the leading edge, as iOS 18 Reminders' New List is.
import SwiftUI

/// Go to Note: a field that finds a note by its title, or makes one. The best match is first and opens on Return.
struct GotoNoteView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State var query: String
    @Binding var sheet: SheetRoute?

    var body: some View {
        let matches = Rules.goto(query, in: store.notebookNotes)
        let typed = query.trimmingCharacters(in: .whitespaces)
        let canMake = !typed.isEmpty && store.note(titled: typed) == nil && store.titleProblem(typed, for: -1) == nil
        NavigationStack {
            List {
                if !matches.isEmpty || canMake {
                    Section {
                        ForEach(Array(matches.enumerated()), id: \.element.id) { index, note in
                            Button { open(note.id) } label: {
                                HStack {
                                    Label { Text(note.title).lineLimit(1).foregroundStyle(Color.primary) } icon: { Image(systemName: "note.text") }
                                    Spacer(minLength: 8)
                                    // The first match opens on Return.
                                    if index == 0 { Text("Return").font(.footnote).foregroundStyle(Color(.secondaryLabel)) }
                                }
                            }
                        }
                        if canMake {
                            Button { make(typed) } label: { Label("Make “\(typed)”", systemImage: "plus") }
                        }
                    } header: {
                        Text(typed.isEmpty ? "Recent" : "Notes")
                    }
                }
            }
            .listStyle(.insetGrouped)
            .overlay {
                if store.notebookNotes.isEmpty && typed.isEmpty {
                    ContentUnavailableView("No Notes", systemImage: "note.text",
                                           description: Text("\(store.openNotebook.name) is empty. Type a title to make its first note."))
                }
            }
            .safeAreaInset(edge: .top, spacing: 0) {
                PageSearchBar(text: $query, placeholder: "Find or make a note", focused: true) {
                    if let first = matches.first { open(first.id) } else if canMake { make(typed) }
                }
                .padding(.horizontal, 8).background(Color(.systemGroupedBackground))
            }
            .navigationTitle("Go to Note")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } } }
        }
    }

    private func open(_ id: Int) { dismiss(); store.open(id) }
    private func make(_ title: String) { dismiss(); store.newNote(titled: title) }
}

/// New Notebook: a name no other notebook has. While the name can't be used, one sentence says why and Done stays off
/// (Done, as iOS 18 Reminders' New List confirms).
struct NewNotebookView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State var name: String
    @FocusState private var focused: Bool

    var body: some View {
        let problem = name.isEmpty ? nil : Rules.notebookProblem(name, others: store.notebooks.map(\.name))
        NavigationStack {
            Form {
                Section {
                    TextField("Name", text: $name).focused($focused).submitLabel(.done)
                        .onSubmit { if problem == nil && !name.isEmpty { add() } }
                } footer: {
                    if let problem { Text(problem).foregroundStyle(.red) }
                    else { Text("A notebook keeps its notes, their links and tags apart from other notebooks.") }
                }
            }
            .navigationTitle("New Notebook")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { add() }.fontWeight(.semibold).disabled(problem != nil || name.trimmingCharacters(in: .whitespaces).isEmpty)
                }
            }
            .onAppear { DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { focused = true } }
        }
    }

    private func add() { store.addNotebook(name); dismiss() }
}
