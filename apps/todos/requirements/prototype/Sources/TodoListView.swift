// The second column: one list or gathering, as iOS 18 Reminders shows a list, in the house style. A checklist: rows on
// white, edge to edge (STYLE-GUIDE rule 10), each with its circle to tick it off, its title over a grey line (its day,
// its list in a gathering, the start of its notes; rule 11) and its flag. Adding is in place, as Reminders: a new row at
// the foot with its field focused; Return adds it and starts the next, Done ends (developer docs, Reminders pattern).
import SwiftUI

struct TodoListView: View {
    @Environment(Store.self) private var store
    @Binding var sheet: SheetRoute?
    /// The window shows the todo beside the list (an iPad): New Todo sits top right of the todo's panel (rule 20).
    var wide = false
    @FocusState private var focused: Bool
    @Environment(\.expansion) private var expansion

    var body: some View {
        @Bindable var store = store
        let place = store.place ?? .smart(.today)
        let todos = store.failed ? [] : store.todos(in: place)
        let canAdd = !store.failed && store.targetList(place) != nil
        let smart = if case .smart = place { true } else { false }
        List(selection: $store.todoID) {
            // One section, so the bar ends cleanly (rule 2): no hairline above the first row.
            Section {
                ForEach(todos) { todo in
                    TodoRow(todo: todo, showList: smart)
                        .tag(todo.id)
                        // Swipe left: Delete (a full swipe deletes, asking nothing; decision 005) and Flag, as Reminders.
                        .swipeActions(edge: .trailing, allowsFullSwipe: true) {
                            Button(role: .destructive) { store.delete(todo.id) } label: { Label("Delete", systemImage: "trash") }
                            if !todo.done {
                                Button { store.setFlag(todo.id, !todo.flagged) } label: {
                                    Label(todo.flagged ? "Unflag" : "Flag", systemImage: "flag.fill")
                                }
                                .tint(.orange)
                            }
                        }
                        // A long press: Reminders' row menu, for what this app does.
                        .contextMenu {
                            Button { store.toggleDone(todo.id) } label: {
                                Label(todo.done ? "Restore" : "Mark as Completed", systemImage: todo.done ? "circle" : "checkmark.circle")
                            }
                            if !todo.done {
                                Button { store.setFlag(todo.id, !todo.flagged) } label: {
                                    Label(todo.flagged ? "Unflag" : "Flag", systemImage: "flag")
                                }
                            }
                            Button(role: .destructive) { store.delete(todo.id) } label: { Label("Delete", systemImage: "trash") }
                        }
                }
                if store.adding && canAdd {
                    NewTodoRow(draft: $store.draft, focused: $focused, color: store.color(place), submit: submit)
                }
            }
            .listSectionSeparator(.hidden, edges: .top)
        }
        .listStyle(.plain)
        .overlay { unavailable(place, empty: todos.isEmpty) }
        .navigationTitle(store.title(place))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            // The list's colour tints its title and its add button, not the back button (style guide, Lists).
            ToolbarItem(placement: .principal) {
                Text(store.title(place)).font(.headline).foregroundStyle(titleColor(place)).accessibilityAddTraits(.isHeader)
            }
            if wide, let toggleSidebar = expansion.toggleSidebar {
                ToolbarItem(placement: .topBarLeading) {
                    Button(action: toggleSidebar) {
                        Label(expansion.sidebarShown ? "Hide Sidebar" : "Show Sidebar", systemImage: "sidebar.left")
                    }
                }
            }
            ToolbarItemGroup(placement: .primaryAction) {
                if store.adding && !wide {
                    // Off while the title is refused, so what was typed is never lost (story 002).
                    Button("Done") { store.finishAdding() }.fontWeight(.semibold).disabled(store.draftRefused)
                } else {
                    if case .list(let id) = place {
                        Menu {
                            Button { sheet = .listInfo(id) } label: { Label("Show List Info", systemImage: "info.circle") }
                            if store.canDeleteLists {
                                Section {
                                    Button(role: .destructive) { store.deletingList = id } label: { Label("Delete List", systemImage: "trash") }
                                }
                            }
                        } label: { Label("More", systemImage: "ellipsis.circle") }
                    }
                    // The primary action, outermost (rule 4); on iPad it is top right of the todo's panel (rule 20).
                    if !wide && canAdd {
                        Button { store.adding = true } label: { Label("New Todo", systemImage: "plus") }
                            .tint(store.color(place))
                    }
                }
            }
        }
        .onChange(of: store.adding) { _, adding in
            if adding { DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { focused = true } }
        }
        .onAppear { if store.adding { DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { focused = true } } }
    }

    /// The title's colour: the place's, except All (the label colour, as Reminders) and Completed (grey).
    private func titleColor(_ place: Place) -> Color {
        switch place {
        case .smart(.all): .primary
        case .smart(.completed): .secondary
        default: store.color(place)
        }
    }

    /// Return adds the todo and starts the next; Return on an empty row ends adding (Reminders).
    private func submit() {
        if store.submitDraft() { DispatchQueue.main.async { focused = true } }
    }

    @ViewBuilder private func unavailable(_ place: Place, empty: Bool) -> some View {
        if store.failed {
            // Story 009: as Chats' and Assistants' "… Didn't Load".
            ContentUnavailableView {
                Label("Todos Didn’t Load", systemImage: "exclamationmark.triangle")
            } description: {
                Text("The node didn’t answer. Check your connection, then try again.")
            } actions: {
                Button("Try Again") { store.failed = false }.buttonStyle(.bordered)
            }
        } else if store.lists.isEmpty {
            ContentUnavailableView {
                Label("No Lists", systemImage: "list.bullet")
            } description: {
                Text("Add a list to keep todos in.")
            } actions: {
                Button("Add List") { sheet = .newList }.buttonStyle(.bordered)
            }
        } else if empty && !store.adding {
            if place == .smart(.completed) {
                ContentUnavailableView("No Completed Todos", systemImage: "checkmark.circle",
                                       description: Text("Nothing has been completed yet."))
            } else {
                ContentUnavailableView("No Todos", systemImage: "checkmark.circle", description: Text("Tap + to add a todo."))
            }
        }
    }
}

