// The open skill, as iOS 18 Files shows a folder's Info and its contents together: what it's for (its description),
// its details from SKILL.md's front matter, then its files, SKILL.md first. Each file opens one step in to be read.
import SwiftUI

struct SkillView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.expansion) private var expansion
    @Binding var sheet: SheetRoute?

    var body: some View {
        @Bindable var store = store
        if let skill = store.skill(store.selection) {
            page(skill)
                .navigationTitle(skill.name)
                .navigationBarTitleDisplayMode(.inline)
                .toolbar { toolbar(skill) }
        } else {
            ContentUnavailableView("No Skill Open", systemImage: "book",
                                   description: Text(store.skills.isEmpty ? "Add a skill to get started." : "Choose a skill from the list."))
                .toolbar {
                    // iPad: Add Skill top right of the rightmost panel, with or without a skill open (STYLE-GUIDE rule 20).
                    if sizeClass == .regular && !store.failed {
                        ToolbarItem(placement: .primaryAction) { addSkill }
                    }
                }
        }
    }

    private var addSkill: some View {
        Button { sheet = .newSkill("") } label: { Label("Add Skill", systemImage: "plus") }
    }

    private func page(_ skill: Skill) -> some View {
        let front = skill.frontMatter
        return List {
            Section("Description") {
                Text(skill.description.isEmpty ? "No description" : skill.description)
                    .foregroundStyle(skill.description.isEmpty ? .secondary : .primary)
            }
            Section("Details") {
                LabeledContent("Name") { Text(skill.name).multilineTextAlignment(.trailing) }
                ForEach(skill.details, id: \.key) { field in
                    LabeledContent(field.key.capitalized) { Text(field.value).multilineTextAlignment(.trailing) }
                }
                if !skill.tags.isEmpty {
                    LabeledContent("Tags") { Text(skill.tags.joined(separator: ", ")).multilineTextAlignment(.trailing) }
                }
            }
            Section {
                ForEach(skill.ordered) { file in
                    NavigationLink(value: file.id) {
                        Label {
                            VStack(alignment: .leading, spacing: 1) {
                                // A long path is cut in the middle, so its start and its extension both show.
                                Text(file.path).lineLimit(1).truncationMode(.middle)
                                Text(file.summary).font(.subheadline).foregroundStyle(.secondary)
                            }
                        } icon: { Image(systemName: file.isMarkdown ? "doc.text" : "doc.plaintext") }
                    }
                }
                Button { sheet = .newFile(skill.id) } label: { Text("Add File") }
            } header: {
                Text("Files")
            } footer: {
                if !front.present {
                    Text("SKILL.md has no front matter. Add a description between two --- lines at its top, so agents know when to use this skill.")
                }
            }
        }
        .listStyle(.insetGrouped)
    }

    @ToolbarContentBuilder
    private func toolbar(_ skill: Skill) -> some ToolbarContent {
        if sizeClass == .regular, let toggle = expansion.toggle {
            // As iPadOS Notes: expand to fill the window (hiding the list), and collapse back (STYLE-GUIDE rule 19).
            ToolbarItem(placement: .topBarLeading) {
                Button(action: toggle) {
                    Label(expansion.expanded ? "Exit Full Screen" : "Full Screen",
                          systemImage: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                }
            }
        }
        ToolbarItemGroup(placement: .primaryAction) {
            // ⋯ holds the rest (rule 4); Delete Skill last, in red.
            Menu {
                Button { sheet = .renameSkill(skill.id) } label: { Label("Rename Skill", systemImage: "pencil") }
                Button { sheet = .newFile(skill.id) } label: { Label("Add File", systemImage: "doc.badge.plus") }
                Section {
                    Button(role: .destructive) { store.confirmingDelete = true } label: { Label("Delete Skill", systemImage: "trash") }
                }
            } label: { Label("More", systemImage: "ellipsis.circle") }
            // A skill is gone for good once deleted, so the app asks first, as Contacts asks before deleting a contact.
            // Asked from ⋯, so on iPad the question points at it.
            .confirmationDialog("Delete \u{201C}\(skill.name)\u{201D}?", isPresented: Bindable(store).confirmingDelete, titleVisibility: .visible) {
                Button("Delete Skill", role: .destructive) { store.deleteSkill(skill.id) }
            } message: {
                Text("Agents given this skill earlier keep their copy. You can\u{2019}t undo this.")
            }
            if sizeClass == .regular { addSkill }
        }
    }
}
