import SwiftUI

/// What the node's provider can do, stated plainly. Nothing is offered that it lacks.
struct SettingsView: View {
    @Environment(Store.self) private var store

    private let capabilities: [(id: String, title: String, alpha: Bool)] = [
        ("list", "List published sites", true),
        ("publish", "Publish a folder on its own port", true),
        ("remove", "Remove a site", true),
        ("edit", "Edit a site", false),
        ("switch", "Switch a site on or off", false),
        ("hostnames", "Hostnames and a shared port", false),
        ("docker", "Choose which Docker", false),
        ("log", "Read the server log", false),
    ]

    var body: some View {
        List {
            Section {
                LabeledContent("Provider", value: store.provider == .alpha ? "Alpha Pages provider" : "None on this node")
                    .accessibilityIdentifier("settings.provider")
                if store.provider == .alpha { LabeledContent("Sites open on", value: "127.0.0.1 (loopback)") }
            } footer: {
                if store.provider == .stock {
                    Text("Hosting is unavailable. The node's operator configures a Pages provider, its approved folders and its ports.")
                }
            }
            Section("Hosting capabilities") {
                ForEach(capabilities, id: \.id) { cap in
                    let ok = store.provider == .alpha && cap.alpha
                    Label {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(cap.title)
                            if !ok {
                                Text(store.provider == .stock ? "No provider" : "Not with the Alpha provider")
                                    .font(.footnote).foregroundStyle(.secondary)
                            }
                        }
                    } icon: {
                        Image(systemName: ok ? "checkmark.circle.fill" : "minus.circle")
                            .foregroundStyle(ok ? .green : .secondary)
                    }
                    .frame(minHeight: 44)
                    .accessibilityElement(children: .combine)
                    .accessibilityValue(ok ? "Supported" : "Not supported")
                    .accessibilityIdentifier("settings.capability.\(cap.id)")
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Settings")
    }
}

struct LogView: View {
    @Environment(Store.self) private var store
    var body: some View {
        ContentUnavailableView {
            Label("No Log Entries", systemImage: "doc.text")
        } description: {
            Text(store.provider == .stock
                 ? "This node has no Pages provider, so there is no server to log."
                 : "The Alpha provider runs each site in its own container and does not share its log with Pages.")
        }
        .accessibilityIdentifier("log.empty")
        .navigationTitle("Server Log")
    }
}
