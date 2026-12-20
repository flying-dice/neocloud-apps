// The sites, as iOS 18 Settings' Wi-Fi page lists networks: the state of the whole first, then one row per site.
import SwiftUI

struct SiteListView: View {
    @Environment(Store.self) private var store
    let place: Place
    /// The window shows the open site beside the list (an iPad): Add Site sits top right of the site's panel, not here
    /// (STYLE-GUIDE rule 20). The list's own column reports a compact width there, so RootView says.
    var wide = false
    /// A swipe's Remove asks first, as the open site's Remove Site does.
    @State private var removing: Site?

    var body: some View {
        @Bindable var store = store
        let shown = store.load == .ready ? store.visible(in: place) : []
        List(selection: $store.selection) {
            if !shown.isEmpty {
                // The server's state, where the person looks at their sites (stories 001 and 009).
                Section { StatusRows() }
                Section {
                    ForEach(shown) { site in SiteRow(site: site, chevron: !wide).tag(site.id)
                        // Swipe right to turn a site on or off in one step (a full swipe), left to remove it.
                        .swipeActions(edge: .leading, allowsFullSwipe: true) {
                            Button { store.setEnabled(site.id, !site.enabled) } label: {
                                Label(site.enabled ? "Turn Off" : "Turn On", systemImage: site.enabled ? "circle" : "checkmark.circle")
                            }
                            .tint(site.enabled ? .gray : .green)
                            .disabled(store.inFlight)
                        }
                        .swipeActions(edge: .trailing) {
                            Button(role: .destructive) { removing = site } label: { Label("Remove", systemImage: "trash") }
                                .disabled(store.inFlight)
                        }
                    }
                } header: {
                    Text("\(shown.count) Site\(shown.count == 1 ? "" : "s")")
                }
            }
        }
        .listStyle(.insetGrouped)
        .overlay {
            if store.load == .failed {
                ContentUnavailableView {
                    Label("Pages Didn’t Load", systemImage: "exclamationmark.triangle")
                } description: {
                    Text("The node didn’t answer. Check your connection, then try again.")
                } actions: {
                    Button("Try Again") { store.tryAgain() }.buttonStyle(.bordered)
                }
            } else if store.load == .unavailable {
                ContentUnavailableView("Hosting Unavailable", systemImage: "globe",
                                       description: Text("This node has no way to publish sites. Whoever runs it can turn hosting on."))
            } else if shown.isEmpty {
                if !store.query.isEmpty {
                    ContentUnavailableView.search(text: store.query)
                } else if store.sites.isEmpty {
                    ContentUnavailableView {
                        Label("No Sites", systemImage: "globe")
                    } description: {
                        Text("Publish a folder of this machine as a site, and others on your network can read it in a browser.")
                    } actions: {
                        Button("Add Site") { store.openAdd() }.buttonStyle(.bordered).disabled(!store.canAdd)
                    }
                } else {
                    ContentUnavailableView(place == .missing ? "No Missing Folders" : "No Sites \(place.title)", systemImage: place.symbol,
                                           description: Text(place == .missing ? "Every site that is on has its folder." : "Sites appear here when they’re \(place.title.lowercased())."))
                }
            }
        }
        // The house search: on the page under the bar, not in the bar's drawer (STYLE-GUIDE rule 3).
        .safeAreaInset(edge: .top, spacing: 0) {
            if store.load == .ready && !store.sites.isEmpty {
                PageSearchBar(text: $store.query).padding(.horizontal, 8).background(Color(.systemGroupedBackground))
            }
        }
        .navigationTitle(place.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            if !wide { ToolbarItem(placement: .primaryAction) { AddSiteButton() } }
        }
        .confirmationDialog("“\(removing?.name ?? "")” is no longer served. Its folder is not touched.",
                            isPresented: Binding(get: { removing != nil }, set: { if !$0 { removing = nil } }),
                            titleVisibility: .visible, presenting: removing) { site in
            Button("Remove Site", role: .destructive) { store.remove(site.id); removing = nil }
        }
    }
}

/// The server's state as one row, and what to do when it isn't serving as it should (stories 001, 009, 015).
struct StatusRows: View {
    @Environment(Store.self) private var store

