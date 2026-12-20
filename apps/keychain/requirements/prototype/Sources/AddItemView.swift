// New Item (stories 006–008, 013), as iOS 18 Passwords' New Password (measured on the 18.6 simulator): a sheet with
// Cancel and Save in its bar, Save unavailable until it can be used, the first field focused with the keyboard up, and
// each field's label beside it; one sentence beneath for what the person should know. Cancel with something typed asks
// first, as Contacts' New Contact does (Passwords closes at once and loses it; story 008 asks).
import SwiftUI

struct AddItemView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @FocusState private var focus: FieldName?
    @State private var confirmingDiscard = false
    private static var launched = false

    enum FieldName { case service, account, password }

    var body: some View {
        @Bindable var store = store
        NavigationStack {
            Form {
                Section {
                    // As Passwords: each label leads its row and the value sits at the trailing edge.
                    LabeledContent("Service") { TextField("Service", text: $store.draft.service, prompt: Text("example.com")).multilineTextAlignment(.trailing) }
                        .focused($focus, equals: .service)
                        .textContentType(.URL)
                        .submitLabel(.next)
                        .onSubmit { focus = .account }
                    LabeledContent("Account") { TextField("Account", text: $store.draft.account, prompt: Text("name")).multilineTextAlignment(.trailing) }
                        .focused($focus, equals: .account)
                        .textContentType(.username)
                        .submitLabel(.next)
                        .onSubmit { focus = .password }
                    LabeledContent("Password") { SecureField("Password", text: $store.draft.password, prompt: Text("Optional")).multilineTextAlignment(.trailing) }
                        .focused($focus, equals: .password)
                        .textContentType(.password)
                        .submitLabel(.done)
                        .onSubmit(submit)
                } footer: {
                    // One sentence: the refusal when there is one, otherwise how to list an item the keychain has
                    // (story 007).
                    if store.adding {
                        // Story 013: the keychain is working, and may ask the person to allow it.
                        Text("Asking the keychain… It may ask you to allow this.")
                    } else if let why = store.addError {
                        Text(why).foregroundStyle(.red)
                    } else {
                        Text(Words.addFooter)
                    }
                }
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
            }
            // Story 013: while the keychain answers, nothing about the item can be changed or abandoned.
            .disabled(store.adding)
            .navigationTitle("New Item")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel", action: cancel).disabled(store.adding)
                }
                ToolbarItem(placement: .confirmationAction) {
                    if store.adding {
                        ProgressView().accessibilityLabel("Saving")
                    } else {
                        Button("Save", action: submit).fontWeight(.semibold).disabled(!store.draft.canAdd)
                    }
                }
            }
            // As Contacts: leaving with something typed asks first, with Discard Changes marked destructive (story 008).
            .confirmationDialog("Are you sure you want to discard this new item?", isPresented: $confirmingDiscard, titleVisibility: .visible) {
                Button("Discard Changes", role: .destructive) { store.draft = Draft(); dismiss() }
                Button("Keep Editing", role: .cancel) {}
            }
        }
        .interactiveDismissDisabled(!store.draft.isEmpty || store.adding)
        // New things open ready to use: the first field focused, the keyboard up (STYLE-GUIDE rule 16).
        .onAppear {
            // After the sheet has risen: a field focused mid-presentation doesn't raise the keyboard.
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { if store.draft.isEmpty { focus = .service } }
            guard !Self.launched else { return }
            Self.launched = true
            if Launch.has("-submit") || Launch.has("-adding") { DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { submit() } }
            if Launch.has("-discard") { DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { cancel() } }
        }
    }

    private func cancel() {
        if store.draft.isEmpty { dismiss() } else { confirmingDiscard = true }
    }

    private func submit() {
        guard store.draft.canAdd else { return }
        store.add { kept in if kept { dismiss() } }
    }
}
