// The open service, as a Settings page: its state and what can be done to it (blue action rows, as Contacts' card and
// Settings' network page), its settings (a switch, a pop-up choice and a text field, as Calendar's event form), what it
// runs (read-only values, label over value as Contacts' card), and Unregister in red at the end.
import SwiftUI

struct ServiceDetailView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.expansion) private var expansion
    let add: (() -> Void)?

    var body: some View {
        Group {
            if let removed = store.removed, store.selection == removed {
                ContentUnavailableView("Service Removed", systemImage: "server.rack",
                    description: Text("“\(removed)” is not there any more. It was removed outside Services."))
            } else if let service = store.service(store.selection) {
                ServicePage(service: service)
            } else {
                // Only a hint where there is a list to choose from: the list itself says why it is empty.
                ContentUnavailableView("No Service Selected", systemImage: "server.rack",
                    description: Text(store.phase == .ready && !store.services.isEmpty ? "Choose a service from the list." : ""))
            }
        }
        .toolbar {
            if sizeClass == .regular {
                // As iPadOS Notes: expand to fill the window (hiding the list), and collapse back (rule 19).
                if let toggle = expansion.toggle, store.service(store.selection) != nil {
                    ToolbarItem(placement: .topBarLeading) {
                        Button(action: toggle) {
                            Label(expansion.expanded ? "Exit Full Screen" : "Full Screen",
                                  systemImage: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                        }
                    }
                }
                // iPad: New Service top right of the rightmost panel, with or without a service open (rule 20).
                ToolbarItem(placement: .primaryAction) {
                    Button { add?() } label: { Label("New Service", systemImage: "plus") }.disabled(add == nil)
                }
            }
        }
    }
}

struct ServicePage: View {
    @Environment(Store.self) private var store
    let service: Service
    @State private var description = ""
    @State private var confirmingUnregister = false
    @FocusState private var editingDescription: Bool
    /// `-scrolled`: open at the end of the page, for the spec.
    private let scrolled = ProcessInfo.processInfo.arguments.contains("-scrolled")

