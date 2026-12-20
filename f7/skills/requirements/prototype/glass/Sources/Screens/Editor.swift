import SwiftUI

/// All editor state lives in `ui.session`, above the layout branches, so rotation,
/// breakpoint changes and Preview keep the draft, a refusal banner and an in-flight save.
struct EditorView: View {
    @Bindable var store: Store
    @Bindable var ui: UIState
    @State private var confirmDiscard = false
    @FocusState private var focused: Bool
    @Environment(\.verticalSizeClass) private var vsc
    /// Landscape phone with the keyboard up: give the text every spare line.
    private var tight: Bool { vsc == .compact && focused }

    private var s: EditorSession? { ui.session }
    private var file: SkillFile? { s.flatMap { store.file($0.skillID, $0.fileID) } }
    private var skillName: String { s.flatMap { id in store.skills.first { $0.id == id.skillID }?.name } ?? "" }
    private var draft: Binding<String> {
        Binding(get: { ui.session?.draft ?? "" },
                set: { ui.session?.draft = $0; ui.session?.banner = nil })
    }
    private var saving: Bool { s?.saving ?? false }
    private var changed: Bool { draft.wrappedValue != (file?.text ?? "") }
    private var limitError: String? { Rules.textError(draft.wrappedValue, isMain: file?.isMain ?? false) }
    private var canSave: Bool { file != nil && changed && limitError == nil && !saving }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                if let banner = s?.banner {
                    Label(banner, systemImage: "exclamationmark.octagon").font(.subheadline)
                        .lineLimit(tight ? 1 : 2)
                        .frame(maxWidth: .infinity, minHeight: tight ? 28 : 44, alignment: .leading)
                        .padding(.horizontal)
                        .background(Color(.systemRed).opacity(0.14))
                        .accessibilityIdentifier("saveBanner")
                }
                if file?.isMarkdown == true, !tight {
                    Picker("Mode", selection: Binding(get: { s?.writing ?? true }, set: { ui.session?.writing = $0 })) {
                        Text("Write").tag(true); Text("Preview").tag(false)
                    }
                    .pickerStyle(.segmented).controlSize(.large).padding(.horizontal).padding(.vertical, 6)
                    .disabled(saving)
                    .accessibilityIdentifier("editorMode")
                }
                if s?.writing ?? true {
                    TextEditor(text: draft).font(.body.monospaced()).focused($focused)
                        .autocorrectionDisabled().textInputAutocapitalization(.never)   // exact edits
                        .scrollContentBackground(.hidden).background(Color(.systemBackground))
                        .disabled(saving)
                        .accessibilityIdentifier("editorText")
                } else {
                    ScrollView { MarkdownText(text: FrontMatter.parse(draft.wrappedValue).body).padding() }
                        .background(Color(.systemBackground))
                }
                if !tight { footer }
            }
            .navigationTitle(file?.path ?? "Removed").navigationSubtitle(skillName)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { cancel() }.keyboardShortcut(".", modifiers: .command)
                        .disabled(saving).accessibilityIdentifier("cancel")
                }
                if tight {
                    ToolbarItem(placement: .primaryAction) {
                        Button("Hide Keyboard", systemImage: "keyboard.chevron.compact.down") { focused = false }
                            .frame(minWidth: 44, minHeight: 44)
                            .accessibilityIdentifier("hideKeyboard")
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") { save() }.keyboardShortcut("s", modifiers: .command)
                        .disabled(!canSave).accessibilityIdentifier("save")
                }
            }
            .alert("Discard changes to \(file?.path ?? "this file") in \(skillName)?", isPresented: $confirmDiscard) {
                Button("Discard Changes", role: .destructive) { close() }
                Button("Keep Editing", role: .cancel) { if s?.writing ?? true { focused = true } }
            }
        }
        .interactiveDismissDisabled(changed || saving)
        .onKeyPress(.escape) {
            guard !confirmDiscard else { return .ignored }
            cancel()
            return .handled
        }
    }

    private var footer: some View {
        let t = draft.wrappedValue
        return HStack {
            Text(limitError ?? "\(t.components(separatedBy: "\n").count) lines · \(t.count) characters")
                .foregroundStyle(limitError == nil ? Color.primary : .red)
            Spacer()
            if saving { ProgressView().accessibilityLabel("Saving") }
        }
        .font(.footnote).padding(.horizontal).frame(minHeight: 44)
        .background(Color(.systemBackground))
        .overlay(alignment: .top) { Divider() }
        .onChange(of: limitError) { _, e in if let e { AccessibilityNotification.Announcement(e).post() } }
        .accessibilityIdentifier("editorFooter")
    }

    private func cancel() {
        guard !saving else { return }
        changed ? (confirmDiscard = true) : close()
    }
    private func close() {
        focused = false
        ui.session = nil
    }
    private func save() {
        guard canSave, let cur = ui.session else { return }
        ui.session?.saving = true
        ui.session?.banner = nil
        let req = SaveRequest(token: UUID(), skillID: cur.skillID, fileID: cur.fileID,
                              baseRevision: cur.baseRevision, text: cur.draft)
        Task { @MainActor in
            let result = await store.send(req)
            guard ui.session?.id == cur.id else { return }   // editor closed or replaced: drop reply
            ui.session?.saving = false
            switch result {
            case .saved: close()
            case .refused(let why):
                ui.session?.banner = why
                AccessibilityNotification.Announcement(why).post()
            case .ignored: break
            }
        }
    }
}
