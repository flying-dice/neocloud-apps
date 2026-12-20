// New Service: a form in a sheet, as Contacts' New Contact and Calendar's New Event: Cancel leading, Add trailing and
// greyed until the form can be added (iOS 18, measured). Cancel on a touched form asks first, as Contacts does.
import SwiftUI

struct RegisterView: View {
    @Environment(Store.self) private var store
    @Binding var draft: Draft
    @Binding var isPresented: Bool
    @State private var confirmingDiscard = false
    @FocusState private var focus: Draft.Field?

    var body: some View {
        @Bindable var store = store
        let problem = draft.problem(taken: store.taken, keepsDelay: store.manager.keepsDelay)
        NavigationStack {
            Form {
                Section {
                    TextField("Name", text: $draft.name).focused($focus, equals: .name)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .foregroundStyle(problem?.0 == .name ? .red : .primary)
                    TextField("Program", text: $draft.program, prompt: Text("Program, like /usr/local/bin/sync"))
                        .focused($focus, equals: .program)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .foregroundStyle(problem?.0 == .program ? .red : .primary)
                } footer: { problemText(problem, [.name, .program]) }

                Section {
                    TextField("Arguments", text: $draft.arguments, prompt: Text("Arguments, one per line"), axis: .vertical)
                        .lineLimit(2...6).focused($focus, equals: .arguments)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                    TextField("Description", text: $draft.description, axis: .vertical)
                        .lineLimit(1...4).focused($focus, equals: .description)
                        .foregroundStyle(problem?.0 == .description ? .red : .primary)
                } footer: { problemText(problem, [.arguments, .description]) }

                Section {
                    TextField("Working Directory", text: $draft.workingDirectory).focused($focus, equals: .workingDirectory)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .foregroundStyle(problem?.0 == .workingDirectory ? .red : .primary)
                    TextField("Environment", text: $draft.environment, prompt: Text("Environment, NAME=value, one per line"), axis: .vertical)
                        .lineLimit(2...6).focused($focus, equals: .environment)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .foregroundStyle(problem?.0 == .environment ? .red : .primary)
                } footer: { problemText(problem, [.workingDirectory, .environment]) }

                Section {
                    Toggle("Start Automatically", isOn: $draft.startsAutomatically)
                    Picker("Restart", selection: $draft.restart) {
                        ForEach(RestartPolicy.allCases) { Text($0.rawValue).tag($0) }
                    }
                    .pickerStyle(.menu)
                    if store.manager.keepsDelay {
                        LabeledContent("Restart Delay") {
                            HStack(spacing: 4) {
                                TextField("0", text: $draft.delay).keyboardType(.numberPad).multilineTextAlignment(.trailing)
                                    .focused($focus, equals: .delay).frame(maxWidth: 80)
                                    .foregroundStyle(problem?.0 == .delay ? .red : .primary)
                                Text("seconds").foregroundStyle(.secondary)
                            }
                        }
                    } else {
                        LabeledContent("Restart Delay", value: "Not Supported")
                    }
                } footer: { problemText(problem, [.delay]) }
            }
            .navigationTitle("New Service")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { if draft.touched { confirmingDiscard = true } else { isPresented = false } }
                        .keyboardShortcut(.cancelAction)
                        .confirmationDialog("Are you sure you want to discard this new service?", isPresented: $confirmingDiscard, titleVisibility: .visible) {
                            Button("Discard Changes", role: .destructive) { isPresented = false }
                            Button("Keep Editing", role: .cancel) {}
                        }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Add") { if store.register(draft) { isPresented = false } }
                        .fontWeight(.semibold)
                        .disabled(!draft.ready || problem != nil)
                }
            }
            // A refusal shows over the form, and every typed value stays (stories/010).
            .alert(store.refusal?.title ?? "", isPresented: Binding(get: { store.refusal != nil }, set: { if !$0 { store.refusal = nil } })) {
                Button("OK") { store.refusal = nil }
            } message: { Text(store.refusal?.message ?? "") }
        }
        // A touched form isn't swiped away: Cancel asks first.
        .interactiveDismissDisabled(draft.touched)
    }

    /// The problem under the group of the field it is about, in one sentence.
    @ViewBuilder private func problemText(_ problem: (Draft.Field, String)?, _ fields: [Draft.Field]) -> some View {
        if let problem, fields.contains(problem.0) { Text(problem.1).foregroundStyle(.red) }
    }
}
