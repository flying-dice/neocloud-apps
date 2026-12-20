// One file of a skill, to read: a page of text on the white ground (STYLE-GUIDE rule 10). A Markdown file reads rendered
// (Preview) or as its exact text (Source), chosen in ⋯ as Files chooses how a folder is shown; any other file is its
// source. Nothing here can be typed into: Edit opens the editor.
import SwiftUI

struct FileView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.expansion) private var expansion
    let fileID: Int
    @Binding var sheet: SheetRoute?
    @State private var confirmingDelete = false

    var body: some View {
        @Bindable var store = store
        if let skill = store.skill(store.selection), let file = skill.files.first(where: { $0.id == fileID }) {
            let mode = file.isMarkdown ? (store.modes[file.id] ?? .preview) : .source
            ScrollView {
                Group {
                    if mode == .preview {
                        // SKILL.md's front matter is its details, shown on the skill's page: Preview renders the text after it.
                        MarkdownView(text: file.isMain ? skill.frontMatter.body : file.text)
                    } else {
                        SourceView(text: file.text)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 20).padding(.vertical, 16)
            }
            .background(Color(.systemBackground))
            .navigationTitle(file.path)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                // iPad: a file is the skill read further, so it keeps the skill's expand arrows; a long SKILL.md can take
                // the whole window from here, without going back to the skill (rule 19, story 014).
                if sizeClass == .regular, expansion.toggle != nil {
                    ToolbarItem(placement: .topBarLeading) { ExpandButton() }
                }
                ToolbarItemGroup(placement: .primaryAction) {
                    Menu {
                        if file.isMarkdown {
                            // How the file reads, as Files' ⋯ chooses Icons or List: one of two, ticked.
                            Picker("View As", selection: Binding(get: { mode }, set: { store.modes[file.id] = $0 })) {
                                Label("Preview", systemImage: "doc.richtext").tag(ReadMode.preview)
                                Label("Source", systemImage: "chevron.left.forwardslash.chevron.right").tag(ReadMode.source)
                            }
                            .pickerStyle(.inline)
                        }
                        Section {
                            // Copies the whole text, front matter included. No toast (rule 18): the pasteboard is the result.
                            Button { UIPasteboard.general.string = file.text } label: { Label("Copy", systemImage: "doc.on.doc") }
                            if !file.isMain {
                                Button { sheet = .renameFile(skill.id, file.id) } label: { Label("Rename File", systemImage: "pencil") }
                            }
                        }
                        if !file.isMain {
                            Section {
                                Button(role: .destructive) { confirmingDelete = true } label: { Label("Delete File", systemImage: "trash") }
                            }
                        }
                    } label: { Label("More", systemImage: "ellipsis.circle") }
                    .confirmationDialog("Delete \u{201C}\(file.path)\u{201D}?", isPresented: $confirmingDelete, titleVisibility: .visible) {
                        Button("Delete File", role: .destructive) {
                            store.deleteFile(skill.id, file.id)
                            store.files.removeAll { $0 == file.id }
                        }
                    } message: { Text("Agents given this skill earlier keep their copy. You can\u{2019}t undo this.") }
                    // The page's primary action, outermost (rule 4).
                    Button("Edit") { sheet = .editor(skill.id, file.id, EditorLaunch()) }
                }
            }
        }
    }
}

/// The exact text, each line numbered in a grey gutter. A long line wraps, and keeps its number beside its first line.
struct SourceView: View {
    let text: String
    var body: some View {
        let lines = text.components(separatedBy: "\n").dropLast(text.hasSuffix("\n") ? 1 : 0)
        let gutter = CGFloat(String(lines.count).count) * 9 + 4
        VStack(alignment: .leading, spacing: 2) {
            ForEach(Array(lines.enumerated()), id: \.offset) { index, line in
                HStack(alignment: .firstTextBaseline, spacing: 12) {
                    Text("\(index + 1)").foregroundStyle(.secondary).frame(width: gutter, alignment: .trailing)
                        .accessibilityHidden(true)
                    Text(line.isEmpty ? " " : line).frame(maxWidth: .infinity, alignment: .leading)
                }
                .font(.footnote.monospaced())
            }
        }
    }
}
