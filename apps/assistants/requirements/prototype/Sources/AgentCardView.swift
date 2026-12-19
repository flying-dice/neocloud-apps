import SwiftUI

/// Contacts' card: a grey header with the picture, the name and four actions, then the agent's fields as cards of
/// "label over value" rows, its notes, and Contacts' plain action rows. Edit opens the form.
struct AgentCardView: View {
    @Environment(Store.self) private var store
    let agentID: Int
    @State private var editing = false
    @State private var checked: String?
    /// Added during implementation: the agent's logs, in a sheet.
    @State private var showingLogs = false

    var body: some View {
        if let agent = store.agent(agentID) {
            let runs = store.unsupported[agent.kind] == nil
            ScrollView {
                VStack(spacing: 0) {
                    header(agent, runs: runs)
                    VStack(spacing: 20) {
                        if let reason = store.unsupported[agent.kind] {
                            // 10 pt above and below, as every other card's rows (settled in implementation: it touched the card's edges).
                            card { Label(reason, systemImage: "exclamationmark.triangle").font(.subheadline).foregroundStyle(.secondary)
                                .padding(.vertical, 10).padding(.trailing, 16) }
                        }
                        card {
                            field("kind", agent.kind.title, detail: agent.kind.how)
                        }
                        card {
                            switch agent.kind {
                            case .remote: field("address", agent.endpoint, link: true)
                            case .container:
                                field("image", agent.image)
                                divider
                                field("command", agent.command, mono: true)
                            case .program: field("command", agent.command, mono: true)
                            }
                            divider
                            field("work folder", agent.folder.isEmpty ? "—" : agent.folder, mono: true)
                        }
                        if !agent.secrets.isEmpty {
                            card { rows("secret", agent.secrets, symbol: "key") }
                        }
                        // Added during implementation: plain environment variables, each its name over its value.
                        if !agent.variables.isEmpty {
                            card {
                                ForEach(Array(agent.variables.enumerated()), id: \.offset) { index, variable in
                                    if index > 0 { Divider() }
                                    let parts = variable.split(separator: "=", maxSplits: 1).map(String.init)
                                    field(parts.first ?? variable, parts.count > 1 ? parts[1] : "(empty)", mono: true)
                                }
                            }
                        }
                        if !agent.skills.isEmpty {
                            card { rows("skill", agent.skills, symbol: "book.closed") }
                        }
                        card {
                            VStack(alignment: .leading, spacing: 4) {
                                Text("Notes").font(.subheadline)
                                Text(agent.notes.isEmpty ? " " : agent.notes).frame(minHeight: 44, alignment: .topLeading)
                            }
                            .padding(.vertical, 10)
                        }
                        card {
                            action("Start Chat") {}.disabled(!runs)
                            divider
                            action("Share Assistant") {}
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 20)
                }
            }
            .background(Color(.systemGroupedBackground))
            // The header's grey runs up under the bar, as on Contacts' card.
            .toolbarBackground(Self.backdropTop, for: .navigationBar)
            .toolbarBackground(.visible, for: .navigationBar)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Edit") { editing = true } }
            }
            .sheet(isPresented: $editing) { AgentFormView(agent: agent, isNew: false) }
            .sheet(isPresented: $showingLogs) { LogsView(agent: agent) }
            .onAppear {
                let args = ProcessInfo.processInfo.arguments
                if args.contains("-edit") { editing = true }
                if args.contains("-logs") { showingLogs = true }
            }
            .alert(checked ?? "", isPresented: Binding(get: { checked != nil }, set: { if !$0 { checked = nil } })) {
                Button("OK") {}
            }
        }
    }

    // MARK: The header

