// The third column (pushed on iPhone): a todo's details, as the rows of iOS 18 Reminders' Details sheet (title and
// notes; Date; Flag; List) on a page (decision 008), each change kept at once (decision 002). On iPad the bar holds the
// expand button at its leading edge and New Todo at its trailing edge (style guide rules 19 and 20).
import SwiftUI

struct TodoDetailView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.expansion) private var expansion

    var body: some View {
        Group {
            if let todo = store.todo(store.todoID) {
                TodoForm(todo: todo).id(todo.id)
            } else {
                ContentUnavailableView("No Todo Open", systemImage: "checkmark.circle",
                                       description: Text(store.lists.isEmpty ? "Add a list to keep todos in." : "Choose a todo from the list."))
            }
        }
        .navigationTitle(store.todoID == nil ? "" : "Details")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if sizeClass == .regular {
                // Only with a todo open, as Chats: expanding an empty state would fill the window with nothing.
                if let toggle = expansion.toggle, store.todo(store.todoID) != nil {
                    // As iPadOS Notes: expand to fill the window (hiding the list), and collapse back.
                    ToolbarItem(placement: .topBarLeading) {
                        Button(action: toggle) {
                            Label(expansion.expanded ? "Exit Full Screen" : "Full Screen",
                                  systemImage: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                        }
                    }
                }
                ToolbarItem(placement: .primaryAction) {
                    let place = store.place ?? .smart(.today)
                    if store.adding {
                        Button("Done") { store.finishAdding() }.fontWeight(.semibold).disabled(store.draftRefused)
                    } else {
                        Button { store.adding = true } label: { Label("New Todo", systemImage: "plus") }
                            .disabled(store.failed || store.targetList(place) == nil)
                    }
                }
            }
        }
    }
}

struct TodoForm: View {
    @Environment(Store.self) private var store
    let todo: Todo
    @State private var title: String
    @State private var notes: String
    @State private var titleProblem: String?
    @State private var titleBefore = ""
    @FocusState private var titleFocused: Bool

    init(todo: Todo) {
        self.todo = todo
        _title = State(initialValue: todo.title)
        _notes = State(initialValue: todo.notes)
    }

    var body: some View {
        @Bindable var store = store
        let list = store.list(todo.listID)
        Form {
            Section {
                VStack(alignment: .leading, spacing: 4) {
                TextField("Title", text: $title, axis: .vertical)
                    .focused($titleFocused)
                    .onChange(of: title) { _, new in
                        // Kept as typed; a blank title waits for the person to leave the field (story 004).
                        if new.count > Limits.title { titleProblem = "A title can have at most 500 characters." }
                        else if !new.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, new != store.todo(todo.id)?.title {
                            titleProblem = nil
                            store.rename(todo.id, new)
                        }
                    }
                    .onChange(of: titleFocused) { _, focused in
                        if focused { titleBefore = title; return }
                        // Left blank: the title from before this edit comes back (story 004).
                        if title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                            title = titleBefore
                            store.rename(todo.id, titleBefore)
                            titleProblem = "A todo needs a title."
                        }
                    }
                    // Story 004: one sentence beside the title, in red, inside its row, until the title is changed.
                    if let titleProblem {
                        Text(titleProblem).font(.footnote).foregroundStyle(.red)
                    }
                }
                VStack(alignment: .leading, spacing: 4) {
                    TextField("Notes", text: $notes, axis: .vertical)
                        .lineLimit(3...12)
                        .foregroundStyle(.secondary)
                        .onChange(of: notes) { _, new in store.setNotes(todo.id, new) }
                    if notes.count > Limits.notes {
                        Text("Notes can have at most 2,000 characters.").font(.footnote).foregroundStyle(.red)
                    }
                }
            }
            Section {
                // Reminders' Date: a switch, the day under its name, and the month's days below (measured on 18.6).
                Toggle(isOn: Binding(get: { todo.due != nil }, set: { on in
                    store.setDue(todo.id, on ? (todo.due ?? store.today) : nil)
                    withAnimation { store.calendarShown = on }
                })) {
                    Button { if todo.due != nil { withAnimation { store.calendarShown.toggle() } } } label: {
                        Label {
                            VStack(alignment: .leading, spacing: 1) {
                                Text("Due Date").foregroundStyle(.primary)
                                if let due = todo.due {
                                    Text(store.dayText(due)).font(.footnote)
                                        .foregroundStyle(store.isOverdue(todo) ? Color.red : Color.accentColor)
                                }
                            }
                        } icon: { Tile(symbol: "calendar", color: .red) }
                    }
                    .buttonStyle(.plain)
                }
                if let due = todo.due, store.calendarShown {
                    DatePicker("Due Date", selection: Binding(get: { due }, set: { store.setDue(todo.id, $0) }), displayedComponents: .date)
                        .datePickerStyle(.graphical)
                        .labelsHidden()
                }
                Toggle(isOn: Binding(get: { todo.flagged }, set: { store.setFlag(todo.id, $0) })) {
                    Label { Text("Flag") } icon: { Tile(symbol: "flag.fill", color: .orange) }
                }
            }
            if let list {
                Section {
                    // Shown, not changed (story 005).
                    LabeledContent {
                        Text(list.name)
                    } label: {
                        Label { Text("List") } icon: { Tile(symbol: "list.bullet", color: list.colour.color) }
                    }
                }
            }
            Section {
                // One step, asking nothing; Undo with ⌘Z or a shake (decision 005).
                Button("Delete Todo", role: .destructive) { store.delete(todo.id) }
            }
        }
        // The spec's refused state (-titlerefused): the title was left blank, so the one from before is back and says why.
        .onAppear {
            if store.titleRefusedShown { store.titleRefusedShown = false; titleProblem = "A todo needs a title." }
        }
    }
}
