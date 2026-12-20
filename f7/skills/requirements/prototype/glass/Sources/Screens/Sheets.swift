import SwiftUI

struct Presentations: ViewModifier {
    @Bindable var store: Store
    @Bindable var ui: UIState
    func body(content: Content) -> some View {
        content
            .sheet(isPresented: $ui.addSkill) {
                NameSheet(title: "Add Skill", field: "Name", withDescription: true,
                          validate: { Rules.nameError($0, taken: store.skills.map(\.name)) }) { n, d in
                    _ = store.addSkill(name: n, description: d)   // selects it; layouts open the reader
                }
            }
            .sheet(item: Binding(get: { ui.addFile.map(IDBox.init) }, set: { ui.addFile = $0?.id }),
                   onDismiss: {   // present the editor only after the sheet is gone
                       if let p = ui.pendingEditor { ui.pendingEditor = nil; ui.session = p }
                   }) { box in
                let taken = store.skills.first { $0.id == box.id }?.files.map(\.path) ?? []
                NameSheet(title: "Add File", field: "Path", withDescription: false,
                          validate: { Rules.pathError($0, taken: taken) }) { p, _ in
                    if let f = store.addFile(skillID: box.id, path: p), let file = store.file(box.id, f) {
                        ui.pendingEditor = EditorSession(skillID: box.id, fileID: f, baseRevision: file.revision, draft: "")
                    }
                }
            }
            .fullScreenCover(item: $ui.session) { _ in EditorView(store: store, ui: ui) }
            .alert("Delete skill \u{201C}\(ui.confirmDeleteSkill?.name ?? "")\u{201D}?",
                   isPresented: Binding(get: { ui.confirmDeleteSkill != nil }, set: { if !$0 { ui.confirmDeleteSkill = nil } }),
                   presenting: ui.confirmDeleteSkill) { s in
                Button("Keep Skill", role: .cancel) {}
                Button("Delete Skill", role: .destructive) { store.deleteSkill(id: s.id) }
            } message: { s in
                Text("The skill and all \(s.files.count) of its files are removed. Agents given it earlier keep their copy.")
            }
            .alert("Delete file \u{201C}\(ui.confirmDeleteFile?.file.path ?? "")\u{201D}?",
                   isPresented: Binding(get: { ui.confirmDeleteFile != nil }, set: { if !$0 { ui.confirmDeleteFile = nil } }),
                   presenting: ui.confirmDeleteFile) { c in
                Button("Keep File", role: .cancel) {}
                Button("Delete File", role: .destructive) { store.deleteFile(skillID: c.skill, fileID: c.file.id) }
            } message: { c in
                Text("Only this file is removed. The skill \u{201C}\(c.skillName)\u{201D} and its SKILL.md stay.")
            }
    }
}

struct IDBox: Identifiable { let id: UUID }

struct NameSheet: View {
    let title: String, field: String, withDescription: Bool
    let validate: (String) -> String?
    let commit: (String, String) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var value = ""
    @State private var desc = ""
    @State private var error: String?
    @State private var done = false
    @FocusState private var focus: Bool

    private var descTooLong: Bool { desc.count > Rules.descLimit }
    private var canSubmit: Bool { !done && !value.trimmingCharacters(in: .whitespaces).isEmpty && !descTooLong }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField(field, text: $value)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .font(.body.monospaced()).focused($focus).onSubmit(submit)
                        .foregroundStyle(error == nil ? Color.primary : .red)
                        .onChange(of: value) { error = nil }
                        .accessibilityIdentifier("nameField")
                } footer: {
                    if let error { Text(error).foregroundStyle(.red).accessibilityIdentifier("fieldError") }
                }
                if withDescription {
                    Section {
                        TextField("Description (optional)", text: $desc, axis: .vertical).lineLimit(2...5)
                    } footer: {
                        if descTooLong { Text("Use at most 1,000 characters.").foregroundStyle(.red) }
                    }
                }
            }
            .navigationTitle(title).navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { focus = false; dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button(title == "Add File" ? "Add File" : "Add Skill", action: submit).disabled(!canSubmit)
                        .accessibilityIdentifier("sheetConfirm")
                }
            }
        }
        .presentationDetents([.medium, .large])
        .onAppear { focus = true }
    }
    private func submit() {
        guard canSubmit else { return }
        if let e = validate(value) { error = e; return }
        done = true
        focus = false
        commit(value, desc)
        dismiss()
    }
}