    var body: some View {
        if let problem = store.problem {
            row(icon: "exclamationmark.triangle.fill", tint: store.dockerDown || store.container == .stopped || store.container == .absent ? .red : .orange,
                title: problem.title, detail: problem.detail)
            Button("Try Again") { store.tryAgain() }.disabled(store.rebuilding)
        } else if store.stale {
            row(icon: "exclamationmark.triangle.fill", tint: .orange, title: "These sites may be out of date",
                detail: "Pages couldn’t refresh them: the node didn’t answer.")
            Button("Try Again") { store.tryAgain() }
        } else {
            let status = store.status
            row(icon: status.tone == .good ? "checkmark.circle.fill" : status.tone == .idle ? "circle" : "exclamationmark.triangle.fill",
                tint: status.tone == .good ? .green : status.tone == .idle ? .secondary : .orange,
                title: status.label, detail: store.dockerLabel, working: status.tone == .working)
        }
    }

    private func row(icon: String, tint: Color, title: String, detail: String, working: Bool = false) -> some View {
        HStack(spacing: 12) {
            Group {
                if working { ProgressView() } else { Image(systemName: icon).font(.system(size: 20)).foregroundStyle(tint) }
            }
            .frame(width: 29).accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                Text(detail).font(.subheadline).foregroundStyle(.secondary)
            }
        }
        .padding(.vertical, 2)
        .alignmentGuide(.listRowSeparatorLeading) { _ in 41 }
    }
}

/// A site as Settings draws a page: its icon on a tile of the state's colour, its name over its line (addresses, or why
/// it isn't served), and a chevron on iPhone (STYLE-GUIDE rule 11). The tile is never the only sign: the line says it.
struct SiteRow: View {
    @Environment(Store.self) private var store
    let site: Site
    var chevron = true

    var body: some View {
        let state = store.state(of: site)
        HStack(spacing: 12) {
            SiteTile(state: state)
            VStack(alignment: .leading, spacing: 2) {
                Text(site.name).lineLimit(1)
                Text(store.line(of: site)).font(.subheadline).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer(minLength: 4)
            if store.changing == site.id { ProgressView() }
            else if chevron { Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary) }
        }
        .padding(.vertical, 1)
        .alignmentGuide(.listRowSeparatorLeading) { _ in 41 }
    }
}

/// Settings' white-on-colour icon: blue when the site is served or about to be, grey when off, orange with a warning
/// when its folder is missing.
struct SiteTile: View {
    let state: SiteState
    var size: CGFloat = 29
    var body: some View {
        let missing = if case .missing = state { true } else { false }
        Image(systemName: missing ? "exclamationmark.triangle.fill" : "globe")
            .font(.system(size: size * 0.55, weight: .medium))
            .foregroundStyle(.white)
            .frame(width: size, height: size)
            .background(missing ? Color.orange : state == .off ? Color.gray : Color.blue, in: RoundedRectangle(cornerRadius: size * 0.225, style: .continuous))
            .accessibilityHidden(true)
    }
}

/// The house search field (packages/shell/STYLE-GUIDE.md rule 3): on the page's ground under the bar, not in the bar's
/// drawer where `.searchable` puts it. A UIKit search bar, so the spec extractor records a search field, as the web's
/// is; its trailing button is the dictation mic, as Settings' search shows it. (Assistants' AgentListView.swift.)
struct PageSearchBar: UIViewRepresentable {
    @Binding var text: String

    func makeCoordinator() -> Coordinator { Coordinator(text: $text) }

    func makeUIView(context: Context) -> UISearchBar {
        let bar = UISearchBar()
        bar.searchBarStyle = .minimal
        bar.placeholder = "Search"
        bar.delegate = context.coordinator
        bar.setImage(UIImage(systemName: "mic.fill")?.withTintColor(.systemGray, renderingMode: .alwaysOriginal), for: .bookmark, state: .normal)
        bar.showsBookmarkButton = true
        DispatchQueue.main.async { Self.nameDictation(in: bar) }
        return bar
    }

    func updateUIView(_ bar: UISearchBar, context: Context) {
        if bar.text != text { bar.text = text }
    }

    /// The mic button's name, for VoiceOver and the spec ("Dictate", as the web's).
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
