import SwiftUI

struct Tile: View {
    let symbol: String
    let size: CGFloat
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        let s = type.isAccessibilitySize ? size * 1.25 : size   // bounded growth at AX sizes
        Image(systemName: symbol)
            .font(.system(size: s * 0.45, weight: .medium))
            .foregroundStyle(.purple)
            .frame(width: s, height: s)
            .background(Color.purple.opacity(0.14), in: RoundedRectangle(cornerRadius: s * 0.26))
            .accessibilityHidden(true)
    }
}

struct Card<Content: View>: View {
    let title: String
    var id: String?
    @ViewBuilder var content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.headline).accessibilityAddTraits(.isHeader).accessibilityIdentifier(id ?? "")
            VStack(spacing: 0) { content }
                .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 14))
        }
    }
}

/// Facts wrap fully; at accessibility sizes the value moves under its label.
struct Fact: View {
    let label: String
    let value: String
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        Group {
            if type.isAccessibilitySize {
                VStack(alignment: .leading, spacing: 2) { name; val.multilineTextAlignment(.leading) }
                    .frame(maxWidth: .infinity, alignment: .leading)
            } else {
                HStack(alignment: .firstTextBaseline, spacing: 12) { name; Spacer(minLength: 0); val }
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 10)
        .frame(minHeight: 44)
        .overlay(alignment: .bottom) { Divider().padding(.leading, 14) }
        .accessibilityElement(children: .combine)
    }

    private var name: some View { Text(label).foregroundStyle(.primary.opacity(0.74)).fixedSize(horizontal: false, vertical: true) }
    private var val: some View {
        Text(value).foregroundStyle(.primary).monospacedDigit()
            .multilineTextAlignment(.trailing)
            .fixedSize(horizontal: false, vertical: true)
            .textSelection(.enabled)
    }
}

struct Banner: View {
    let text: String
    let symbol: String
    let tint: Color
    let id: String

    var body: some View {
        Label { Text(text).fixedSize(horizontal: false, vertical: true).accessibilityIdentifier(id) } icon: {
            Image(systemName: symbol).foregroundStyle(tint)
        }
        .font(.subheadline)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 12))
        .overlay(RoundedRectangle(cornerRadius: 12).stroke(tint, lineWidth: 1.5))
    }
}

struct Unavailable: View {
    enum Kind: String { case provider, failed, empty }
    let kind: Kind
    @Environment(Store.self) private var store

    var body: some View {
        ContentUnavailableView {
            Label(title, systemImage: symbol).accessibilityIdentifier("state.\(kind.rawValue)")
        } description: {
            Text(copy)
        } actions: {
            if kind != .empty {
                Button { Task { await store.refreshNow() } } label: {
                    Text("Try Again").frame(minHeight: 44).contentShape(Rectangle())
                    }
                    .buttonStyle(.borderedProminent)
                    .buttonBorderShape(.capsule)
                    .disabled(store.load == .loading)
                    .accessibilityIdentifier("retry")
            }
        }
    }

    private var title: String {
        switch kind {
        case .provider: return "Readings Unavailable"
        case .failed: return "Couldn’t Read the Node"
        case .empty: return "No Processes in Scope"
        }
    }

    private var symbol: String {
        switch kind {
        case .provider: return "antenna.radiowaves.left.and.right.slash"
        case .failed: return "exclamationmark.triangle"
        case .empty: return "tray"
        }
    }

    private var copy: String {
        switch kind {
        case .provider: return "The process provider for this node isn’t configured or isn’t responding (process-provider-unavailable)."
        case .failed: return "The first reading failed. Nothing is shown until one succeeds."
        case .empty: return "The operator’s scope returned no processes."
        }
    }
}

struct FixturesButton: ToolbarContent {
    @Environment(Store.self) private var store

    var body: some ToolbarContent {
        ToolbarItem(placement: .topBarTrailing) {
            Button { store.showFixtures = true } label: { Label("Study Fixtures", systemImage: "flask") }
                .disabled(store.pending != nil)
                .accessibilityIdentifier("fixtures.open")
        }
    }
}

/// Explicit study controls. Nothing here reads the system.
struct FixturePanel: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        @Bindable var s = store
        NavigationStack {
            Form {
                Section {
                    Picker("Next Confirmation", selection: $s.outcome) {
                        ForEach(Outcome.allCases) { Text($0.rawValue).tag($0) }
                    }
                    .accessibilityIdentifier("fixture.outcome")
                    action("Revoke Management of Selection", "fixture.revoke") { store.revokeSelected() }
                } footer: {
                    Text("Management Revoked, Vanishes and Same PID, New Start change the reading 1.5 seconds after a confirmation opens, once. Resets below drop any pending or in-flight ending.")
                }
                Section("Reading") {
                    Toggle("Fail Next Refresh", isOn: $s.failNext).accessibilityIdentifier("fixture.failNext")
                    action("Make Reading Stale Now", "fixture.stale") { Task { await store.makeStale() } }
                    action("Load Sample", "fixture.sample") { store.reset(Fixtures.sample()) }
                    action("Load Empty Scope", "fixture.empty") { store.reset([]) }
                    action("Provider Unavailable", "fixture.unavailable") { store.reset(nil) }
                }
            }
            .navigationTitle("Study Fixtures")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }.accessibilityIdentifier("fixtures.done")
                }
            }
        }
        .presentationDetents([.medium, .large])
    }

    private func action(_ title: String, _ id: String, _ run: @escaping () -> Void) -> some View {
        Button(action: run) {
            Text(title).frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).contentShape(Rectangle())
        }
        .accessibilityIdentifier(id)
    }
}
