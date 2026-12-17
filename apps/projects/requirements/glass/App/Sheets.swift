import SwiftUI

struct AddIssueSheet: View {
  @Bindable var model: AppModel
  @Environment(\.dismiss) private var dismiss
  @State private var title = ""
  @State private var kind = Kind.task
  @State private var priority = Priority.medium
  @State private var status = Status.todo
  @State private var error: String?
  @State private var confirmCancel = false
  @State private var submitted = false
  @FocusState private var focused: Bool

  var dirty: Bool { !title.isEmpty || kind != .task || priority != .medium || status != .todo }

  var body: some View {
    NavigationStack {
      Form {
        Section {
          TextField("Title", text: $title, axis: .vertical).focused($focused).accessibilityIdentifier("addIssue.title")
        } footer: {
          Text(title.count > Limits.issueTitle ? "Titles are at most \(Limits.issueTitle) characters." : "In \(model.selected?.name ?? "this project").")
        }
        Section {
          Picker("Type", selection: $kind) { ForEach(Kind.allCases) { Label($0.title, systemImage: $0.symbol).tag($0) } }
            .accessibilityIdentifier("addIssue.type")
          Picker("Priority", selection: $priority) { ForEach(Priority.allCases) { Label($0.title, systemImage: $0.symbol).tag($0) } }
            .accessibilityIdentifier("addIssue.priority")
          Picker("Status", selection: $status) { ForEach(Status.allCases) { Text($0.title).tag($0) } }
            .accessibilityIdentifier("addIssue.status")
        }
        if let error { Text(error).foregroundStyle(.red).accessibilityIdentifier("addIssue.error") }
      }
      .navigationTitle("Add Issue").navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) {
          Button("Cancel") { if dirty { confirmCancel = true } else { dismiss() } }.accessibilityIdentifier("addIssue.cancel")
        }
        ToolbarItem(placement: .confirmationAction) {
          Button("Add") {
            guard !submitted else { return }
            error = model.addIssue(title: title, kind: kind, priority: priority, status: status)
            if error == nil { submitted = true; dismiss() }
          }
          .disabled(submitted || title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || title.count > Limits.issueTitle)
          .accessibilityIdentifier("addIssue.add")
        }
      }
      .modifier(DiscardPrompt(title: "Discard this issue?", id: "addIssue.discard", shown: $confirmCancel))
      .onAppear { focused = true }
    }
    .interactiveDismissDisabled(dirty)
    .presentationDetents([.large])
  }
}

struct NewProjectSheet: View {
  @Bindable var model: AppModel
  @Environment(\.dismiss) private var dismiss
  @State private var name = ""
  @State private var key = ""
  @State private var error: String?
  @State private var confirmCancel = false
  @State private var submitted = false

  var body: some View {
    NavigationStack {
      Form {
        Section {
          TextField("Name", text: $name).accessibilityIdentifier("newProject.name")
          TextField("Key", text: $key)
            .textInputAutocapitalization(.characters).autocorrectionDisabled()
            .accessibilityIdentifier("newProject.key")
        } footer: {
          Text("Keys are 2–5 letters or digits starting with a letter, like WEB2. Issues are numbered from it.")
        }
        if let error { Text(error).foregroundStyle(.red).accessibilityIdentifier("newProject.error") }
      }
      .navigationTitle("New Project").navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) {
          Button("Cancel") { if name.isEmpty && key.isEmpty { dismiss() } else { confirmCancel = true } }
            .accessibilityIdentifier("newProject.cancel")
        }
        ToolbarItem(placement: .confirmationAction) {
          Button("Create") {
            guard !submitted else { return }
            error = model.newProject(name: name, key: key)
            if error == nil { submitted = true; dismiss() }
          }
          .disabled(submitted || name.trimmingCharacters(in: .whitespaces).isEmpty || key.isEmpty)
          .accessibilityIdentifier("newProject.create")
        }
      }
      .modifier(DiscardPrompt(title: "Discard this project?", id: "newProject.discard", shown: $confirmCancel))
    }
    .interactiveDismissDisabled(!name.isEmpty || !key.isEmpty)
    .presentationDetents([.large])
  }
}

private struct DiscardPrompt: ViewModifier {
  let title: String, id: String
  @Binding var shown: Bool
  @Environment(\.dismiss) private var dismiss
  func body(content: Content) -> some View {
    content.confirmationDialog(title, isPresented: $shown) {
      Button("Discard", role: .destructive) { dismiss() }.accessibilityIdentifier(id)
      Button("Keep Editing", role: .cancel) {}
    }
  }
}
