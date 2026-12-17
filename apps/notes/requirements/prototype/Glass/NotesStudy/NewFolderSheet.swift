import SwiftUI

struct NewFolderSheet: View {
    @Bindable var store: Store
    @State private var name = ""
    @FocusState private var focused: Bool

    var body: some View {
        let error = store.folderError(name)
        let blank = name.trimmingCharacters(in: .whitespaces).isEmpty
        NavigationStack {
            Form {
                Section {
                    TextField("Name", text: $name)
                        .lineLimit(1)
                        .focused($focused)
                        .submitLabel(.done)
                        .onSubmit { if error == nil && !blank { store.addFolder(name) } }
                        .accessibilityIdentifier("newFolder.name")
                } footer: {
                    if let error {
                        Text(error).foregroundStyle(.red).accessibilityIdentifier("newFolder.error")
                    }
                }
            }
            .navigationTitle("New Folder")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { store.showNewFolder = false }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Add") { store.addFolder(name) }
                        .disabled(blank || error != nil)
                        .accessibilityIdentifier("newFolder.add")
                }
            }
        }
        .presentationDetents([.medium, .large])
        .onAppear { focused = true }
    }
}
