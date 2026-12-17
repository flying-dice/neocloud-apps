import SwiftUI
import UIKit

struct ReaderView: View {
    @Bindable var store: Store
    @Bindable var ui: UIState
    let skill: Skill
    @State private var actions = false
    @Environment(\.horizontalSizeClass) private var hsc

    var body: some View {
        let file = store.selectedFile ?? skill.main
        let mode = Binding(get: { ui.modes[file.id] ?? .preview }, set: { ui.modes[file.id] = $0 })
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                header(file)
                PropertiesCard(skill: skill)
                FilesCard(store: store, skill: skill, current: file.id)
                if file.isMarkdown {
                    Picker("Reading mode", selection: mode) {
                        ForEach(ReadMode.allCases, id: \.self) { Text($0.rawValue) }
                    }
                    .pickerStyle(.segmented).controlSize(.large)
                    .accessibilityIdentifier("readMode")
                }
                if file.isMarkdown && mode.wrappedValue == .preview {
                    MarkdownText(text: file.isMain ? skill.frontMatter.body : file.text,
                                 noFrontMatter: file.isMain && !skill.frontMatter.present)
                } else { SourceText(text: file.text) }
            }
            .padding()
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .background(Color(.systemBackground))
        // Compact bar keeps identity once the header scrolls away: file, then skill.
        .navigationTitle(file.path)
        .navigationSubtitle(skill.name)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { toolbar(file) }
    }

    private func header(_ f: SkillFile) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: "sparkles.rectangle.stack").font(.title3).dynamicTypeSize(...DynamicTypeSize.xxxLarge).foregroundStyle(.tint)
                .frame(width: 44, height: 44)
                .background(Color.accentColor.opacity(0.14), in: .rect(cornerRadius: 10))
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text(skill.name).font(.title2.bold()).accessibilityIdentifier("reader.name")
                Text(f.path).font(.subheadline.monospaced()).foregroundStyle(.primary)
                    .textSelection(.enabled).accessibilityIdentifier("reader.path")
                    .accessibilityValue(ProcessInfo.processInfo.arguments.contains("-inspect-sends")
                                        ? Text("sends=\(store.sendAttempts)") : Text(""))
            }
        }
    }

    @ToolbarContentBuilder
    private func toolbar(_ f: SkillFile) -> some ToolbarContent {
        ToolbarItem(placement: .primaryAction) {
            HStack(spacing: 4) {
                if hsc == .regular {
                    Button { copy(f) } label: { Image(systemName: "doc.on.doc").frame(minWidth: 44, minHeight: 44).contentShape(.rect) }
                        .accessibilityLabel("Copy").accessibilityIdentifier("copy")
                }
                Button { ui.openEditor(store, skill.id, f.id) } label: {
                    Text("Edit").frame(minWidth: 44, minHeight: 44).contentShape(.rect)
                }
                .accessibilityLabel("Edit").accessibilityIdentifier("edit")
                Button { actions = true } label: {
                    Image(systemName: "ellipsis").frame(width: 44, height: 44).contentShape(.rect)
                }
                .accessibilityLabel("More").accessibilityIdentifier("more")
                .confirmationDialog("\(skill.name) · \(f.path)", isPresented: $actions, titleVisibility: .visible) {
                    if hsc != .regular {
                        Button("Copy \(f.path)", systemImage: "doc.on.doc") { copy(f) }.accessibilityIdentifier("copyItem")
                    }
                    Button("Add File…", systemImage: "doc.badge.plus") { ui.addFile = skill.id }
                    if !f.isMain {
                        Button("Delete File \u{201C}\(f.path)\u{201D}…", systemImage: "doc.badge.minus", role: .destructive) {
                            ui.confirmDeleteFile = (skill.id, f, skill.name)
                        }.accessibilityIdentifier("deleteFile")
                    }
                    Button("Delete Skill \u{201C}\(skill.name)\u{201D}…", systemImage: "trash", role: .destructive) {
                        ui.confirmDeleteSkill = skill
                    }.accessibilityIdentifier("deleteSkill")
                }
            }
            .buttonStyle(.plain).foregroundStyle(.tint)
        }
    }
    private func copy(_ f: SkillFile) {
        UIPasteboard.general.string = f.text
        store.announce("Copied \(f.path).")
    }
}

