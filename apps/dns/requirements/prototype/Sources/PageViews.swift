// The DNS page's own pages: the log, and one page per setting, as iOS 18 Settings gives a setting with text its own
// page. A setting is kept only when saved: Save, top right, is there once the value is valid and different; going back
// leaves the saved value as it was (decision 003).
import SwiftUI

/// The server's own lines, read only, selectable: a page of text on the white ground (STYLE-GUIDE rule 10).
struct LogView: View {
    @Environment(Store.self) private var store

    var body: some View {
        Group {
            if store.state == .unavailable {
                // Story 016: told plainly, where the log would be.
                ContentUnavailableView("Not Available on This Host", systemImage: "server.rack",
                                       description: Text("This host can’t run the DNS server, so there’s no log. Your names and settings are kept."))
            } else if store.state == .dockerUnreachable {
                ContentUnavailableView("Docker Can’t Be Reached", systemImage: "shippingbox",
                                       description: Text("The log comes from Docker. Your names and settings are kept."))
            } else if !store.hasContainer {
                ContentUnavailableView("No Log Yet", systemImage: "doc.text",
                                       description: Text("The server writes here once it’s turned on."))
            } else {
                ScrollView {
                    Text(store.log.joined(separator: "\n"))
                        .font(.system(.footnote, design: .monospaced))
                        .textSelection(.enabled)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding()
                }
            }
        }
        .navigationTitle("Log")
        .navigationBarTitleDisplayMode(.inline)
    }
}

/// Save in the bar's trailing place, as the page's one action (rule 4). On iPhone saving returns to the DNS page, where
/// the new value shows in its row; on iPad that row is beside the page and changes there (decision 003).
private struct SaveButton: ToolbarContent {
    let title: String
    let enabled: Bool
    let save: () -> Void
    var body: some ToolbarContent {
        ToolbarItem(placement: .confirmationAction) {
            Button(title, action: save).fontWeight(.semibold).disabled(!enabled)
        }
    }
}

struct PortView: View {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav
    @State private var text = ""

    var body: some View {
        let problem = Rules.portProblem(text)
        Form {
            Section {
                TextField("53", text: $text).keyboardType(.numberPad)
            } footer: {
                if let problem { Text(problem).foregroundStyle(.red) }
                else { Text("The port your machines ask on. Most networks use 53.") }
            }
        }
        .navigationTitle("Port")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            SaveButton(title: "Save", enabled: problem == nil && Int(text) != store.settings.port) {
                store.savePort(text); nav.saved()
            }
        }
        .onAppear { text = nav.portDraft ?? "\(store.settings.port)" }
    }
}

/// The upstream servers as a list of addresses, as iOS 18 lists DNS servers (Wi-Fi › Configure DNS › Manual): each
/// removable, and Add Server below them.
struct UpstreamView: View {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav
    @State private var entries: [Entry] = []

    struct Entry: Identifiable, Equatable { let id = UUID(); var text: String }

    var body: some View {
        let texts = entries.map(\.text)
        let problem = Rules.upstreamProblem(texts)
        List {
            Section {
                ForEach($entries) { $entry in
                    TextField("Address", text: $entry.text)
                        .keyboardType(.numbersAndPunctuation)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                }
                .onDelete { entries.remove(atOffsets: $0) }
                if Rules.upstreams(texts).count < Rules.maxUpstreams {
                    Button { entries.append(Entry(text: "")) } label: {
                        HStack(spacing: 12) {
                            Image(systemName: "plus.circle.fill").foregroundStyle(.white, .green).font(.title3)
                            Text("Add Server")
                        }
                    }
                }
            } header: {
                Text("Servers")
            } footer: {
                if let problem { Text(problem).foregroundStyle(.red) }
                else if Rules.upstreams(texts).isEmpty {
                    Text("With no upstream servers, the server answers only for your own names.")
                } else {
                    Text("Names the server doesn’t hold are asked of these, in order.")
                }
            }
        }
        .listStyle(.insetGrouped)
        .environment(\.editMode, .constant(.active))
        .navigationTitle("Upstream Servers")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            SaveButton(title: "Save", enabled: problem == nil && Rules.upstreams(texts) != store.settings.upstreams) {
                store.saveUpstreams(texts); nav.saved()
            }
        }
        .onAppear { entries = store.settings.upstreams.map { Entry(text: $0) } }
    }
}

/// Which Docker runs the server: the one in use, its version and image, and another to use instead (story 010).
struct DockerView: View {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav
    @State private var text = ""

    var body: some View {
        let problem = Rules.dockerProblem(text)
        let reachable = store.state != .dockerUnreachable
        Form {
            Section {
                LabeledContent("In Use", value: store.dockerTitle)
                LabeledContent("Status", value: reachable ? "Connected" : "Can’t be reached")
                LabeledContent("Version", value: reachable ? "27.3.1" : "—")
                LabeledContent("Image", value: "coredns/coredns:1.11.3")
            }
            Section {
                TextField("tcp://192.168.1.5:2375", text: $text)
                    .keyboardType(.URL)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
            } header: {
                Text("Use Another Docker")
            } footer: {
                if let problem { Text(problem).foregroundStyle(.red) }
                else { Text("Leave it empty to use this machine’s Docker.") }
            }
        }
        .navigationTitle("Docker")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            let address = text.trimmingCharacters(in: .whitespaces)
            SaveButton(title: "Connect", enabled: problem == nil
                       && ((address.isEmpty ? nil : address) != store.settings.docker || store.state == .dockerUnreachable)) {
                store.connectDocker(text); nav.saved()
            }
        }
        .onAppear { text = store.settings.docker ?? "" }
    }
}
