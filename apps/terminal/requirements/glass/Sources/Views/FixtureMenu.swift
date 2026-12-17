import SwiftUI

/// Scenario controls. Labelled "Fixture" everywhere: they simulate the host and are not product UI.
struct FixtureMenu: View {
    @ObservedObject var studio: Studio
    @ObservedObject var model: TerminalModel

    var body: some View {
        Menu {
            FixtureItems(studio: studio, model: model)
        } label: {
            BarIcon(symbol: "flask")
        }
        .buttonStyle(.plain)
        .frame(width: 44, height: 44)
        .accessibilityLabel("Fixture")
        .accessibilityIdentifier("bar.fixture")
    }
}

struct FixtureItems: View {
    @ObservedObject var studio: Studio
    @ObservedObject var model: TerminalModel

    var body: some View {
        Section("Fixture · provider") {
            Button("Provider installed") { studio.setProvider(.ok) }
            Button("Provider unavailable") { studio.setProvider(.unavailable) }
            Button("Refuse next start (8 open)") { studio.setProvider(.refused("8 terminals are open already. Close one first.")) }
        }
        Section("Fixture · session") {
            Button("Deliver output batch") { studio.deliverBatch() }.disabled(!model.phase.isLive)
            Button("Drop connection") { studio.drop() }.disabled(model.phase != .running)
            Button("Reconnect in 1.2 s") { studio.reconnect() }.disabled(model.phase != .away)
            Button("Exit 0") { studio.exit(0) }.disabled(!model.phase.isLive)
            Button("Exit 2") { studio.exit(2) }.disabled(!model.phase.isLive)
            Button("Kill (SIGKILL)") { studio.kill() }.disabled(!model.phase.isLive)
            Button("Lease ended") { studio.lease() }.disabled(!model.phase.isLive)
        }
        Section("Fixture · identity") {
            Button("Revoke session") { studio.revoke() }.disabled(!model.phase.isLive)
            Button("Stale reconnect after revoke") { studio.staleRetryAfterRevoke() }.disabled(!model.phase.isLive)
            Button("Replace with same ID") { studio.replaceSameID() }.disabled(!model.phase.isLive)
            Button("Late output from old session") { studio.lateOutputFromOld() }
            Text("Suppressed: \(model.suppressed.count) · ignored completions: \(model.ignoredCompletions)")
        }
        Menu("Fixture · advanced") {
            Toggle("Hardware keyboard", isOn: $studio.hardwareKeyboard)
            Toggle("Duplicate start completion", isOn: Binding(get: { studio.provider.duplicateCompletion },
                                                              set: { studio.duplicateCompletion($0) }))
        }
    }
}

/// Stands in for the installed launcher's window menu, which owns the bar's centre.
struct LauncherMenu: View {
    @ObservedObject var studio: Studio
    @ObservedObject var model: TerminalModel

    var body: some View {
        Menu {
            Section("Window") {
                Button("Minimize", systemImage: "minus") {}.disabled(true)
                Button("Close Window", systemImage: "xmark") {}.disabled(true)
            }
            if studio.config.fixtures { FixtureItems(studio: studio, model: model) }
        } label: {
            HStack(spacing: 4) {
                Text("Terminal").font(.headline)
                Image(systemName: "chevron.down").font(.caption.weight(.bold)).foregroundStyle(.secondary)
            }
            .padding(.horizontal, 8)
            .frame(minHeight: 44)
        }
        .accessibilityLabel("Terminal, window menu")
        .accessibilityIdentifier("bar.launcher")
    }
}
