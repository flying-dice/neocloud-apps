import SwiftUI

/// Simulated Add: a synthetic service and account only. No text inputs and no password, ever.
/// Cancel and Add sit in one glass capsule under the draft with 52 pt targets, in place of small bar buttons.
struct AddSheet: View {
    @Bindable var store: DemoStore
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var phase
    @State private var n = 0
    @State private var changed = false
    @State private var committed = false
    @State private var confirmDiscard = false

    /// The next sample pair the keychain does not already have.
    private var draft: (service: String, account: String)? {
        let pairs = Fixture.pairs
        return (0..<pairs.count).map { pairs[(n + $0) % pairs.count] }
            .first { !store.exists($0.0, $0.1) }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 20) {
                    draftCard
                    Text("Study fixture: a sample service and account. This sheet never asks for or holds a password.")
                        .font(.footnote)
                        .foregroundStyle(Color(.label))
                        .frame(maxWidth: .infinity, alignment: .leading)
                    buttons
                }
                .frame(maxWidth: 520)
                .padding(20)
                .frame(maxWidth: .infinity)
            }
            .background(Color(.systemGroupedBackground))
            .navigationTitle("New Item")
            .navigationBarTitleDisplayMode(.inline)
            .alert("Discard This Item?", isPresented: $confirmDiscard) {
                Button("Discard", role: .destructive) { dismiss() }.accessibilityIdentifier("add.discard")
                Button("Keep Editing", role: .cancel) {}.accessibilityIdentifier("add.keepEditing")
            } message: {
                Text("The sample you chose won’t be added.")
            }
        }
        .interactiveDismissDisabled(changed)
        .presentationDetents([.medium, .large])
        .presentationBackground(Color(.systemGroupedBackground))
        .overlay { if phase != .active { PrivacyCover() } }
        .onChange(of: phase) { _, p in if p != .active { confirmDiscard = false } }
    }

    @ViewBuilder private var draftCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            if let d = draft {
                HStack(spacing: 14) {
                    ItemArt(item: Item(d.service, d.account), size: 48)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(d.service).font(.headline)
                        Text(d.account)
                    }
                    .foregroundStyle(Color(.label))
                    .fixedSize(horizontal: false, vertical: true)
                }
                .accessibilityElement(children: .combine)
                .accessibilityIdentifier("add.preview")
                Button { n += 1; changed = true } label: {
                    Label("Another Sample", systemImage: "shuffle")
                        .font(.body.weight(.semibold))
                        .frame(maxWidth: .infinity, minHeight: 48, alignment: .leading)
                        .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .foregroundStyle(Palette.link)
                .accessibilityIdentifier("add.shuffle")
            } else {
                Text("Every sample is already in the demo.").accessibilityIdentifier("add.exhausted")
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(.secondarySystemGroupedBackground), in: .rect(cornerRadius: 18))
    }

    /// One glass shape on the opaque sheet: side by side when they fit, stacked at large text sizes.
    private var buttons: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 4) { cancelButton(stacked: false); addButton(stacked: false) }
                .padding(4)
                .fixedSize()
                .glassEffect(.regular, in: .capsule)
            VStack(spacing: 4) { addButton(stacked: true); cancelButton(stacked: true) }
                .padding(4)
                .glassEffect(.regular, in: .rect(cornerRadius: 26))
        }
    }

    private func cancelButton(stacked: Bool) -> some View {
        Button {
            if changed { confirmDiscard = true } else { dismiss() }
        } label: {
            Text("Cancel").sheetButtonLabel(stacked: stacked)
        }
        .buttonStyle(.plain)
        .foregroundStyle(Color(.label))
        .accessibilityIdentifier("add.cancel")
    }

    private func addButton(stacked: Bool) -> some View {
        Button {
            guard !committed, let d = draft else { return }
            committed = true
            if store.add(d.service, d.account) { dismiss() } else { committed = false }
        } label: {
            Text("Add").fontWeight(.bold).sheetButtonLabel(stacked: stacked)
        }
        .buttonStyle(.plain)
        .foregroundStyle(Palette.link)
        .disabled(committed || draft == nil)
        .accessibilityIdentifier("add.confirm")
    }
}

private extension View {
    @ViewBuilder func sheetButtonLabel(stacked: Bool) -> some View {
        if stacked {
            font(.body.weight(.semibold))
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
                .padding(.horizontal, 16)
                .frame(maxWidth: .infinity, minHeight: 52)
                .contentShape(.rect)
        } else {
            font(.body.weight(.semibold))
                .lineLimit(1)
                .fixedSize()
                .padding(.horizontal, 22)
                .frame(minWidth: 110, minHeight: 52)
                .contentShape(.capsule)
        }
    }
}
