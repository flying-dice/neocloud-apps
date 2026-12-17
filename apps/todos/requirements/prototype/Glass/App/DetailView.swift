import SwiftUI

/// The Todo pane. Every edit is saved at once (decision 004) and addressed by
/// the todo's identity, so an agent change elsewhere never redirects an edit.
struct DetailView: View {
    let ref: TodoRef
    @Environment(Board.self) private var board
    @State private var title = ""
    @State private var notes = ""
    @State private var titleMessage: String?
    @State private var notesMessage: String?
    @State private var loaded = false
    @State private var dueSheet = false
    @State private var restoringTitle = false
    /// The title when editing began. Each keystroke is saved, so erasing passes through partial titles.
    @State private var titleAtFocus: String?
    @FocusState private var titleFocused: Bool
    @FocusState private var notesFocused: Bool

    var body: some View {
        Group {
            if let todo = board.todo(ref) {
                form(todo)
            } else {
                ContentUnavailableView("No Todo Selected", systemImage: "checklist")
            }
        }
        .navigationTitle("Todo")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func form(_ todo: Todo) -> some View {
        Form {
            Section {
                TextField("Title", text: $title, axis: .vertical)
                    .font(.body.weight(.semibold))
                    .focused($titleFocused)
                    .frame(minHeight: 44)
                    .onChange(of: title) { _, new in saveTitle(new) }
                    .onChange(of: titleFocused) { _, now in
                        if now {
                            board.composerFocus = nil
                            titleAtFocus = board.todo(ref)?.title
                        } else {
                            restoreBlankTitle()
                        }
                    }
                    // Closing the pane mid-edit (Back, selection change) also restores a blank title.
                    .onDisappear { restoreBlankTitle() }
                    .accessibilityIdentifier("detailTitle")
            } footer: {
                if let titleMessage { Text(titleMessage).foregroundStyle(.red) }
            }
            Section {
                TextField("Notes", text: $notes, axis: .vertical)
                    .lineLimit(3...8)
                    .focused($notesFocused)
                    .onChange(of: notesFocused) { _, now in if now { board.composerFocus = nil } }
                    .onChange(of: notes) { _, new in
                        notesMessage = board.setNotes(ref, new) ? nil : "Notes can have up to 2,000 characters."
                    }
                    .accessibilityIdentifier("detailNotes")
            } header: {
                Text("Notes")
            } footer: {
                if let notesMessage { Text(notesMessage).foregroundStyle(.red) }
            }
            Section {
                Button { dueSheet = true } label: {
                    LabeledContent("Due") {
                        if let due = todo.due {
                            let overdue = board.isOverdue(todo)
                            Text(board.dayText(due))
                                .fontWeight(overdue ? .semibold : .regular)
                                .foregroundStyle(overdue ? Color.red : .secondary)
                        } else {
                            Text("None").foregroundStyle(.secondary)
                        }
                    }
                    .foregroundStyle(.primary)
                    .frame(minHeight: 44)
                    .contentShape(.rect)
                }
                .accessibilityIdentifier("detailDue")
                Toggle("Flagged", isOn: Binding { board.todo(ref)?.flagged ?? false } set: { board.setFlag(ref, $0) })
                    .frame(minHeight: 44)
                    .accessibilityIdentifier("detailFlag")
                LabeledContent("List", value: board.list(todo.listID)?.name ?? "")
            }
            Section {
                Button(role: .destructive) { board.delete(ref) } label: {
                    Text("Delete Todo")
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                        .contentShape(.rect)
                }
                .accessibilityIdentifier("detailDelete")
            }
        }
        .sheet(isPresented: $dueSheet) { DueSheet(ref: ref, initial: todo.due) }
        .onAppear {
            if !loaded { title = todo.title; notes = todo.notes; titleAtFocus = todo.title; loaded = true }
        }
    }

    private func saveTitle(_ new: String) {
        // The restore itself is not a user edit, so its message stays until the next one.
        if restoringTitle { restoringTitle = false; return }
        if new.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            titleMessage = "A todo needs a title."
        } else if new.count > Limits.title {
            titleMessage = "A title can have up to 500 characters."
        } else {
            titleMessage = board.rename(ref, new) ? nil : titleMessage
        }
    }

    /// Story 004: a blank title is not saved and the title from before the edit comes back,
    /// in the model and the field. The message stays until the next edit.
    private func restoreBlankTitle() {
        defer { titleAtFocus = nil }
        guard title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              let original = titleAtFocus ?? board.todo(ref)?.title else { return }
        board.rename(ref, original)
        restoringTitle = true
        title = original
        titleMessage = "A todo needs a title."
    }
}

/// Story 005: Today, Tomorrow, Next Week, a month of days and Clear Date. Save keeps, Cancel keeps nothing.
struct DueSheet: View {
    let ref: TodoRef
    @Environment(Board.self) private var board
    @Environment(\.dismiss) private var dismiss
    /// The staged day. Nil shows "No date" until Save.
    @State private var day: Date?

    init(ref: TodoRef, initial: Date?) {
        self.ref = ref
        _day = State(initialValue: initial)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    HStack {
                        shortcut("Today", 0)
                        shortcut("Tomorrow", 1)
                        shortcut("Next Week", 7)
                    }
                }
                Section {
                    LabeledContent("Chosen", value: day.map { board.dayText($0) } ?? "No date")
                        .accessibilityIdentifier("dueChosen")
                    DatePicker("Day", selection: Binding { day ?? board.today } set: { day = $0 },
                               displayedComponents: .date)
                        .datePickerStyle(.graphical)
                        .accessibilityIdentifier("dueMonth")
                }
                Section {
                    // Staged like any other choice. Only Save commits it.
                    Button("Clear Date", role: .destructive) { day = nil }
                        .frame(minHeight: 44)
                        .disabled(day == nil)
                        .accessibilityIdentifier("dueClear")
                }
            }
            .navigationTitle("Due")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }.accessibilityIdentifier("dueCancel")
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        board.setDue(ref, day)
                        dismiss()
                    }
                    .accessibilityIdentifier("dueSave")
                }
            }
        }
        .presentationDetents([.large])
    }

    private func shortcut(_ name: String, _ offset: Int) -> some View {
        let target = board.day(offset)
        let chosen = day.map { board.calendar.isDate($0, inSameDayAs: target) } ?? false
        return Button { day = target } label: {
            Text(name)
                .font(.subheadline.weight(.semibold))
                .frame(maxWidth: .infinity, minHeight: 44)
        }
        .buttonStyle(.bordered)
        .tint(chosen ? .accentColor : .secondary)
        .accessibilityAddTraits(chosen ? .isSelected : [])
        .accessibilityIdentifier("due-\(name)")
    }
}
