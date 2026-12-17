import SwiftUI

/// Publishing by port. The draft lives in the store, so a refusal, a dismissal
/// or a rotation never loses what was typed.
struct AddSiteSheet: View {
    @Environment(Store.self) private var store
    @State private var selections: [Field: TextSelection] = [:]
    @FocusState private var focus: Field?
    @Environment(\.scenePhase) private var phase
    @State private var askingDiscard = false

    var body: some View {
        @Bindable var store = store
        NavigationStack {
            Form {
                Section {
                    field("Name", "Demo", $store.draft.name, .name)
                        .textInputAutocapitalization(.words)
                        .submitLabel(.next).onSubmit { focus = .folder }
                    field("Folder", "/srv/demo", $store.draft.folder, .folder)
                        .font(.body.monospaced())
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .submitLabel(.next).onSubmit { focus = .port }
                    field("Port", "8811", $store.draft.port, .port)
                        .keyboardType(UIDevice.current.userInterfaceIdiom == .pad ? .numbersAndPunctuation : .numberPad).onSubmit { store.submitAdd() }
                } footer: {
                    if let error = store.addError {
                        Label(error, systemImage: "exclamationmark.circle.fill")
                            .foregroundStyle(.red)
                            .accessibilityIdentifier("add.error")
                    } else {
                        Text("The folder must be under a root the node's operator approved, and the port must be free. The site opens on this node's loopback address.")
                    }
                }
            }
            .disabled(store.isSubmitting)
            .scrollDismissesKeyboard(.interactively)
            .navigationTitle("Add Site")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") {
                        if store.draft.isEmpty { store.discardDraft() } else { askingDiscard = true }
                    }
                        .disabled(store.isSubmitting)
                        .accessibilityIdentifier("add.cancel")
                }
                ToolbarItem(placement: .confirmationAction) {
                    if store.isSubmitting {
                        ProgressView().accessibilityLabel("Publishing")
                    } else {
                        Button("Add") { store.submitAdd() }
                            .disabled(!store.draft.isComplete)
                            .keyboardShortcut(.defaultAction)
                            .accessibilityIdentifier("add.submit")
                    }
                }
            }
            .alert("Discard this site?", isPresented: $askingDiscard) {
                Button("Keep Editing", role: .cancel) {}
                    .accessibilityIdentifier("add.keepEditing")
                Button("Discard Changes", role: .destructive) { store.discardDraft() }
                    .accessibilityIdentifier("add.discard")
            } message: { Text("What you typed will be lost.") }
        }
        .interactiveDismissDisabled(!store.draft.isEmpty || store.isSubmitting)
        .onChange(of: phase) { if phase != .active { askingDiscard = false } }
        .onAppear { focus = store.addErrorField ?? .name }
        .onChange(of: store.addErrorField) { _, f in if let f { focus = f } }
    }

    private func field(_ label: String, _ prompt: String, _ text: Binding<String>, _ f: Field) -> some View {
        let wrong = store.addErrorField == f
        return LabeledContent {
            TextField(label, text: text, selection: $selections[f], prompt: Text(prompt))
                .focused($focus, equals: f)
                .frame(minHeight: 44).contentShape(Rectangle()).onTapGesture { focus = f }
                .multilineTextAlignment(.leading)
                .accessibilityIdentifier("add.\(label.lowercased())")
                .accessibilityHint(wrong ? (store.addError ?? "") : "")
        } label: {
            HStack(spacing: 4) {
                if wrong {
                    Image(systemName: "exclamationmark.circle.fill").foregroundStyle(.red)
                        .accessibilityLabel("Error")
                }
                Text(label)
            }
            .frame(minWidth: 72, alignment: .leading)
        }
        .frame(minHeight: 44)
    }
}