struct PropertiesCard: View {
    let skill: Skill
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Properties").font(.headline)
            VStack(alignment: .leading, spacing: 8) {
                Text(skill.description.isEmpty
                     ? "No description. Start SKILL.md with front matter holding a description line."
                     : skill.description)
                if skill.version != nil || !skill.tags.isEmpty {
                    let chips = Group {
                        if let v = skill.version { Chip(text: "v\(v)") }
                        ForEach(skill.tags, id: \.self) { Chip(text: $0) }
                    }
                    ViewThatFits(in: .horizontal) {   // stack vertically at large type, never clip
                        HStack(spacing: 6) { chips }
                        VStack(alignment: .leading, spacing: 6) { chips }
                    }
                }
                Text("Agents keep earlier copies. New requests get the saved files.")
                    .font(.footnote).foregroundStyle(.primary)
            }
            .padding(12).frame(maxWidth: .infinity, alignment: .leading)
            .background(Color(.secondarySystemBackground), in: .rect(cornerRadius: 12))
        }
        .accessibilityIdentifier("properties")
    }
}

struct Chip: View {
    let text: String
    var body: some View {
        Text(text).font(.caption.weight(.semibold)).lineLimit(1)
            .padding(.horizontal, 8).padding(.vertical, 4)
            .background(Color(.tertiarySystemFill), in: .capsule)
    }
}

struct FilesCard: View {
    @Bindable var store: Store
    let skill: Skill
    let current: UUID
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Files").font(.headline)
            VStack(spacing: 0) {
                let files = skill.ordered
                ForEach(files) { f in
                    Button { store.selectedFileID = f.id } label: {
                        HStack {
                            Image(systemName: f.isMain ? "star.square" : "doc.text").accessibilityHidden(true)
                            Text(f.path).font(.callout.monospaced()).lineLimit(2).truncationMode(.middle)
                            Spacer()
                            if f.id == current { Image(systemName: "checkmark").foregroundStyle(.tint) }
                        }
                        .padding(.horizontal, 12).frame(minHeight: 44).contentShape(.rect)
                    }
                    .foregroundStyle(.primary)
                    .accessibilityAddTraits(f.id == current ? .isSelected : [])
                    .accessibilityIdentifier("file.\(f.path)")
                    if f.id != files.last?.id { Divider().padding(.leading, 12) }
                }
            }
            .background(Color(.secondarySystemBackground), in: .rect(cornerRadius: 12))
        }
    }
}

struct MarkdownText: View {
    let text: String
    var noFrontMatter = false
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            if noFrontMatter {
                Text("This SKILL.md has no front matter. Start it with --- lines holding a description.")
                    .font(.footnote)
            }
            ForEach(Array(text.components(separatedBy: "\n").enumerated()), id: \.offset) { _, line in
                if line.hasPrefix("# ") { Text(line.dropFirst(2)).font(.title2.bold()) }
                else if line.hasPrefix("## ") { Text(line.dropFirst(3)).font(.headline) }
                else if line.hasPrefix("- ") { Text("•  " + line.dropFirst(2)) }
                else if !line.isEmpty { Text(line) }
            }
        }
        .textSelection(.enabled).accessibilityIdentifier("preview")
    }
}

/// Every line wraps and keeps its number beside its first visual line.
struct SourceText: View {
    let text: String
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            ForEach(Array(text.components(separatedBy: "\n").enumerated()), id: \.offset) { i, l in
                HStack(alignment: .firstTextBaseline, spacing: 10) {
                    Text("\(i + 1)").foregroundStyle(.secondary).frame(minWidth: 24, alignment: .trailing)
                        .accessibilityHidden(true)
                    Text(l.isEmpty ? " " : l).fixedSize(horizontal: false, vertical: true)
                }
            }
        }
        .font(.callout.monospaced()).textSelection(.enabled).accessibilityIdentifier("source")
    }
}
