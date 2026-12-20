// The sheets: New Todo (from the overview, as iOS 18 Reminders' New Reminder sheet) and a list's New List and List Info
// (as Reminders' New List: the list's icon in its colour, its name, the seven colours; the icon is the list's tile). Cancel leads, the confirming
// action trails and stays off until there is something to keep (measured on iOS 18.6).
import SwiftUI

struct NewTodoView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var title = ""
    @State private var notes = ""
    @State private var listID = 0
    @FocusState private var titleFocused: Bool

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Title", text: $title).focused($titleFocused).submitLabel(.next)
                    TextField("Notes", text: $notes, axis: .vertical).lineLimit(3...8).foregroundStyle(.secondary)
                } footer: {
                    if title.count > Limits.title { Text("A title can have at most 500 characters.").foregroundStyle(.red) }
                }
                Section {
                    // Decision 004: the first list to start with; the person can choose another.
                    Picker(selection: $listID) {
                        ForEach(store.lists) { list in Text(list.name).tag(list.id) }
                    } label: {
                        Label { Text("List") } icon: { Tile(symbol: "list.bullet", color: store.list(listID)?.colour.color ?? .blue) }
                    }
                }
            }
            .navigationTitle("New Todo")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Add") {
                        store.add(title, in: .list(listID), to: listID, notes: notes)
                        dismiss()
                    }
                    .fontWeight(.semibold)
                    .disabled(Store.titleProblem(title) != nil)
                }
            }
        }
        // Rule 16: a new todo opens ready to type (once the sheet is up, or the focus doesn't take).
        .onAppear { listID = store.lists.first?.id ?? 0; DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { titleFocused = true } }
    }
}

/// New List (no list yet) and List Info (a list's name and colour, story 015).
struct ListEditorView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let listID: Int?
    @State private var name = ""
    @State private var colour = ListColour.blue
    @FocusState private var nameFocused: Bool

    var body: some View {
        let problem = store.nameProblem(name, except: listID)
        let clean = name.trimmingCharacters(in: .whitespacesAndNewlines)
        NavigationStack {
            Form {
                Section {
                    VStack(spacing: 12) {
                        // The list's tile, as Lists and Details' List row show it (one shape per list): the kit's
                        // rounded-square tile at the size of Settings' header card, not Reminders' round icon.
                        Tile(symbol: "list.bullet", color: colour.color, size: 58)
                        TextField("List Name", text: $name)
                            .focused($nameFocused)
                            .multilineTextAlignment(.center)
                            .font(.title3.bold())
                            .foregroundStyle(colour.color)
                            .padding(.vertical, 12)
                            .background(Color(.tertiarySystemFill), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                            .submitLabel(.done)
                            .onSubmit { save() }
                        // A refused name: one sentence under the name, in red, as under every refused field here.
                        if let problem {
                            Text(problem.sentence).font(.footnote).foregroundStyle(.red)
                                .multilineTextAlignment(.center)
                        }
                    }
                    .padding(.vertical, 8)
                }
                Section {
                    // The seven colours in one row (story 007), 44 pt each: app-local until the user decides on a
                    // swatch row for the kit (the docs' colour well can't keep the choice to seven).
                    HStack(spacing: 0) {
                        ForEach(ListColour.allCases) { swatch in
                            Button { colour = swatch } label: {
                                Circle().fill(swatch.color).frame(width: 32, height: 32)
                                    .padding(3)
                                    .overlay { if swatch == colour { Circle().stroke(Color.secondary, lineWidth: 3) } }
                                    .frame(width: 44, height: 44)
                                    .contentShape(Rectangle())
                            }
                            .buttonStyle(.plain)
                            .frame(maxWidth: .infinity)
                            .accessibilityLabel(swatch.name)
                            .accessibilityAddTraits(swatch == colour ? .isSelected : [])
                        }
                    }
                    .padding(.vertical, 4)
                    .listRowInsets(EdgeInsets(top: 0, leading: 8, bottom: 0, trailing: 8))
                }
            }
            .navigationTitle(listID == nil ? "New List" : "List Info")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { save() }.fontWeight(.semibold).disabled(clean.isEmpty || problem != nil)
                }
            }
        }
        .onAppear {
            if let id = listID, let list = store.list(id) { name = list.name; colour = list.colour }
            else {
                colour = store.nextColour
                // A name typed in already (the spec's refused state, launch argument -name).
                name = store.pendingListName; store.pendingListName = ""
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { nameFocused = true }
            }
        }
    }

    private func save() {
        if let id = listID {
            if store.changeList(id, name: name, colour: colour) { dismiss() }
        } else if store.addList(name, colour: colour) != nil {
            // Story 007: the new list is open and ready for its first todo.
            dismiss()
        }
    }
}
