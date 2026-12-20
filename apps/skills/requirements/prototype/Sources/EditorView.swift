// The editor for one file: the whole window to write in, as Contacts' edit form takes it, with Cancel and Save in the
// bar. A Markdown file can be previewed as it will read (Write and Preview, under the bar). Its size is at the foot,
// as Files counts a folder's items there. Cancel with changes asks first, as Contacts does; a refused save keeps every
// character and says why in an alert (no banners or toasts, rule 18).
import SwiftUI

struct EditorView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let skillID: Int
    let fileID: Int
    @State private var text: String
    @State private var saved: String
    @State private var mode: Mode
    @State private var confirmingDiscard = false
    @State private var refusal: String?
    private let launch: EditorLaunch
    @State private var refused = false
    @State private var loaded = false

    enum Mode: String, CaseIterable { case write = "Write", preview = "Preview" }

    init(skillID: Int, fileID: Int, launch: EditorLaunch) {
        self.skillID = skillID
        self.fileID = fileID
        self.launch = launch
        _saved = State(initialValue: "")
        _text = State(initialValue: "")
        _mode = State(initialValue: launch.preview ? .preview : .write)
    }

    var body: some View {
        let file = store.skill(skillID)?.files.first { $0.id == fileID }
        let path = file?.path ?? ""
        let isMain = file?.isMain ?? false
        let error = Rules.textError(text, isMain: isMain)
        NavigationStack {
            VStack(spacing: 0) {
                if file?.isMarkdown == true {
                    Picker("Mode", selection: $mode) {
                        ForEach(Mode.allCases, id: \.self) { Text($0.rawValue) }
                    }
                    .pickerStyle(.segmented)
                    .padding(.horizontal, 16).padding(.top, 10).padding(.bottom, 8)
                }
                if mode == .write {
                    TextEditor(text: $text)
                        .font(.callout.monospaced())
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .scrollContentBackground(.hidden)
                        .padding(.horizontal, 15)
                        .accessibilityLabel(path)
                } else {
                    ScrollView {
                        MarkdownView(text: isMain ? FrontMatter.parse(text).body : text)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(.horizontal, 20).padding(.vertical, 12)
                    }
                }
            }
            .background(Color(.systemBackground))
            .safeAreaInset(edge: .bottom, spacing: 0) {
                // The file's size, or why it can't be saved, in red.
                Text(error ?? counts)
                    .font(.footnote).foregroundStyle(error == nil ? Color.secondary : Color.red)
                    .frame(maxWidth: .infinity).padding(.vertical, 8)
                    .background(Color(.systemBackground))
            }
            .onAppear {
                guard !loaded, let file else { return }
                loaded = true
                saved = file.text
                text = launch.dirty ? file.text + "\nCheck the release notes link last.\n" : file.text
            }
            .navigationTitle(path)
            .navigationBarTitleDisplayMode(.inline)
            .interactiveDismissDisabled(text != saved)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { if text != saved { confirmingDiscard = true } else { dismiss() } }
                        .keyboardShortcut(.cancelAction)
                        .confirmationDialog("", isPresented: $confirmingDiscard) {
                            Button("Discard Changes", role: .destructive) { dismiss() }
                            Button("Keep Editing", role: .cancel) {}
                        } message: { Text("Are you sure you want to discard your changes?") }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        if launch.refuse && !refused {
                            refused = true
                            refusal = "The node is busy and didn\u{2019}t save the file. Your text is still here; try again."
                        } else if let reason = store.save(skillID, fileID, text: text) {
                            refusal = reason
                        } else {
                            dismiss()
                        }
                    }
                    .fontWeight(.semibold)
                    .disabled(text == saved || error != nil)
                }
            }
            .alert("Couldn\u{2019}t Save", isPresented: Binding(get: { refusal != nil }, set: { if !$0 { refusal = nil } })) {
                Button("OK") { refusal = nil }
            } message: { Text(refusal ?? "") }
        }
    }

    private var counts: String {
        let lines = text.isEmpty ? 0 : text.components(separatedBy: "\n").count - (text.hasSuffix("\n") ? 1 : 0)
        return "\(lines == 1 ? "1 line" : "\(lines.formatted()) lines") · \(text.count == 1 ? "1 character" : "\(text.count.formatted()) characters")"
    }
}
