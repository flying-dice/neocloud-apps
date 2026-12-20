// The server's own pages: its settings, as a Settings page of fields, choices and blue actions; and its log, a page of
// text on the white ground (STYLE-GUIDE rule 10).
import SwiftUI

struct SettingsView: View {
    @Environment(Store.self) private var store
    @FocusState private var editing: Bool

    var body: some View {
        @Bindable var store = store
        Form {
            Section {
                HStack(spacing: 12) {
                    Text("Port").frame(width: 92, alignment: .leading).foregroundStyle(store.portError == nil ? Color.primary : Color.warningText)
                    TextField("Port", text: $store.draftPort, prompt: Text("80")).keyboardType(.numberPad).focused($editing)
                        .accessibilityLabel("Port")
                }
                // Save and Revert beside what they act on, as the port's own actions (story 011).
                Button("Save") { store.savePort(); editing = false }.disabled(!store.canSavePort)
                Button("Revert to \(store.sharedPort)") { store.revertPort(); editing = false }.disabled(!store.portDirty)
            } header: {
                Text("Port for Hostnames")
            } footer: {
                if let error = store.portError { Text(error).foregroundStyle(Color.warningText) }
                else { Text("Every hostname is served on this port. At 80, addresses are plain names, like blog.home.") }
            }
            Section {
                // One of two choices, the chosen one ticked (Patterns/Settings app, "One of a few choices").
                Button { store.useThisMachine() } label: {
                    HStack {
                        Text("This Machine").foregroundStyle(Color.primary)
                        Spacer()
                        if store.local { Image(systemName: "checkmark").fontWeight(.semibold) }
                    }
                }
                .disabled(store.inFlight)
                if case .remote(let address) = store.docker {
                    HStack {
                        Text(address)
                        Spacer()
                        Image(systemName: "checkmark").fontWeight(.semibold).foregroundStyle(Color.accentColor)
                    }
                }
                HStack(spacing: 12) {
                    Text("Address").frame(width: 92, alignment: .leading).foregroundStyle(store.dockerAddressError == nil ? Color.primary : Color.warningText)
                    TextField("Address", text: $store.dockerDraft, prompt: Text("tcp://192.168.1.20:2375"))
                        .keyboardType(.URL).textInputAutocapitalization(.never).autocorrectionDisabled()
                        .accessibilityLabel("Address")
                }
                Button("Connect") { store.connect() }.disabled(!store.canConnect)
            } header: {
                Text("Docker")
            } footer: {
                if let error = store.dockerAddressError { Text(error).foregroundStyle(Color.warningText) }
                else {
                    Text("The server is one container on this Docker. It’s removed when no site is on, and rebuilt whenever anything changes. Folders are checked only on this machine’s Docker.")
                }
            }
        }
        .navigationTitle("Settings")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct LogView: View {
    @Environment(Store.self) private var store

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
    }
}
