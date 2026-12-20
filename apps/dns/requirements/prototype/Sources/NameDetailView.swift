// A name's detail, as a contact's card in iOS 18 Contacts: what the server answers for it, its other addresses (each
// opens), how to change the address, and Delete in red at the foot, asked first.
import SwiftUI

struct NameDetailView: View {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav
    let id: Int

    var body: some View {
        @Bindable var nav = nav
        if let record = store.record(id) {
            let others = store.others(of: record)
            List {
                Section {
                    ForEach(record.answers, id: \.self) { name in
                        LabeledContent { Text(record.address).textSelection(.enabled) } label: { Text(name).lineLimit(2) }
                    }
                } header: {
                    Text("Answers")
                } footer: {
                    Text("To change the address, delete this name and add it again.")
                }
                if !others.isEmpty {
                    Section("Other Addresses") {
                        ForEach(others) { other in
                            Button { nav.choose(other.id) } label: {
                                HStack {
                                    Text(other.address).foregroundStyle(Color.primary)
                                    Spacer()
                                    Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(Color(uiColor: .tertiaryLabel))
                                }
                            }
                        }
                    }
                }
                Section {
                    Button(others.isEmpty ? "Delete Name" : "Delete This Address", role: .destructive) { nav.askDelete = true }
                        // On the button, so on iPad the question points at it (a popover), as Contacts' does.
                        .modifier(DeleteConfirmation(record: record, isPresented: $nav.askDelete))
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle(record.name)
            .navigationBarTitleDisplayMode(.inline)
        } else {
            // Removed by an agent or another window while open (story 015): the detail no longer shows it as held, and
            // says what went, where the person is looking. No passing message (rule 18). Back (iPhone) or another name
            // (iPad) leaves it.
            let gone = store.removedElsewhere[id]
            ContentUnavailableView {
                Label("Name Removed", systemImage: "globe")
            } description: {
                Text(gone.map { "\u{201C}\($0.name)\u{201D} at \($0.address) was removed by an agent or another window. Machines can no longer reach it by this name." }
                     ?? "This name was removed by an agent or another window.")
            }
            .navigationTitle("")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}

/// Delete, asked first (decision 001): what goes, named, and that machines will stop reaching it by that name. After
/// deleting, the detail closes and the list shows the names that are left (story 005).
struct DeleteConfirmation: ViewModifier {
    @Environment(Store.self) private var store
    @Environment(Navigation.self) private var nav
    let record: DnsRecord?
    @Binding var isPresented: Bool

    func body(content: Content) -> some View {
        let several = record.map { !store.others(of: $0).isEmpty } ?? false
        content.confirmationDialog("Delete \(record?.name ?? "") at \(record?.address ?? "")?", isPresented: $isPresented,
                                   titleVisibility: .visible, presenting: record) { record in
            Button(several ? "Delete This Address" : "Delete Name", role: .destructive) {
                store.delete(record.id)
                if nav.open == .name(record.id) { nav.close() }
                isPresented = false
            }
        } message: { record in
            Text(several ? "The server stops answering \(record.name) with this address. Its other addresses stay."
                         : "The server stops answering for \(record.name). Machines can no longer reach it by this name.")
        }
    }
}
