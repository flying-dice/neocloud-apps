// Choosing another Docker (story 018), as Files' Connect to Server: one address, Cancel and Connect in the bar. And the
// page Docker being unreachable leaves (story 017).
import SwiftUI

struct ConnectView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var address = ProcessInfo.processInfo.arguments.contains("-invalid") ? "build-box:2376" : ""
    @FocusState private var focused: Bool

    var body: some View {
        let valid = Rules.validAddress(address)
        NavigationStack {
            // As Files' Connect to Server (iOS 18.6, measured): one row, its label inline, focused on opening.
            Form {
                Section {
                    LabeledContent("Address") {
                        TextField("unix:///var/run/docker.sock", text: $address)
                            .keyboardType(.URL).textInputAutocapitalization(.never).autocorrectionDisabled()
                            .foregroundStyle(valid ? Color.primary : .red)
                            .focused($focused)
                    }
                } footer: {
                    if valid {
                        Text("A unix://, tcp:// or ssh:// address. Leave it empty for this node’s Docker. Containers remembers it.")
                    } else {
                        Text(Rules.addressRule).foregroundStyle(.red)
                    }
                }
            }
            .onAppear { focused = true }
            .navigationTitle("Connect to Docker")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Connect") { store.address = address; store.unreachable = nil; dismiss() }
                        .fontWeight(.semibold).disabled(!valid)
                }
            }
        }
    }
}

/// Docker can't be reached (story 017): one page with Docker's reason, Try Again, and another Docker.
struct UnreachableView: View {
    @Environment(Store.self) private var store
    let reason: String
    @Binding var sheet: SheetRoute?
    var body: some View {
        ContentUnavailableView {
            Label("Can’t Reach Docker", systemImage: "exclamationmark.triangle")
        } description: {
            Text(reason).textSelection(.enabled)
        } actions: {
            Button("Try Again") { store.unreachable = nil }.buttonStyle(.bordered)
            Button("Connect to Another Docker…") { sheet = .connect }
        }
        .navigationTitle("Docker")
        .navigationBarTitleDisplayMode(.inline)
    }
}
