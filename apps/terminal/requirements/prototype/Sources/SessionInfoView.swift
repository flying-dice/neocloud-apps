// Session Info (story 014): what the session runs in, read-only, as a grouped page of values, as iOS 18 Settings'
// About lists them. Done closes it.
import SwiftUI

struct SessionInfoView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let session: Session

    var body: some View {
        // The live session, so the size follows the window while the sheet is open.
        let current = store.session(session.id) ?? session
        NavigationStack {
            Form {
                Section {
                    LabeledContent("Shell", value: Rules.shell)
                    LabeledContent("Started In", value: Rules.folder)
                    LabeledContent("Terminal Type", value: Rules.terminalType)
                }
                Section {
                    LabeledContent("Size", value: Rules.sizeText(columns: current.columns, rows: current.rows))
                    LabeledContent("Scrollback", value: "\(Rules.scrollback.formatted()) lines")
                    LabeledContent("Status", value: current.state.word)
                } footer: {
                    Text("Closing Terminal ends its sessions.")
                }
            }
            .navigationTitle("Session Info")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }.fontWeight(.semibold)
                }
            }
        }
    }
}
