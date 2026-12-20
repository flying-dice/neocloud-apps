// New Skill and Rename Skill, New File and Rename File: Contacts' small form sheet, Cancel and the action in the bar,
// the action unavailable until the form can be saved. A refusal is one sentence under its field, in red, saying the rule
// and giving an example, as Settings explains a field in its footer.
import SwiftUI

struct SkillNameSheet: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    /// Nil for a new skill; otherwise the skill being renamed.
    let skillID: Int?
    @State private var name: String
    @State private var description = ""
    @FocusState private var focused: Bool

    init(skillID: Int?, typed: String = "") {
        self.skillID = skillID
        _name = State(initialValue: typed)
    }

    var body: some View {
        let current = store.skill(skillID)?.name
        let nameError = Rules.nameError(name, taken: store.names.filter { $0 != current })
        let descriptionError = skillID == nil ? Rules.descriptionError(description) : nil
        // Done stays unavailable until the name changes, as Contacts' Done does.
        let ready = !name.isEmpty && name != current && nameError == nil && descriptionError == nil
        NavigationStack {
            Form {
                Section {
                    TextField("Name", text: $name)
                        .focused($focused)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .foregroundStyle(nameError == nil ? Color.primary : Color.red)
                } footer: {
                    Text(nameError ?? "Agents ask for a skill by its name: letters, digits, dots, underscores and hyphens, like release-check.")
                        .foregroundStyle(nameError == nil ? Color.secondary : Color.red)
                }
                if skillID == nil {
                    Section {
                        TextField("Description", text: $description, axis: .vertical).lineLimit(3...8)
                    } footer: {
                        Text(descriptionError ?? "Optional. Tells agents when to use the skill.")
                            .foregroundStyle(descriptionError == nil ? Color.secondary : Color.red)
                    }
                }
            }
            .navigationTitle(skillID == nil ? "New Skill" : "Rename Skill")
            .navigationBarTitleDisplayMode(.inline)
            .onAppear { name = name.isEmpty ? (current ?? "") : name; focused = true }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button(skillID == nil ? "Add" : "Done") {
                        if let skillID { store.renameSkill(skillID, to: name) } else { store.addSkill(name: name, description: description) }
                        dismiss()
                    }
                    .fontWeight(.semibold)
                    .disabled(!ready)
                }
            }
        }
        .presentationDetents([.medium, .large])
    }
}

struct FilePathSheet: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let skillID: Int
    /// Nil for a new file; otherwise the file being renamed.
    let fileID: Int?
    @Binding var sheet: SheetRoute?
    @State private var path = ""
    @FocusState private var focused: Bool

    var body: some View {
        let skill = store.skill(skillID)
        let current = skill?.files.first { $0.id == fileID }?.path
        let error = Rules.pathError(path, taken: (skill?.files.map(\.path) ?? []).filter { $0 != current })
        NavigationStack {
            Form {
                Section {
                    TextField("Path", text: $path)
                        .focused($focused)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .foregroundStyle(error == nil ? Color.primary : Color.red)
                } footer: {
                    Text(error ?? "A path inside \(skill?.name ?? "the skill"), like notes/checks.md.")
                        .foregroundStyle(error == nil ? Color.secondary : Color.red)
                }
            }
            .navigationTitle(fileID == nil ? "New File" : "Rename File")
            .navigationBarTitleDisplayMode(.inline)
            .onAppear { path = current ?? ""; focused = true }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button(fileID == nil ? "Add" : "Done") {
                        if let fileID {
                            store.renameFile(skillID, fileID, to: path)
                            dismiss()
                        } else {
                            // A new file opens straight in the editor, and is open behind it once the editor closes.
                            let id = store.addFile(skillID, path: path)
                            sheet = nil
                            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                                store.files = [id]
                                sheet = .editor(skillID, id, EditorLaunch())
                            }
                        }
                    }
                    .fontWeight(.semibold)
                    .disabled(path.isEmpty || path == current || error != nil)
                }
            }
        }
        .presentationDetents([.medium, .large])
    }
}
