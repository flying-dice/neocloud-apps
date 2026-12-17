import SwiftUI

struct ItemDetail: View {
    @Bindable var store: DemoStore
    let item: Item
    /// Tall regular panes place the actions 24 pt under the password; phones and short landscape float them.
    let inlineActions: Bool

    var body: some View {
        ScrollView {
            VStack(spacing: 28) {
                identity
                VStack(spacing: 24) {
                    passwordCard
                    if inlineActions { ActionBar(store: store, item: item.id) }
                }
                if store.copied {
                    Label("Copy simulated. Clipboard unchanged.", systemImage: "checkmark.circle")
                        .font(.subheadline.weight(.medium))
                        .foregroundStyle(Color(.label))
                        .accessibilityIdentifier("detail.toast")
                }
            }
            .frame(maxWidth: 560)
            .padding(.horizontal, 20)
            .padding(.bottom, 24)
            .frame(maxWidth: .infinity)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .safeAreaInset(edge: .bottom, spacing: 0) {
            if !inlineActions { ActionBar(store: store, item: item.id).padding(.vertical, 10) }
        }
        .alert("Delete Item?", isPresented: deleteShown, presenting: store.deleteItem) { target in
            Button("Delete", role: .destructive) { store.confirmDelete(target.id) }
                .accessibilityIdentifier("delete.confirm")
            Button("Cancel", role: .cancel) { if store.deleteTarget == target.id { store.deleteTarget = nil } }
                .accessibilityIdentifier("delete.cancel")
        } message: { target in
            Text("Service: \(target.service)\nAccount: \(target.account)\n\nThe password is removed from this machine for every program that uses it. This can’t be undone.")
        }
    }

    private var identity: some View {
        VStack(spacing: 14) {
            ItemArt(item: item, size: 76)
            VStack(spacing: 6) {
                Text(item.service).font(.largeTitle.bold()).foregroundStyle(Color(.label))
                AccountText(account: item.account, sharedPrefix: store.sharedPrefix(item.account))
                    .font(.title3)
            }
            .multilineTextAlignment(.center)
            .fixedSize(horizontal: false, vertical: true)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(item.service), account \(item.account)")
        .accessibilityAddTraits(.isHeader)
        .accessibilityIdentifier("detail.identity")
        .padding(.top, 20)
    }

    private var deleteShown: Binding<Bool> {
        Binding { store.deleteTarget != nil && store.deleteTarget == item.id }
            set: { if !$0, store.deleteTarget == item.id { store.deleteTarget = nil } }
    }

    /// Always masked. Show only sets a simulated indicator; no value exists.
    /// Copy lives here, beside the mask, and only while shown: it never appears under the Show/Hide finger.
    private var passwordCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .center, spacing: 12) { maskBlock; Spacer(minLength: 0); copyButton }
                VStack(alignment: .leading, spacing: 12) { maskBlock; copyButton }
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(.secondarySystemGroupedBackground), in: .rect(cornerRadius: 18))
    }

    private var maskBlock: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Password").font(.subheadline.weight(.semibold)).foregroundStyle(Color(.label))
            // Fixed size: the mask is a constant, not text to enlarge, and must never wrap.
            Text("••••••••••")
                .font(.system(size: 21, weight: .regular, design: .monospaced))
                .foregroundStyle(Color(.label))
                .lineLimit(1)
                .fixedSize()
                .accessibilityHidden(true)
            // Always laid out so the card height, and the inline actions below it, never move on Show.
            Label("Shown (simulated)", systemImage: "eye")
                .font(.footnote.weight(.semibold))
                .foregroundStyle(Color(.label))
                .opacity(store.shown ? 1 : 0)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Password")
        .accessibilityValue(store.shown ? "Shown, simulated, no value" : "Hidden")
        .accessibilityIdentifier("detail.password")
    }

    /// While hidden, an inert copy of the label holds the same space: hidden, untappable,
    /// invisible to assistive technology and without the leaf ID.
    @ViewBuilder private var copyButton: some View {
        if store.shown {
            let waiting = store.pending == .copy
            Button { store.copy(item.id) } label: { copyLabel(waiting: waiting) }
                .buttonStyle(.plain)
                .disabled(store.pending != nil || store.copied)
                .accessibilityLabel(waiting ? "Copy, waiting" : "Copy")
                .accessibilityIdentifier("detail.copy")
        } else {
            copyLabel(waiting: false)
                .hidden()
                .allowsHitTesting(false)
                .accessibilityHidden(true)
        }
    }

    private func copyLabel(waiting: Bool) -> some View {
        HStack(spacing: 8) {
            Group { if waiting { ProgressView() } else { Image(systemName: "doc.on.doc") } }
                .font(.system(size: 20, weight: .semibold))
                .frame(width: 26, height: 26)
            Text("Copy").font(.body.weight(.semibold)).fixedSize()
        }
        .foregroundStyle(Color(.label))
        .padding(.horizontal, 16)
        .frame(minWidth: 52, minHeight: 52)
        .background(Color(.tertiarySystemFill), in: .capsule)
        .contentShape(.capsule)
    }
}

/// The single glass layer: two flat controls, Show/Hide and Delete, in fixed slots.
/// Their positions never move between hidden, shown and waiting, so a second tap lands on the same control.
struct ActionBar: View {
    @Bindable var store: DemoStore
    let item: Item.ID

    var body: some View {
        ViewThatFits(in: .horizontal) {
            bar(labelled: true)
            bar(labelled: false)
        }
        .padding(.horizontal, 12)
        .frame(maxWidth: .infinity)
    }

    private func bar(labelled: Bool) -> some View {
        HStack(spacing: 4) {
            action(store.shown ? "Hide" : "Show", store.shown ? "eye.slash" : "eye", .show, "detail.show", labelled) {
                store.toggleShow(item)
            }
            action("Delete", "trash", .delete, "detail.delete", labelled, destructive: true) { store.askDelete(item) }
        }
        .padding(4)
        .fixedSize()
        .glassEffect(.regular, in: .capsule)
    }

    private func action(_ title: String, _ icon: String, _ p: Pending, _ id: String, _ labelled: Bool,
                        destructive: Bool = false, _ run: @escaping () -> Void) -> some View {
        let waiting = store.pending == p
        return Button(action: run) {
            HStack(spacing: 8) {
                Group {
                    if waiting { ProgressView() } else { Image(systemName: icon) }
                }
                .font(.system(size: 22, weight: .semibold))
                .frame(width: 28, height: 28)
                if labelled {
                    // Both Show and Hide reserve the wider word, so the slot never changes size.
                    ZStack(alignment: .leading) {
                        Text(destructive ? "Delete" : "Show").hidden()
                        Text(destructive ? "Delete" : "Hide").hidden()
                        Text(title)
                    }
                    .font(.body.weight(.semibold))
                    .lineLimit(1)
                    .fixedSize()
                }
            }
            .foregroundStyle(destructive ? Palette.danger : Color(.label))
            .padding(.horizontal, labelled ? 16 : 0)
            .frame(minWidth: labelled ? 124 : 52, minHeight: 52)
            .contentShape(.capsule)
        }
        .buttonStyle(.plain)
        // Hide stays available during a pending copy; everything else waits.
        .disabled(store.pending != nil && !(p == .show && store.shown))
        .accessibilityLabel(waiting ? "\(title), waiting" : title)
        .accessibilityIdentifier(id)
    }
}
