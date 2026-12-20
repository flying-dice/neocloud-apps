// A container's card (decision 008): its state, name and Docker's words for how long, its four actions, then how it was
// started (story 004) in rounded groups of "label over value" rows, and Remove Container at the foot. Edit is in the bar.
import Combine
import SwiftUI

struct ContainerCardView: View {
    @Environment(Store.self) private var store
    let containerID: Int
    @Binding var sheet: SheetRoute?
    @State private var showValues = ProcessInfo.processInfo.arguments.contains("-show-values")
    @State private var removing: Int?

    var body: some View {
        if let c = store.container(containerID) {
            let busy = store.busy.contains(c.id)
            List {
                Section {
                    CardHeader(title: c.name, subtitle: busy ? (c.state.isUp ? "Stopping…" : "Starting…") : "\(c.state.title) · \(c.status)") {
                        StateTile(state: c.state, busy: busy, size: 64)
                    } tiles: {
                        // One step each, nothing asked (story 005): start or stop, restart (only while up), logs, duplicate.
                        // Filled glyphs throughout, as Assistants' and Contacts' tiles.
                        // What this node's Docker doesn't share stays in its place, dimmed, and the line under the tiles
                        // says why (story 025): where the person looks for it, not failing on a tap.
                        let control = store.can(.control)
                        ActionTiles {
                            ActionTile(title: c.state.isUp ? "stop" : "start", symbol: c.state.isUp ? "square.fill" : "play.fill", enabled: control && !busy) {
                                store.toggle(c.id)
                            }
                            ActionTile(title: "restart", symbol: "arrow.clockwise.circle.fill", enabled: control && c.state.isUp && !busy) { store.restart(c.id) }
                            ActionTile(title: "logs", symbol: "doc.text.fill", enabled: store.can(.logs)) { store.path.append(.logs(c.id)) }
                            ActionTile(title: "duplicate", symbol: "plus.square.fill.on.square.fill", enabled: store.can(.change)) { sheet = .duplicate(c.id) }
                        }
                        if let why = store.notShared([.control, .logs, .change]) { NotSharedNote(text: why) }
                    }
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets(top: 0, leading: 0, bottom: 0, trailing: 0))
                }
                Section {
                    FieldRow(label: "image", value: c.image)
                    if !c.command.isEmpty { FieldRow(label: "command", value: c.command, mono: true) }
                    if !c.entrypoint.isEmpty { FieldRow(label: "entrypoint", value: c.entrypoint, mono: true) }
                    FieldRow(label: "restart", value: restartText(c))
                    if let health = c.health { FieldRow(label: "health", value: health) }
                    if let stack = c.stack { FieldRow(label: "stack", value: stack) }
                }
                Section("Ports") {
                    if c.ports.isEmpty { none("No ports") }
                    ForEach(c.ports, id: \.self) { port in
                        Text(port.text).font(.body.monospaced()).textSelection(.enabled)
                    }
                }
                Section("Mounts") {
                    if c.mounts.isEmpty { none("No mounts") }
                    ForEach(c.mounts, id: \.self) { mount in
                        FieldRow(label: (mount.volume ? "volume" : "folder") + (mount.readOnly ? ", read-only" : ""),
                                 value: "\(mount.source) → \(mount.target)", mono: true)
                    }
                }
                Section("Networks") {
                    ForEach(c.networks, id: \.self) { Text($0).textSelection(.enabled) }
                }
                Section {
                    if c.variables.isEmpty { none("No variables") }
                    ForEach(c.variables, id: \.self) { variable in
                        // Values stay dots until the person asks (story 004).
                        FieldRow(label: variable.name, value: showValues ? variable.value : String(repeating: "•", count: 8), mono: true)
                    }
                } header: {
                    HStack {
                        Text("Environment")
                        Spacer()
                        if !c.variables.isEmpty {
                            Button(showValues ? "Hide Values" : "Show Values") { showValues.toggle() }
                                .font(.subheadline).textCase(nil)
                        }
                    }
                }
                if store.can(.change) {
                    Section {
                        Button("Remove Container", role: .destructive) { removing = c.id }
                    }
                }
            }
            .cardList()
            .cardTitle(c.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if store.can(.change) { ToolbarItem(placement: .topBarTrailing) { Button("Edit") { sheet = .edit(c.id) } } }
            }
            .removeContainerDialog($removing)
            .onAppear { if ProcessInfo.processInfo.arguments.contains("-remove") { DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { removing = c.id } } }
        }
    }

    private func none(_ text: String) -> some View { Text(text).foregroundStyle(.secondary) }

    private func restartText(_ c: Container) -> String {
        switch c.restart {
        case "always": "Always"
        case "unless-stopped": "Unless stopped"
        case "on-failure": c.retries.map { "On failure, up to \($0) times" } ?? "On failure"
        default: "Never"
        }
    }
}

/// A container's last lines (story 003, decision 006): a page of text, edge to edge, fixed-width and wrapping, newest at
/// the foot and in view. While the container runs, new lines arrive every 2 seconds.
struct LogsView: View {
    @Environment(Store.self) private var store
    let containerID: Int
    private let tick = Timer.publish(every: 2, on: .main, in: .common).autoconnect()

    var body: some View {
        if let c = store.container(containerID), c.logs.isEmpty {
            // Nothing written yet (story 003): said in the middle of the page, as an empty place is.
            ContentUnavailableView("No Output", systemImage: "text.page", description: Text("\(c.name) hasn’t written anything yet."))
                .navigationTitle("Logs")
                .navigationBarTitleDisplayMode(.inline)
        } else if let c = store.container(containerID) {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    if !c.state.isUp {
                        Label("\(c.name) is \(c.state == .paused ? "paused" : "stopped"). These are its last lines.", systemImage: "info.circle")
                            .font(.footnote).foregroundStyle(.secondary)
                    }
                    Text(c.logs.suffix(200).joined(separator: "\n"))
                        .font(.system(size: 12, design: .monospaced))
                        .textSelection(.enabled)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .padding(.horizontal, 16).padding(.vertical, 12)
            }
            // Newest in view: anchored to the foot once the lines overflow, and as new ones arrive (story 003).
            .defaultScrollAnchor(.bottom, for: .initialOffset)
            .defaultScrollAnchor(.bottom, for: .sizeChanges)
            .scrollBounceBehavior(.basedOnSize)
            .navigationTitle("Logs")
            .navigationBarTitleDisplayMode(.inline)
            .onReceive(tick) { _ in
                guard c.state == .running, !ProcessInfo.processInfo.arguments.contains("-logs"),
                      let i = store.containers.firstIndex(where: { $0.id == containerID }) else { return }
                store.containers[i].logs.append("\(Date.now.formatted(date: .omitted, time: .standard))  GET /healthz 200")
            }
        }
    }
}