    private func header(_ agent: Agent, runs: Bool) -> some View {
        VStack(spacing: 14) {
            Portrait(agent: agent, size: 100)
            Text(agent.name).font(.system(size: 36, weight: .regular)).foregroundStyle(.white)
                .multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.6)
            HStack(spacing: 8) {
                tile("message", "message.fill", enabled: runs) {}
                // Added during implementation: any assistant can be checked (a remote one's registration is).
                tile("check", "stethoscope", enabled: true) {
                    checked = agent.kind == .remote ? "\(agent.name) answered at \(agent.endpoint)." : "\(agent.name) started and answered."
                }
                tile("logs", "doc.text.fill", enabled: agent.kind != .remote) { showingLogs = true }
                tile("share", "square.and.arrow.up.fill", enabled: true) {}
            }
            .padding(.top, 4)
        }
        .padding(.horizontal, 16)
        .padding(.top, 8)
        .padding(.bottom, 16)
        .frame(maxWidth: .infinity)
        .background {
            LinearGradient(colors: [Self.backdropTop, Self.backdropBottom], startPoint: .top, endPoint: .bottom)
                .ignoresSafeArea(edges: .top)
        }
    }

    /// The header's ground, as Contacts' card: light grey in light mode and a dark grey in dark mode (a light grey there
    /// glares against the black page below it). The tiles darken it in light mode and lighten it in dark mode.
    static let backdropTop = Color(UIColor { $0.userInterfaceStyle == .dark ? UIColor(white: 0.24, alpha: 1) : UIColor(white: 0.74, alpha: 1) })
    static let backdropBottom = Color(UIColor { $0.userInterfaceStyle == .dark ? UIColor(white: 0.15, alpha: 1) : UIColor(white: 0.64, alpha: 1) })
    static let tileFill = Color(UIColor { $0.userInterfaceStyle == .dark ? UIColor(white: 1, alpha: 0.1) : UIColor(white: 0, alpha: 0.12) })

    /// One of the header's actions, as Contacts' message, call, video and mail: dimmed when it doesn't apply.
    private func tile(_ title: String, _ symbol: String, enabled: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 4) {
                Image(systemName: symbol).font(.system(size: 20)).frame(height: 24)
                Text(title).font(.caption)
            }
            .frame(maxWidth: .infinity, minHeight: 58)
            .foregroundStyle(.white.opacity(enabled ? 1 : 0.35))
            .background(Self.tileFill, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
        }
        .buttonStyle(.plain)
        .disabled(!enabled)
    }

    // MARK: The cards

    private func card<Content: View>(@ViewBuilder _ content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 0) { content() }
            .padding(.leading, 20)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
    }

    private var divider: some View { Divider() }

    /// A field as Contacts shows one: a small label over its value; a link-like value in blue.
    private func field(_ label: String, _ value: String, detail: String? = nil, link: Bool = false, mono: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).font(.subheadline)
            Text(value).font(mono ? .body.monospaced() : .body)
                .foregroundStyle(link ? Color.accentColor : .primary)
                .textSelection(.enabled)
            if let detail { Text(detail).font(.footnote).foregroundStyle(.secondary).padding(.top, 2) }
        }
        .padding(.vertical, 10)
        .padding(.trailing, 16)
    }

    private func rows(_ label: String, _ values: [String], symbol: String) -> some View {
        ForEach(Array(values.enumerated()), id: \.offset) { index, value in
            if index > 0 { Divider() }
            field(label, value)
        }
    }

    private func action(_ title: String, run: @escaping () -> Void) -> some View {
        Button(action: run) { actionLabel(title) }
    }

    private func actionLabel(_ title: String) -> some View {
        Text(title).frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
    }

}

/// Added during implementation: the agent's picture, or its monogram when it has none. The prototype draws a stand-in
/// for a chosen photo.
struct Portrait: View {
    let agent: Agent
    var size: CGFloat = 40
    var body: some View {
        if agent.photo {
            Circle().fill(LinearGradient(colors: [.orange, .pink], startPoint: .topLeading, endPoint: .bottomTrailing))
                .frame(width: size, height: size)
                .overlay(Image(systemName: "sparkles").font(.system(size: size * 0.4)).foregroundStyle(.white))
                .accessibilityHidden(true)
        } else {
            Monogram(name: agent.name, size: size)
        }
    }
}

/// Added during implementation: an agent's logs, as a console shows them, newest at the bottom, with Reload and Done.
struct LogsView: View {
    @Environment(Store.self) private var store
    @Environment(\.dismiss) private var dismiss
    let agent: Agent
    var body: some View {
        NavigationStack {
            let lines = store.logs(of: agent.id)
            Group {
                if lines.isEmpty {
                    ContentUnavailableView("No Logs", systemImage: "doc.text", description: Text("The assistant hasn’t written anything yet."))
                } else {
                    ScrollView {
                        Text(lines.joined(separator: "\n")).font(.system(size: 12, design: .monospaced))
                            .frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 16).padding(.vertical, 12)
                            .textSelection(.enabled)
                    }
                }
            }
            .navigationTitle("\(agent.name) Logs")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button { } label: { Image(systemName: "arrow.clockwise") }.accessibilityLabel("Reload") }
                ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() }.fontWeight(.semibold) }
            }
        }
    }
}

/// Initials in a grey disc, as Contacts draws a person with no photo.
struct Monogram: View {
    let name: String
    var size: CGFloat = 40
    var body: some View {
        let initials = name.split(separator: " ").prefix(2).compactMap(\.first).map(String.init).joined()
        Circle()
            .fill(LinearGradient(colors: [Color(white: 0.66), Color(white: 0.53)], startPoint: .top, endPoint: .bottom))
            .frame(width: size, height: size)
            .overlay(Text(initials.isEmpty ? "?" : initials.uppercased())
                .font(.system(size: size * 0.42, weight: .medium, design: .rounded)).foregroundStyle(.white))
            .accessibilityHidden(true)
    }
}