/// A todo as a checklist row: the circle, the title over a grey line, and its flag.
struct TodoRow: View {
    @Environment(Store.self) private var store
    let todo: Todo
    /// In a gathering each todo names its list; in one of the person's lists it doesn't (story 001).
    var showList: Bool

    var body: some View {
        HStack(alignment: .top, spacing: 4) {
            CompleteButton(todo: todo)
            VStack(alignment: .leading, spacing: 2) {
                Text(todo.title).foregroundStyle(todo.done ? .secondary : .primary).lineLimit(3)
                if let line = secondLine { Text(line).font(.subheadline).lineLimit(1) }
            }
            .padding(.vertical, 11)
            Spacer(minLength: 0)
            if todo.flagged && !todo.done {
                Image(systemName: "flag.fill").font(.subheadline).foregroundStyle(.orange)
                    .padding(.top, 14).accessibilityLabel("Flagged")
            }
        }
        .listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 16))
        // The divider starts where the titles do, past the circle (as Reminders).
        .alignmentGuide(.listRowSeparatorLeading) { _ in 43 }
    }

    /// Its day (red once passed), its list in a gathering, then the start of its notes; grey.
    private var secondLine: AttributedString? {
        var parts: [AttributedString] = []
        if let due = todo.due {
            var day = AttributedString(store.dayText(due))
            day.foregroundColor = store.isOverdue(todo) ? .red : .secondary
            parts.append(day)
        }
        if showList, let list = store.list(todo.listID) {
            var name = AttributedString(list.name)
            name.foregroundColor = .secondary
            parts.append(name)
        }
        if !todo.notes.isEmpty {
            var notes = AttributedString(todo.notes.split(separator: "\n").first.map(String.init) ?? "")
            notes.foregroundColor = .secondary
            parts.append(notes)
        }
        guard var line = parts.first else { return nil }
        for part in parts.dropFirst() {
            var dot = AttributedString(" · ")
            dot.foregroundColor = .secondary
            line += dot + part
        }
        return line
    }
}

/// The circle that ticks a todo off, or in Completed brings it back: 44 points square (story 003). Drawn in the
/// secondary label colour, not Reminders' paler tertiary, so it meets 3:1 as a control in light (3.4:1) and dark (6.4:1).
struct CompleteButton: View {
    @Environment(Store.self) private var store
    let todo: Todo

    var body: some View {
        Button { withAnimation { store.toggleDone(todo.id) } } label: {
            Image(systemName: todo.done ? "checkmark.circle.fill" : "circle")
                .font(.system(size: 22, weight: .regular))
                .foregroundStyle(todo.done ? store.color(.list(todo.listID)) : Color(.secondaryLabel))
                .frame(width: 44, height: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(.borderless)
        .padding(.leading, -5)
        .accessibilityLabel(todo.done ? "Restore \(todo.title)" : "Complete \(todo.title)")
    }
}

/// The todo being added: an empty circle and its title field, focused (rule 16).
struct NewTodoRow: View {
    @Binding var draft: String
    var focused: FocusState<Bool>.Binding
    let color: Color
    let submit: () -> Void

    var body: some View {
        HStack(alignment: .top, spacing: 4) {
            Image(systemName: "circle").font(.system(size: 22)).foregroundStyle(Color(.secondaryLabel))
                .frame(width: 44, height: 44).padding(.leading, -5).accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                TextField("New Todo", text: $draft)
                    .focused(focused)
                    .submitLabel(.next)
                    .onSubmit(submit)
                    .tint(color)
                // Story 002: one sentence under the title, in red, inside the row (the row is the list's last).
                if draft.count > Limits.title {
                    Text("A title can have at most 500 characters.").font(.footnote).foregroundStyle(.red)
                }
            }
            .padding(.vertical, 11)
        }
        .listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 16))
        .alignmentGuide(.listRowSeparatorLeading) { _ in 43 }
    }
}
