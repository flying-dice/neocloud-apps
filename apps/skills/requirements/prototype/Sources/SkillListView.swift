// The skills in the chosen place, by name: each its name over the start of its description, as the house lists notes
// (rule 11), with the search field on the page under the bar (rule 3) and the count at the foot, as Files counts a
// folder's items.
import SwiftUI

struct SkillListView: View {
    @Environment(Store.self) private var store
    @Binding var sheet: SheetRoute?
    /// The window shows the skill beside the list (an iPad): Add Skill then sits top right of the skill's panel, not here
    /// (STYLE-GUIDE rule 20). The list's own column reports a compact width there, so RootView says.
    var wide = false

    var body: some View {
        @Bindable var store = store
        let skills = store.failed ? [] : store.visible
        List(selection: $store.selection) {
            if !skills.isEmpty {
                Section {
                    ForEach(skills) { skill in SkillRow(skill: skill).tag(skill.id) }
                } footer: {
                    Text(skills.count == 1 ? "1 skill" : "\(skills.count) skills").frame(maxWidth: .infinity)
                }
            }
        }
        .listStyle(.insetGrouped)
        // The list's own grouped ground in every state: an inset-grouped List with no rows draws white, so with no skills,
        // or none loaded, the screen would jump from grey to white (rule 10). The ground is the List's, set once here.
        .scrollContentBackground(.hidden)
        .background(Color(.systemGroupedBackground))
        // The first group sits close under the search field, as the house puts a list's first header (rule 3).
        .contentMargins(.top, 10, for: .scrollContent)
        .overlay {
            if store.failed {
                ContentUnavailableView {
                    Label("Skills Didn\u{2019}t Load", systemImage: "exclamationmark.triangle")
                } description: {
                    Text("The node didn\u{2019}t answer. Check your connection, then try again.")
                } actions: {
                    Button("Try Again") { store.failed = false }.buttonStyle(.bordered)
                }
            } else if skills.isEmpty && !store.query.isEmpty {
                ContentUnavailableView.search(text: store.query)
            } else if skills.isEmpty {
                ContentUnavailableView("No Skills", systemImage: "book",
                    description: Text("A skill is instructions, and the files they refer to, that agents can be given. Tap + to add one."))
            }
        }
        // The house search: on the page under the bar (PageSearchBar), not in the bar's drawer. It stays in every state,
        // no skills and didn't load included, as Chats' and Assistants' do (decision 007).
        .safeAreaInset(edge: .top, spacing: 0) {
            PageSearchBar(text: $store.query).padding(.horizontal, 8).background(Color(.systemGroupedBackground))
        }
        .navigationTitle((store.place ?? .all).title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            // Add Skill stays in every state, didn't load included, as Chats keeps compose (decision 007).
            if !wide {
                ToolbarItem(placement: .primaryAction) {
                    Button { sheet = .newSkill("") } label: { Label("Add Skill", systemImage: "plus") }
                }
            }
        }
    }
}

/// A skill's row: its name (cut short with an ellipsis when it doesn't fit), and the start of its description on a
/// second line in grey (STYLE-GUIDE rule 11).
struct SkillRow: View {
    let skill: Skill
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(skill.name).lineLimit(1).truncationMode(.tail)
            Text(skill.description.isEmpty ? "No description" : skill.description)
                .font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .combine)
    }
}

/// The house search field (packages/shell/STYLE-GUIDE.md rule 3): on the page's ground under the bar, not in the bar's
/// drawer where `.searchable` puts it. A UIKit search bar, so the spec extractor records a search field, as the web's
/// is; its trailing button is the dictation mic, as Files' and Contacts' search shows it. (Chats' PageSearchBar.)
struct PageSearchBar: UIViewRepresentable {
    @Binding var text: String

    func makeCoordinator() -> Coordinator { Coordinator(text: $text) }

    func makeUIView(context: Context) -> UISearchBar {
        let bar = UISearchBar()
        bar.searchBarStyle = .minimal
        bar.placeholder = "Search"
        bar.text = text
        bar.delegate = context.coordinator
        bar.setImage(UIImage(systemName: "mic.fill")?.withTintColor(.systemGray, renderingMode: .alwaysOriginal), for: .bookmark, state: .normal)
        bar.showsBookmarkButton = true
        DispatchQueue.main.async { Self.nameDictation(in: bar) }
        return bar
    }

    func updateUIView(_ bar: UISearchBar, context: Context) {
        if bar.text != text { bar.text = text }
    }

    private static func nameDictation(in view: UIView) {
        for sub in view.subviews {
            if let button = sub as? UIButton, button.frame.width < 40 { button.accessibilityLabel = "Dictate" }
            nameDictation(in: sub)
        }
    }

    final class Coordinator: NSObject, UISearchBarDelegate {
        @Binding var text: String
        init(text: Binding<String>) { _text = text }
        func searchBar(_ searchBar: UISearchBar, textDidChange searchText: String) { text = searchText }
        func searchBarSearchButtonClicked(_ searchBar: UISearchBar) { searchBar.resignFirstResponder() }
    }
}
