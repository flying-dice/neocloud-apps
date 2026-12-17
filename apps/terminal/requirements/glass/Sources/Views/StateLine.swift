import SwiftUI

/// The one sentence under the grid (decision 006). It never overlaps output: the grid gives up rows for it.
/// Latest and "Copied" live here too, so nothing floats over the text.
struct StateLine: View {
    @ObservedObject var model: TerminalModel
    /// A short window (landscape with the keyboard up): the sentence takes at most two lines beside its action.
    let tight: Bool
    let onAction: () -> Void
    let onLatest: () -> Void

    var body: some View {
        if let content {
            VStack(spacing: 0) {
                Divider()
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: 10) { lead(content); Spacer(minLength: 8); action(content) }
                    if tight {
                        HStack(spacing: 8) { lead(content); action(content) }
                    } else {
                        VStack(alignment: .leading, spacing: 6) { lead(content); action(content) }
                    }
                }
                .dynamicTypeSize(...(tight ? DynamicTypeSize.xxxLarge : .accessibility3))
                .padding(.horizontal, 16)
                .padding(.vertical, 6)
                .frame(minHeight: 44)
            }
            .background(Color(uiColor: .systemBackground))
            .transition(.move(edge: .bottom).combined(with: .opacity))
        }
    }

    struct Content {
        var icon: String?
        var tint: Color = .secondary
        var spinner = false
        var text: String
        var button: String?
        var latest = false
    }

    var content: Content? {
        // A notice only ever stands in for the silent running state; it never hides a connection or ended state.
        if let n = model.notice, model.phase == .running, model.following {
            return Content(icon: "checkmark.circle.fill", tint: .green, text: n)
        }
        switch model.phase {
        case .unavailable:
            return Content(icon: "exclamationmark.triangle.fill", tint: .orange,
                           text: "Terminal isn’t available. No shell provider is installed on this host.", button: "Try Again")
        case .starting:
            return Content(spinner: true, text: "Starting the shell…")
        case .failed(let why):
            return Content(icon: "xmark.octagon.fill", tint: .red, text: why, button: "Try Again")
        case .away:
            let held = model.held.count
            let text = model.heldFull ? "Offline. Typing is full and new keys are dropped."
                : held > 0 ? "Offline. \(held) typed \(held == 1 ? "byte sends" : "bytes send") on reconnect."
                : "Offline. Typing sends on reconnect."
            let tint: Color = model.heldFull ? .red : .orange
            return model.following ? Content(icon: "wifi.exclamationmark", tint: tint, text: text)
                : Content(icon: "wifi.exclamationmark", tint: tint, text: text, button: "Latest", latest: true)
        case .exited(let code):
            return Content(icon: "checkmark.circle", text: code == 0 ? "The shell exited." : "The shell exited with code \(code).",
                           button: "New Session")
        case .signal(let name):
            return Content(icon: "bolt.slash", text: "The shell was stopped by \(name).", button: "New Session")
        case .ended:
            return Content(icon: "clock.badge.xmark", tint: .red,
                           text: "This session ended after 3 minutes without the window.", button: "New Session")
        case .replaced:
            return Content(icon: "arrow.triangle.2.circlepath", tint: .red,
                           text: "This session was ended to make room for a new one.", button: "New Session")
        case .revoked:
            return Content(icon: "lock.slash", tint: .red,
                           text: "The host no longer recognizes this session. Its output stays here to read.", button: "New Session")
        case .running:
            guard !model.following else { return nil }
            let n = model.unseenBatches
            let place = n == 0 ? "Scrolled back" : "Scrolled back · \(n) new \(n == 1 ? "batch" : "batches") below"
            // Copying usually happens while scrolled back, so the notice joins this line and keeps Latest.
            if let notice = model.notice {
                return Content(icon: "checkmark.circle.fill", tint: .green, text: "\(notice). \(place)", button: "Latest", latest: true)
            }
            return Content(icon: "arrow.up.and.line.horizontal.and.arrow.down", text: place, button: "Latest", latest: true)
        }
    }

    private func lead(_ c: Content) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
            if c.spinner { ProgressView().controlSize(.small) }
            else if let icon = c.icon { Image(systemName: icon).foregroundStyle(c.tint).imageScale(.medium) }
            Text(c.text)
                .font(.subheadline)
                .foregroundStyle(.primary)
                .lineLimit(tight ? 2 : 4)
                .minimumScaleFactor(0.8)
                .fixedSize(horizontal: false, vertical: true)
        }
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("terminal.status")
        .accessibilityAddTraits(.updatesFrequently)
    }

    @ViewBuilder private func action(_ c: Content) -> some View {
        if let b = c.button {
            Button(action: c.latest ? onLatest : onAction) {
                HStack(spacing: 6) {
                    if c.latest { Image(systemName: "arrow.down") }
                    Text(b).lineLimit(1)
                }
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(Color.onStudyTint)
                .padding(.horizontal, 16)
                .frame(minWidth: 44, minHeight: 44)
                .background(Color.studyTint, in: Capsule())
                .contentShape(Capsule())
            }
            .buttonStyle(.plain)
            .fixedSize()
            .accessibilityIdentifier(c.latest ? "terminal.latest" : "terminal.status.action")
        }
    }
}

/// Read-only facts on request (story 014). The provider reports no scope, so shell and folder say so.
struct SessionSheet: View {
    @ObservedObject var model: TerminalModel
    /// The session identity is a fixture diagnostic only.
    let diagnostics: Bool
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    row("Shell", "Set by the operator")
                    row("Started in", "Set by the operator")
                    row("Terminal type", "xterm-256color")
                    row("Size", "\(model.size.cols) columns, \(model.size.rows) rows")
                    row("Scrollback", "\(model.lines.count) of \(model.scrollbackLimit.formatted()) lines")
                    row("Status", status)
                } footer: {
                    Text("The operator chooses the shell and folder. Output stays only in this window. Closing the window ends the shell.")
                }
                if diagnostics, let t = model.token {
                    Section("Fixture diagnostic") { row("Identity", t.description) }
                }
            }
            .navigationTitle("Session")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button { dismiss() } label: {
                        Text("Done").fontWeight(.semibold).frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())
                    }
                    .accessibilityIdentifier("sheet.done")
                }
            }
        }
        .presentationDetents([.medium, .large])
    }

    private var status: String {
        switch model.phase {
        case .running: return "Running"
        case .away: return "Reconnecting"
        case .starting: return "Starting"
        case .unavailable: return "Unavailable"
        case .failed: return "Couldn’t start"
        case .exited, .signal: return "Exited"
        case .ended, .replaced: return "Ended"
        case .revoked: return "Not recognized"
        }
    }

    private func row(_ label: String, _ value: String) -> some View {
        LabeledContent(label) { Text(value).monospacedDigit().textSelection(.enabled) }
    }
}