    var body: some View {
        let work = store.work[service.label]
        let changes = store.manager.changes
        let idle = work == nil && changes
        ScrollViewReader { proxy in
            Form {
                // The state, in words with the manager's detail, then what can be done to it now.
                Section {
                    HStack(spacing: 12) {
                        if work != nil { ProgressView().frame(width: 30, height: 30) } else { StateTile(state: service.state) }
                        VStack(alignment: .leading, spacing: 2) {
                            Text(work?.rawValue ?? service.state.word).font(.headline)
                            Text(work != nil ? "Waiting for the operating system" : service.detail.isEmpty ? "No detail from the service manager" : service.detail)
                                .font(.subheadline).foregroundStyle(.secondary)
                        }
                    }
                    .accessibilityElement(children: .combine)
                    if changes {
                        // Stop for a service that is up, Start for any other; Restart always. Blue words, as Contacts' card's action rows.
                        Button(service.state.isUp ? "Stop Service" : "Start Service") { store.act(service.state.isUp ? .stopping : .starting, on: service.label) }
                            .disabled(!idle)
                        Button("Restart Service") { store.act(.restarting, on: service.label) }
                            .disabled(!idle)
                    }
                } footer: {
                    if !changes {
                        Text("This machine’s service manager only reports services: starting, stopping and changing them isn’t available here.")
                    }
                }

                Section("Settings") {
                    if let on = service.startsAutomatically.value {
                        Toggle("Start Automatically", isOn: Binding(get: { on }, set: { store.setStartsAutomatically($0, for: service.label) }))
                            .disabled(!idle)
                    } else {
                        LabeledContent("Start Automatically") { unset(service.startsAutomatically) }
                    }
                    if let policy = service.restart.value {
                        // A pop-up choice that marks the current one, its value grey: a Form's default picker, as Calendar's Repeat and Alert and Assistants' Kind (iOS 18, measured).
                        Picker("Restart", selection: Binding(get: { policy }, set: { store.setRestart($0, for: service.label) })) {
                            ForEach(RestartPolicy.allCases) { Text($0.rawValue).tag($0) }
                        }
                        .disabled(!idle)
                    } else {
                        LabeledContent("Restart") { unset(service.restart) }
                    }
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Description").font(.footnote).foregroundStyle(.secondary)
                        if service.description == .notAvailable {
                            Text("Not Available").foregroundStyle(.secondary)
                        } else {
                            // Edited in place: Return or leaving the field saves; Escape (a hardware keyboard) puts back
                            // the saved text.
                            TextField("None", text: $description, axis: .vertical)
                                .accessibilityLabel("Description")
                                .focused($editingDescription)
                                .submitLabel(.done)
                                .onSubmit(saveDescription)
                                .onKeyPress(.escape) { description = service.description.value ?? ""; editingDescription = false; return .handled }
                                .disabled(!idle)
                        }
                    }
                    .padding(.vertical, 2)
                }

                // What it runs, read-only: label over value, as Contacts' card (iOS 18, measured). Each can be copied.
                Section {
                    Value(label: "Program", text: service.program.isEmpty ? nil : service.program)
                    Value(label: "Arguments", text: service.arguments.isEmpty ? "None" : service.arguments.joined(separator: "\n"))   // one per line: an argument may hold spaces
                    Value(label: "Working Directory", text: service.workingDirectory.isEmpty ? nil : service.workingDirectory)
                    Value(label: "Environment", text: service.environment.isEmpty ? "None" : service.environment.joined(separator: "\n"))
                    Value(label: "Runs As", text: service.runsAs.isEmpty ? nil : service.runsAs)
                    Value(label: "Defined In", text: service.definedIn.isEmpty ? nil : service.definedIn)
                } header: { Text("Definition") } footer: {
                    Text("Only the environment’s variable names are shown: their values can hold passwords and keys.")
                }

                if changes {
                    Section {
                        Button(role: .destructive) { confirmingUnregister = true } label: { Text("Unregister Service") }
                            .disabled(!idle)
                            // As Contacts' Delete Contact: an action sheet on iPhone, a popover from the row on iPad.
                            .confirmationDialog("Unregister “\(service.label)”?", isPresented: $confirmingUnregister, titleVisibility: .visible) {
                                Button("Unregister", role: .destructive) { store.unregister(service.label) }
                            } message: {
                                Text("It’s removed from the service manager and no longer starts. The program it ran is kept.")
                            }
                    }
                    .id("end")
                } else {
                    Color.clear.frame(height: 0).listRowBackground(Color.clear).id("end")
                }
            }
            .onAppear { if scrolled { DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { proxy.scrollTo("end", anchor: .bottom) } } }
        }
        .navigationTitle(service.label)
        .navigationBarTitleDisplayMode(.inline)
        .onAppear { description = service.description.value ?? "" }
        .onChange(of: service.label) { description = service.description.value ?? "" }
        .onChange(of: editingDescription) { _, editing in if !editing { saveDescription() } }
    }

    /// A setting the manager didn't report, or can't keep.
    @ViewBuilder private func unset<V>(_ reading: Reading<V>) -> some View {
        switch reading {
        case .notAvailable: Text("Not Available").foregroundStyle(.secondary)
        case .notSupported: Text("Not Supported").foregroundStyle(.secondary)
        case .value: EmptyView()
        }
    }

    private func saveDescription() {
        guard description != (service.description.value ?? "") else { return }
        store.setDescription(description, for: service.label)
    }
}

/// A read-only value: its label in grey over the value, which can be copied. A value the manager didn't report reads
/// Not Available.
struct Value: View {
    let label: String
    let text: String?
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.footnote).foregroundStyle(.secondary)
            Text(text ?? "Not Available").foregroundStyle(text == nil ? .secondary : .primary)
                .textSelection(.enabled)
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .combine)
        .contextMenu { if let text { Button { UIPasteboard.general.string = text } label: { Label("Copy", systemImage: "document.on.document") } } }
    }
}
