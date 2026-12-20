// New Site and Edit Site, as iOS 18 Settings' sheet for joining another Wi-Fi network: Cancel and the confirming action
// in the bar, each value's name to the left of its field, and a footer saying what the values are for.
import SwiftUI

struct SiteFormView: View {
    @Environment(Store.self) private var store
    @State var form: SiteForm
    @State private var askingToDiscard = false
    @FocusState private var focus: Field?

    var body: some View {
        let issue = store.issue(form)
        NavigationStack {
            Form {
                Section {
                    field("Name", .name, text: $form.input.name, prompt: "Blog", issue: issue)
                    field("Folder", .folder, text: $form.input.folder, prompt: "/Users/me/Sites/blog", issue: issue)
                } footer: {
                    footer(issue, for: [.name, .folder], otherwise: "The folder on this machine whose files the site serves. Its files are never changed.")
                }
                Section {
                    field("Port", .port, text: $form.input.port, prompt: "8081", issue: issue)
                    field("Hostnames", .hostnames, text: $form.input.hostnames, prompt: "blog.home", issue: issue)
                } footer: {
                    footer(issue, for: [.port, .hostnames],
                           otherwise: "Give the site its own port on this machine, hostnames, or both. Hostnames share the port for hostnames, \(store.sharedPort). Separate them with commas or spaces.")
                }
            }
            .navigationTitle(form.title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { if form.dirty { askingToDiscard = true } else { store.sheet = nil } }
                        // Unsaved changes: Discard Changes or Keep Editing, as iOS 18 Contacts asks (story 008).
                        .confirmationDialog(form.id == nil ? "Are you sure you want to discard this new site?" : "Are you sure you want to discard your changes?",
                                            isPresented: $askingToDiscard, titleVisibility: .visible) {
                            Button("Discard Changes", role: .destructive) { store.sheet = nil }
                            Button("Keep Editing", role: .cancel) {}
                        }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(form.confirm) { store.sheet = form; store.commit(); if let refused = store.sheet { form = refused } }
                        .fontWeight(.semibold)
                        .disabled(!store.canSave(form))
                }
            }
        }
        // A swipe down can't throw away what was typed: it asks, as Cancel does.
        .interactiveDismissDisabled(form.dirty)
        .onAppear {
            if ProcessInfo.processInfo.arguments.contains("-discard") { DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { askingToDiscard = true } }
            // New things open ready to use (STYLE-GUIDE rule 16): the name, with the keyboard up.
            else if form.id == nil && form.input == Input() { focus = .name }
        }
    }

    /// A value's name, then its field; the name turns red while the form's one sentence is about it.
    private func field(_ title: String, _ which: Field, text: Binding<String>, prompt: String, issue: Issue?) -> some View {
        HStack(spacing: 12) {
            Text(title).frame(width: 92, alignment: .leading)
                .foregroundStyle(issue?.field == which ? Color.warningText : Color.primary)
            TextField(title, text: text, prompt: Text(prompt))
                .accessibilityLabel(title)
                .focused($focus, equals: which)
                .keyboardType(which == .port ? .numberPad : which == .name ? .default : .URL)
                .textInputAutocapitalization(which == .name ? .words : .never)
                .autocorrectionDisabled(which != .name)
        }
    }

    /// The group's footer: the refusal when it is about one of the group's values, in red, otherwise what they're for.
    @ViewBuilder private func footer(_ issue: Issue?, for fields: [Field], otherwise: String) -> some View {
        if let issue, fields.contains(issue.field) { Text(issue.message).foregroundStyle(Color.warningText) } else { Text(otherwise) }
    }
}
