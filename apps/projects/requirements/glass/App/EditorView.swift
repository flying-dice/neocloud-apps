import SwiftUI

struct EditorView: View {
  @Bindable var model: AppModel
  enum Field: Hashable { case title, body }
  @FocusState private var focus: Field?
  @SceneStorage("editor.focus") private var savedFocus = "body"
  @Environment(\.verticalSizeClass) private var vSize

  var body: some View {
    NavigationStack {
      if let s = model.editor {
        let compact = vSize == .compact
        let key = model.projects.first { $0.id == s.projectID }?.key ?? ""
        VStack(alignment: .leading, spacing: 0) {
          if !compact, let p = model.projects.first(where: { $0.id == s.projectID }) {
            HStack(spacing: 8) {
              ProjectBadge(project: p, size: 22)
              Text(pageTrail(p, s.parentID).joined(separator: " › ")).font(.subheadline).foregroundStyle(.secondary).lineLimit(2)
            }
            .padding([.horizontal, .top], 16)
            .accessibilityElement(children: .combine)
            .accessibilityIdentifier("editor.project")
          }
          if let e = s.error {
            Label(e, systemImage: "exclamationmark.triangle.fill")
              .font(.subheadline.weight(.semibold))
              .padding(12).frame(maxWidth: .infinity, alignment: .leading)
              .background(Color.red.opacity(0.14), in: .rect(cornerRadius: 12))
              .padding([.horizontal, .top], 16)
              .accessibilityIdentifier("editor.error")
          }
          if s.restored {
            Text("Restored your kept draft.").font(.subheadline).foregroundStyle(.secondary)
              .padding([.horizontal, .top], 16).accessibilityIdentifier("editor.restored")
          }
          if !(compact && focus == .body) {
            TextField("Title", text: Binding(get: { model.editor?.draft.title ?? "" }, set: { if model.editor?.id == s.id { model.editor?.draft.title = $0 } }), axis: .vertical)
              .lineLimit(1...3)
              .font(.title2.bold()).padding(compact ? 8 : 16)
              .focused($focus, equals: .title)
              .disabled(s.saving)
              .accessibilityIdentifier("editor.title")
            Divider()
          }
          TextEditor(text: Binding(get: { model.editor?.draft.body ?? "" }, set: { if model.editor?.id == s.id { model.editor?.draft.body = $0 } }))
            .padding(.horizontal, 12)
            .focused($focus, equals: .body)
            .disabled(s.saving)
            .frame(minHeight: 44)
            .accessibilityIdentifier("editor.body")
          if let why = s.problem, !s.saving {
            Text(why).font(.footnote).foregroundStyle(.secondary).lineLimit(2).padding(.horizontal, 16).padding(.vertical, compact ? 4 : 12)
              .accessibilityIdentifier("editor.reason")
          }
        }
        .background(Color(.systemBackground))
        .navigationTitle(compact ? "\(key) · \(s.isNew ? "New Page" : "Edit Page")" : (s.isNew ? "New Page" : "Edit Page"))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
          if compact && focus == .body {
            ToolbarItem(placement: .principal) {
              Button("Title", systemImage: "textformat.size") { focus = .title }
                .labelStyle(.titleAndIcon)
                .disabled(s.saving)
                .accessibilityHint("Shows the page title for editing")
                .accessibilityIdentifier("editor.showTitle")
            }
          }
          ToolbarItem(placement: .cancellationAction) {
            Button("Close") { model.requestClose() }.keyboardShortcut(.cancelAction).accessibilityIdentifier("editor.close")
          }
          ToolbarItem(placement: .confirmationAction) {
            if s.saving {
              ProgressView().accessibilityLabel("Saving").accessibilityIdentifier("editor.saving")
            } else {
              Button(s.error == nil ? "Save" : "Try Again") { model.save() }
                .keyboardShortcut("s", modifiers: .command)
                .disabled(s.problem != nil || model.confirmClose)
                .accessibilityIdentifier("editor.save")
            }
          }
        }
        .confirmationDialog("Keep your changes?", isPresented: $model.confirmClose, titleVisibility: .visible, presenting: model.closeQuestion) { q in
          Button("Keep Editing", role: .cancel) { model.keepEditing(q) }.accessibilityIdentifier("close.keepEditing")
          if !s.isNew { Button("Keep Draft") { model.keepDraft(q) }.accessibilityIdentifier("close.keepDraft") }
          Button(s.isNew ? "Discard Page" : "Discard Changes", role: .destructive) { model.discard(q) }.accessibilityIdentifier("close.discard")
        } message: { _ in
          Text(s.isNew ? "This page hasn’t been saved." : "Keep Draft keeps your text until this study closes.")
        }
        .onAppear { focus = s.draft.title.isEmpty || savedFocus == "title" ? .title : .body }
        .onChange(of: focus) { _, f in if let f { savedFocus = f == .title ? "title" : "body" } }
      }
    }
  }
}
