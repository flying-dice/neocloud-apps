import SwiftUI

/// Contacts' New Contact and Edit form: Cancel and Done, the picture, the name, then the fields. Repeating fields
/// (secrets, skills) have a red − to remove and a green ⊕ "add" row; Cancel asks before throwing changes away;
/// Delete Agent sits at the bottom of Edit.
struct AgentFormView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let original: Agent
    let isNew: Bool
    @State private var agent: Agent
    @State private var confirmingDiscard = false
    @State private var confirmingDelete = false

    init(agent: Agent, isNew: Bool) {
        original = agent
        self.isNew = isNew
        _agent = State(initialValue: agent)
    }

    private var valid: Bool {
        guard !agent.name.trimmingCharacters(in: .whitespaces).isEmpty else { return false }
        switch agent.kind {
        case .remote: return !agent.endpoint.isEmpty
        case .container: return !agent.image.isEmpty && !agent.command.isEmpty
        case .program: return !agent.command.isEmpty
        }
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    VStack(spacing: 10) {
                        Portrait(agent: agent, size: 120)
                        // Added during implementation: a chosen photo can be changed or removed.
                        Button(agent.photo ? "Change Photo" : "Add Photo") { agent.photo = true }
                            .buttonStyle(.bordered).buttonBorderShape(.capsule).font(.subheadline)
                        if agent.photo {
                            Button("Remove Photo", role: .destructive) { agent.photo = false }.font(.subheadline).buttonStyle(.borderless)
                        }
                    }
                    .frame(maxWidth: .infinity)
                    .listRowBackground(Color.clear)
                }
                Section {
                    TextField("Name", text: $agent.name).textInputAutocapitalization(.words)
                }
                Section {
                    Picker("Kind", selection: $agent.kind) {
                        ForEach(AgentKind.allCases) { kind in Text(kind.title).tag(kind) }
                    }
                } footer: {
                    Text(store.unsupported[agent.kind].map { "\(agent.kind.how) \($0)" } ?? agent.kind.how)
                }
                Section {
                    switch agent.kind {
                    case .remote:
                        labelled("address") { TextField("ws://host:port/acp", text: $agent.endpoint).keyboardType(.URL) }
                    case .container:
                        labelled("image") {
                            Picker("Image", selection: $agent.image) {
                                Text("Choose…").tag("")
                                ForEach(store.images, id: \.self) { Text($0).tag($0) }
                            }
                            .labelsHidden().pickerStyle(.menu)
                        }
                        labelled("command") { TextField("assistant-acp", text: $agent.command).monospaced() }
                    case .program:
                        labelled("command") { TextField("/path/to/agent", text: $agent.command).monospaced() }
                    }
                    labelled("work folder") { TextField("/workspace", text: $agent.folder).monospaced() }
                }
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                repeating("secret", values: $agent.secrets, choices: store.secrets)
                if agent.kind == .container {
                    repeating("skill", values: $agent.skills, choices: store.skills)
                    variables
                }
                Section {
                    labelled("Notes") { TextField("", text: $agent.notes, axis: .vertical).lineLimit(2...6) }
                }
                if !isNew {
                    Section {
                        Button("Delete Assistant", role: .destructive) { confirmingDelete = true }
                    }
                }
            }
            .navigationTitle(isNew ? "New Assistant" : "")
            .navigationBarTitleDisplayMode(.inline)
            .interactiveDismissDisabled(agent != original)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { if agent != original { confirmingDiscard = true } else { dismiss() } }
                        .confirmationDialog("", isPresented: $confirmingDiscard) {
                            Button("Discard Changes", role: .destructive) { dismiss() }
                            Button("Keep Editing", role: .cancel) {}
                        } message: { Text("Are you sure you want to discard your changes?") }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") {
                        agent.name = agent.name.trimmingCharacters(in: .whitespaces)
                        store.save(agent)
                        if isNew { store.selection = agent.id }
                        dismiss()
                    }
                    .fontWeight(.semibold)
                    .disabled(!valid || agent == original)
                }
            }
            .confirmationDialog("", isPresented: $confirmingDelete) {
                Button("Delete Assistant", role: .destructive) { store.remove(agent.id); dismiss() }
            } message: { Text("Chats with this assistant stay, but you can't send to it any more.") }
        }
    }

    /// A field with its label small above, as Contacts' edit form labels phone and email.
    private func labelled<Content: View>(_ label: String, @ViewBuilder _ content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.subheadline).foregroundStyle(Color.accentColor)
            content()
        }
        .padding(.vertical, 2)
    }

    /// Added during implementation: plain environment variables, typed as NAME=value, each with a red − and a green ⊕
    /// "add variable" row. A name that isn't letters, digits and underscores is explained in red.
    private var variables: some View {
        Section {
            ForEach(agent.variables.indices, id: \.self) { index in
                HStack(spacing: 12) {
                    Button { agent.variables.remove(at: index) } label: {
                        Image(systemName: "minus.circle.fill").font(.title3).foregroundStyle(.white, .red)
                    }
                    .buttonStyle(.borderless)
                    .accessibilityLabel("Remove variable")
                    TextField("NAME=value", text: $agent.variables[index]).monospaced()
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                }
            }
            Button { agent.variables.append("") } label: {
                HStack(spacing: 12) {
                    Image(systemName: "plus.circle.fill").font(.title3).foregroundStyle(.white, .green)
                    Text("add variable").foregroundStyle(.primary)
                }
            }
        } header: {
            Text("Variables")
        } footer: {
            if agent.variables.contains(where: { !$0.isEmpty && $0.range(of: #"^[A-Za-z_][A-Za-z0-9_]*="#, options: .regularExpression) == nil }) {
                Text("Name each variable with letters, digits and underscores, as NAME=value.").foregroundStyle(.red)
            } else {
                Text("Plain values the assistant gets as environment variables. Keep secrets in Keychain.")
            }
        }
    }

    /// Contacts' repeating field: each value with a red −, and a green ⊕ "add …" row offering the rest.
    private func repeating(_ label: String, values: Binding<[String]>, choices: [String]) -> some View {
        Section {
            ForEach(values.wrappedValue, id: \.self) { value in
                HStack(spacing: 12) {
                    Button { values.wrappedValue.removeAll { $0 == value } } label: {
                        Image(systemName: "minus.circle.fill").font(.title3).foregroundStyle(.white, .red)
                    }
                    .buttonStyle(.borderless)
                    .accessibilityLabel("Remove \(value)")
                    VStack(alignment: .leading, spacing: 2) {
                        Text(label).font(.subheadline).foregroundStyle(Color.accentColor)
                        Text(value)
                    }
                }
            }
            let left = choices.filter { !values.wrappedValue.contains($0) }
            Menu {
                ForEach(left, id: \.self) { choice in Button(choice) { values.wrappedValue.append(choice) } }
            } label: {
                HStack(spacing: 12) {
                    Image(systemName: "plus.circle.fill").font(.title3).foregroundStyle(.white, .green)
                    Text("add \(label)").foregroundStyle(.primary)
                }
            }
            .disabled(left.isEmpty)
        }
    }
}
