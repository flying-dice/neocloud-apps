// An item's page (stories 004, 005, 009), as iOS 18 Passwords' page for a password (measured on the 18.6 simulator):
// grouped rows on the grey ground, the service's tile and name, the account, the password as dots until the person asks,
// then the actions, and Delete Item last. Fields put their label over their value, as Contacts' card, so a 200-character
// account or a 4,000-character password wraps in the row's full width (Passwords puts them side by side).
import SwiftUI

struct ItemView: View {
    @Environment(Store.self) private var store
    @Environment(\.horizontalSizeClass) private var sizeClass
    @Environment(\.expansion) private var expansion
    @Binding var adding: Bool
    @State private var confirmingDelete = false

    var body: some View {
        Group {
            if let item = store.selectedItem {
                page(item)
            } else {
                ContentUnavailableView("No Item Open", systemImage: "key",
                                       description: Text(store.phase == .ready && !store.items.isEmpty ? "Choose an item from the list." : ""))
            }
        }
        .toolbar {
            // iPad: Add Item top right of the rightmost panel, with or without an item open (STYLE-GUIDE rule 20);
            // the expand button at the leading edge hides the list so the item fills the window (rule 19).
            if sizeClass == .regular {
                if store.phase == .ready {
                    ToolbarItem(placement: .primaryAction) {
                        Button { adding = true } label: { Label("Add Item", systemImage: "plus") }
                    }
                }
                if let toggle = expansion.toggle, store.selectedItem != nil {
                    ToolbarItem(placement: .topBarLeading) {
                        Button(action: toggle) {
                            Image(systemName: expansion.expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.left.and.arrow.down.right")
                        }
                        .accessibilityLabel(expansion.expanded ? "Exit Full Screen" : "Full Screen")
                    }
                }
            }
        }
    }

    private func page(_ item: Item) -> some View {
        Form {
            Section {
                // As Passwords' page: the service's tile and its name at the head of the first group. The name wraps,
                // so a long one can be read in full (story 001).
                HStack(spacing: 16) {
                    ServiceTile(service: item.service, size: 56)
                    Text(item.service).font(.title3.weight(.semibold)).textSelection(.enabled)
                }
                .padding(.vertical, 4)
                Field(label: "Account", value: item.account)
                PasswordRow()
            } footer: {
                if case .refused(let why) = store.reveal {
                    Text(why).foregroundStyle(.red)
                }
            }

            Section {
                // Copying says so where it happened, not in a passing banner (STYLE-GUIDE rule 18).
                CopyRow(title: "Copy Account", done: store.copied == .account) { store.copyAccount() }
                if case .shown = store.reveal {
                    CopyRow(title: "Copy Password", done: store.copied == .password) { store.copyPassword() }
                }
            }

            Section {
                Button(role: .destructive) { confirmingDelete = true } label: {
                    if store.deleting {
                        HStack(spacing: 8) {
                            ProgressView()
                            Text("Deleting…").foregroundStyle(.secondary)
                        }
                        .accessibilityElement(children: .combine)
                    } else {
                        Text("Delete Item")
                    }
                }
                .disabled(store.deleting)
                // As Passwords' Delete Password: a confirmation from the bottom (iPhone), or pointing at this row (iPad),
                // naming the item and what goes (story 009).
                .confirmationDialog("Delete “\(item.service)”?", isPresented: $confirmingDelete, titleVisibility: .visible) {
                    Button("Delete Item", role: .destructive) { store.delete() }
                } message: {
                    Text("The password for \(item.account) is deleted from this node’s keychain, for every app that uses it.")
                }
            } footer: {
                // Story 013: the keychain may ask the person to allow the delete.
                if store.deleting { Text("It may ask you to allow this.") }
                else if let why = store.deleteError { Text(why).foregroundStyle(.red) }
            }
        }
        .navigationTitle(item.service)
        .navigationBarTitleDisplayMode(.inline)
        // -delete: the confirmation, once the page has slid in.
        .onAppear { if Launch.has("-delete") { DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { confirmingDelete = true } } }
    }
}

/// A row with its label over its value, as Passwords and Contacts show a field; long values wrap, so they can be read in
/// full (story 001).
struct Field: View {
    let label: String
    let value: String
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.subheadline).foregroundStyle(.secondary)
            Text(value).textSelection(.enabled)
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .combine)
    }
}

/// The password (story 004): dots and Show; while the keychain answers, a spinner and why it may wait; then the password
/// in a fixed-width face, selectable, wrapping on any character, and Hide.
struct PasswordRow: View {
    @Environment(Store.self) private var store

    var body: some View {
        HStack(alignment: .center, spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Password").font(.subheadline).foregroundStyle(.secondary)
                switch store.reveal {
                case .asking:
                    // Story 013: the keychain is working, and may ask the person to allow it.
                    HStack(spacing: 8) {
                        ProgressView()
                        Text("Asking the keychain…").foregroundStyle(.secondary)
                    }
                    Text("It may ask you to allow this.").font(.footnote).foregroundStyle(.secondary)
                case .shown(let text):
                    // Wrapped on any character: zero-width spaces between them let a long password break anywhere.
                    Text(text.map(String.init).joined(separator: "\u{200B}"))
                        .font(.body.monospaced())
                        .textSelection(.enabled)
                        .accessibilityLabel(text)
                default:
                    Text("••••••••").accessibilityLabel("Hidden")
                }
            }
            .accessibilityElement(children: .combine)
            Spacer(minLength: 0)
            // A 44 pt target, though the word is small (HIG).
            switch store.reveal {
            case .asking: EmptyView()
            case .shown: Button { store.hide() } label: { Text("Hide").frame(minWidth: 44, minHeight: 44).contentShape(Rectangle()) }.buttonStyle(.borderless)
            default: Button { store.show() } label: { Text("Show").frame(minWidth: 44, minHeight: 44).contentShape(Rectangle()) }.buttonStyle(.borderless)
            }
        }
        .padding(.vertical, 2)
    }
}

/// An action row in the tint (Contacts' card rows); once done it says so in place: "Copied" and a tick.
struct CopyRow: View {
    let title: String
    let done: Bool
    let action: () -> Void
    var body: some View {
        Button(action: action) {
            HStack {
                Text(title)
                Spacer()
                if done {
                    Label("Copied", systemImage: "checkmark").font(.subheadline).foregroundStyle(Color.secondary)
                        .labelStyle(.titleAndIcon)
                }
            }
        }
    }
}
