// The server's own pages: its settings, as a Settings page of values, each opening its own page; and its log, a page of
// text on the white ground (STYLE-GUIDE rule 10). On iPad both open in the item column, beside the list.
import SwiftUI

struct SettingsView: View {
    @Environment(Store.self) private var store
    /// On iPad Settings is the item column's page, beside the list (STYLE-GUIDE rule 19), as iOS 18 Settings opens a
    /// sidebar page in its detail column (measured on the iPad simulator).
    var wide = false

    var body: some View {
        @Bindable var store = store
        // Each value a row with its value in grey and a chevron, as iOS 18 Wi-Fi's Configure IP and Configure Proxy: the
        // value is changed on its own page, with Save in the bar (STYLE-GUIDE rule 4), never by action rows in the list.
        List {
            Section {
                valueRow("Port for Hostnames", value: String(store.sharedPort), page: .port)
            } footer: {
                Text("Every hostname is served on this port. At 80, addresses are plain names, like blog.home.")
            }
            Section {
                valueRow("Docker", value: store.dockerValue, page: .docker)
            } footer: {
                Text("The server is one container on this Docker. It’s removed when no site is on, and rebuilt whenever anything changes.")
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle("Settings")
        .navigationBarTitleDisplayMode(.inline)
        .modifier(ItemBar(wide: wide))
        .navigationDestination(item: $store.settingPage) { page in
            switch page {
            case .port: PortPage()
            case .docker: DockerPage()
            }
        }
    }

    private func valueRow(_ title: String, value: String, page: SettingPage) -> some View {
        Button { store.openSetting(page) } label: {
            HStack(spacing: 12) {
                Text(title).foregroundStyle(Color.primary)
                Spacer(minLength: 8)
                // Named colours: a button's .secondary is its tint's, and a value is grey, not blue.
                Text(value).foregroundStyle(Color(.secondaryLabel)).lineLimit(1).truncationMode(.middle)
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(Color(.tertiaryLabel))
            }
        }
        .accessibilityLabel(title)
        .accessibilityValue(value)
    }
}

/// The port for hostnames: one field, checked as typed, Save in the bar once it is a new, valid port. Going back
/// discards what was typed, which is how the port is put back as it was (story 011).
struct PortPage: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var store = store
        Form {
            Section {
                HStack(spacing: 12) {
                    Text("Port").frame(width: 92, alignment: .leading).foregroundStyle(store.portError == nil ? Color.primary : Color.warningText)
                    TextField("Port", text: $store.draftPort, prompt: Text("80")).keyboardType(.numberPad)
                        .accessibilityLabel("Port")
                }
            } footer: {
                if let error = store.portError { Text(error).foregroundStyle(Color.warningText) }
                else { Text("Every hostname is served on this port. At 80, addresses are plain names, like blog.home. No site can take it as its own port.") }
            }
        }
        .navigationTitle("Port for Hostnames")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .confirmationAction) {
                Button("Save") { store.savePort() }.disabled(!store.canSavePort)
            }
        }
    }
}

/// Which Docker: one of two choices, the chosen one ticked (Patterns/Settings app), and under Another Machine its
/// address, as Configure Proxy's Manual shows its fields. Save in the bar once the choice differs and is complete.
struct DockerPage: View {
    @Environment(Store.self) private var store

    var body: some View {
        @Bindable var store = store
        Form {
            Section {
                choice("This Machine", .thisMachine)
                choice("Another Machine", .another)
            } footer: {
                Text("The server is one container on this Docker. It’s removed when no site is on, and rebuilt whenever anything changes.")
            }
            if store.dockerChoice == .another {
                Section {
                    HStack(spacing: 12) {
                        Text("Address").frame(width: 92, alignment: .leading).foregroundStyle(store.dockerAddressError == nil ? Color.primary : Color.warningText)
                        TextField("Address", text: $store.dockerDraft, prompt: Text("tcp://192.168.1.20:2375"))
                            .keyboardType(.URL).textInputAutocapitalization(.never).autocorrectionDisabled()
                            .accessibilityLabel("Address")
                    }
                } footer: {
                    if let error = store.dockerAddressError { Text(error).foregroundStyle(Color.warningText) }
                    else { Text("The other machine’s Docker, like tcp://192.168.1.20:2375. Folders are checked only on this machine’s Docker.") }
                }
            }
        }
        .navigationTitle("Docker")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .confirmationAction) {
                Button("Save") { store.saveDocker() }.disabled(!store.canSaveDocker)
            }
        }
    }

    private func choice(_ title: String, _ value: DockerChoice) -> some View {
        Button { store.dockerChoice = value } label: {
            HStack {
                Text(title).foregroundStyle(Color.primary)
                Spacer()
                if store.dockerChoice == value { Image(systemName: "checkmark").fontWeight(.semibold) }
            }
        }
        .accessibilityAddTraits(store.dockerChoice == value ? .isSelected : [])
    }
}

/// The item column's bar on iPad (STYLE-GUIDE rules 19 and 20): the expand arrows leading, Add Site outermost on the
/// trailing side. Nothing on iPhone, where the list's bar holds Add Site.
struct ItemBar: ViewModifier {
    var wide: Bool
    @Environment(\.expansion) private var expansion

    func body(content: Content) -> some View {
        content.toolbar {
            if wide, let toggle = expansion.toggle {
                ToolbarItem(placement: .topBarLeading) {
                    Button(action: toggle) {
                        Image(systemName: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                    }
                    .accessibilityLabel(expansion.expanded ? "Exit Full Screen" : "Full Screen")
                }
            }
            if wide { ToolbarItem(placement: .primaryAction) { AddSiteButton() } }
        }
    }
}

struct LogView: View {
    @Environment(Store.self) private var store
    /// On iPad the log is the item column's page, beside the list, and the expand arrows give it the whole window.
    var wide = false

    var body: some View {
        Group {
            if store.dockerDown {
                ContentUnavailableView {
                    Label("Docker Isn’t Answering", systemImage: "exclamationmark.triangle")
                } description: {
                    Text("The log can’t be read until Docker answers. You can choose another Docker in Settings.")
                } actions: {
                    Button("Open Settings") { store.place = .settings }.buttonStyle(.bordered)
                }
            } else if store.container == .absent || store.log.isEmpty {
                ContentUnavailableView("No Log", systemImage: "doc.text",
                                       description: Text("The server has no container. It writes here once a site is on."))
            } else {
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        if store.logFailed {
                            // The last text read stays; the person is told and can try again (story 013).
                            HStack(spacing: 8) {
                                Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(.orange).accessibilityHidden(true)
                                Text("The log couldn’t be read. This is what it said last.").font(.subheadline).foregroundStyle(.secondary)
                                Spacer(minLength: 4)
                                // A 44 pt target, though its words are small.
                                Button("Try Again") { store.logFailed = false }.font(.subheadline)
                                    .frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())
                            }
                        }
                        Text(store.log.joined(separator: "\n"))
                            .font(.system(.footnote, design: .monospaced))
                            .textSelection(.enabled)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    .padding(16)
                }
                .defaultScrollAnchor(.bottom, for: .initialOffset)
                .background(Color(.systemBackground))
            }
        }
        .navigationTitle("Log")
        .navigationBarTitleDisplayMode(.inline)
        .modifier(ItemBar(wide: wide))
    }
}
