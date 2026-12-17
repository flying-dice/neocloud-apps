import SwiftUI

private let selectedFill = Color.accentColor.opacity(0.18)

struct LibraryList: View {
    @Bindable var store: Store
    var onChoose: () -> Void = {}
    var body: some View {
        List {
            Section { row(.all, "All Skills", "square.stack", store.skills.count) }
            if !store.tagCounts.isEmpty {
                Section("Tags") {
                    ForEach(store.tagCounts, id: \.tag) { t in row(.tag(t.tag), t.tag, "tag", t.count) }
                }
            }
        }
        .listStyle(.insetGrouped)
    }
    private func row(_ lib: Library, _ title: String, _ icon: String, _ count: Int) -> some View {
        let on = store.library == lib
        return Button { store.choose(lib); onChoose() } label: {
            HStack {
                Label(title, systemImage: icon).lineLimit(2)
                Spacer()
                Text("\(count)").monospacedDigit().foregroundStyle(on ? Color.primary : Color.primary.opacity(0.76))
            }
            .frame(minHeight: 44).contentShape(.rect)
        }
        .foregroundStyle(.primary)
        .listRowBackground(on ? selectedFill : nil)
        .accessibilityAddTraits(on ? .isSelected : [])
        .accessibilityLabel("\(title), \(count) skill\(count == 1 ? "" : "s")")
        .accessibilityIdentifier("library.\(title)")
    }
}

struct SkillList: View {
    @Bindable var store: Store
    var onSelect: () -> Void = {}
    var body: some View {
        let items = store.visible
        List {
            Section {
                ForEach(items) { s in
                    let on = store.selectedSkillID == s.id
                    Button { onSelect(); store.select(s.id) } label: { SkillRow(skill: s, selected: on) }
                        .foregroundStyle(.primary)
                        .listRowBackground(on ? selectedFill : nil)
                        .accessibilityAddTraits(on ? .isSelected : [])
                        .accessibilityIdentifier("skill.\(s.name)")
                }
            } header: {
                if !items.isEmpty {
                    Text("\(items.count) skill\(items.count == 1 ? "" : "s")").accessibilityIdentifier("skillCount")
                }
            }
        }
        .listStyle(.plain)
        .overlay {
            if store.skills.isEmpty {
                ContentUnavailableView("No Skills Yet", systemImage: "sparkles",
                                       description: Text("Add a skill to give agents instructions."))
            } else if items.isEmpty {
                ContentUnavailableView.search(text: store.query)
            }
        }
    }
}

struct SkillRow: View {
    let skill: Skill
    let selected: Bool
    var body: some View {
        // Selected rows keep every line in primary ink over the fill.
        let ink = selected ? Color.primary : Color.primary.opacity(0.76)
        VStack(alignment: .leading, spacing: 3) {
            Text(skill.name).font(.headline).lineLimit(3)
            if !skill.description.isEmpty {
                Text(skill.description).font(.subheadline).foregroundStyle(ink).lineLimit(3)
            }
            Text(meta).font(.caption).foregroundStyle(ink).lineLimit(2)
        }
        .padding(.vertical, 4).frame(minHeight: 44, alignment: .leading).contentShape(.rect)
        .accessibilityElement(children: .combine)
    }
    private var meta: String {
        var parts: [String] = []
        if let v = skill.version { parts.append("v\(v)") }
        if !skill.tags.isEmpty { parts.append(skill.tags.joined(separator: ", ")) }
        let n = skill.others.count
        parts.append(n == 0 ? "No other files" : "\(n) other file\(n == 1 ? "" : "s")")
        return parts.joined(separator: " · ")
    }
}
