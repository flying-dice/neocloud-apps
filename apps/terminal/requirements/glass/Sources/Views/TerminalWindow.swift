import SwiftUI

/// One column: the bar, the opaque grid, the state line when there is something to say, and the key strip.
struct TerminalWindow: View {
    @EnvironmentObject var studio: Studio
    @ObservedObject var model: TerminalModel
    @State private var showSession = false
    @State private var focusTick = 0
    @State private var presented = false

    var body: some View {
        GeometryReader { geo in
            let wide = geo.size.width >= 700
            let epoch = model.epoch
            VStack(spacing: 0) {
                TopBar(wide: wide) {
                    BarButton(title: "Session", symbol: "info", id: "bar.session") { showSession = true }
                    if studio.config.fixtures && !studio.config.launcher { FixtureMenu(studio: studio, model: model) }
                } centre: {
                    if studio.config.launcher { LauncherMenu(studio: studio, model: model) } else { BarTitle(wide: wide) }
                } trailing: {
                    BarButton(title: "New Session", symbol: "plus", id: "bar.new") { model.requestNewSession(epoch: epoch); refocus() }
                        .disabled(model.phase == .starting)
                    moreMenu(epoch)
                }
                GridView(model: model, wide: wide, focusTick: focusTick, scrollToTop: studio.scrollToTop,
                         showProbes: studio.config.fast, commands: commands(epoch))
                StateLine(model: model, tight: geo.size.height < 420,
                          onAction: { stateAction(epoch) }, onLatest: { model.jumpToLatest(); refocus() })
                if showStrip(width: geo.size.width) {
                    AccessoryStrip(model: model, width: geo.size.width, onKey: refocus)
                }
            }
            .background(Color(uiColor: .systemBackground).ignoresSafeArea())
            .sheet(isPresented: $showSession, onDismiss: refocus) {
                SessionSheet(model: model, diagnostics: studio.config.fixtures)
            }
            .alert("Start a new session?", isPresented: .constant(model.pendingNew != nil), presenting: model.pendingNew) { ask in
                Button("Cancel", role: .cancel) { model.cancel(ask); refocus() }.keyboardShortcut(.defaultAction)
                Button("New Session", role: .destructive) { model.confirmNewSession(ask); refocus() }
            } message: { _ in
                Text("The shell that is running now will end, and its output will be cleared.")
            }
            .alert(pasteTitle, isPresented: .constant(model.pendingPaste != nil), presenting: model.pendingPaste) { ask in
                Button("Cancel", role: .cancel) { model.cancel(ask); refocus() }.keyboardShortcut(.defaultAction)
                Button("Paste") { model.confirmPaste(ask); refocus() }
            } message: { ask in
                Text("Each line runs as a command when it reaches the shell.\n\(preview(ask.text))")
            }
        }
        .onAppear(perform: presentOnLaunch)
    }

    private func moreMenu(_ epoch: Int) -> some View {
        Menu {
            Button { copy() } label: { Label("Copy", systemImage: "doc.on.doc") }
                .disabled(model.selectedText == nil)
            Button { paste(epoch) } label: { Label("Paste", systemImage: "doc.on.clipboard") }
                .disabled(!model.phase.isLive)
            Divider()
            Button { model.requestNewSession(epoch: epoch); refocus() } label: {
                Label(model.phase.isLive ? "New Session…" : "New Session", systemImage: "plus")
            }
            .disabled(model.phase == .starting)
            .accessibilityIdentifier("menu.new")
        } label: {
            BarIcon(symbol: "ellipsis")
        }
        .menuStyle(.button)
        .buttonStyle(.plain)
        .frame(width: 44, height: 44)
        .accessibilityLabel("More")
        .accessibilityIdentifier("bar.more")
    }

    // MARK: Actions

    /// Keyboard shortcuts carry the epoch of the window they were drawn for; the callback never re-reads it.
    private func commands(_ epoch: Int) -> KeyCatcher.Commands {
        KeyCatcher.Commands(session: { showSession = true }, copy: copy, paste: { paste(epoch) },
                            newSession: { model.requestNewSession(epoch: epoch) })
    }

    /// Copy goes to the study's local clipboard; the system pasteboard is never written.
    func copy() {
        guard model.copySelection() != nil else { return }
        model.notice = "Copied"
        UIAccessibility.post(notification: .announcement, argument: "Copied")
        let m = model
        // Real time, unscaled by -TSFastClock, so the notice stays long enough to read and to test.
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { if m.notice == "Copied" { m.notice = nil } }
        refocus()
    }

    /// The study pastes a fixture string; it never reads the system pasteboard.
    func paste(_ epoch: Int) { model.requestPaste(studio.config.paste, epoch: epoch); if model.pendingPaste == nil { refocus() } }

    private func stateAction(_ epoch: Int) {
        if model.canRetry {
            studio.provider.delay = 0.8
            model.retry(epoch: epoch)
        } else {
            model.requestNewSession(epoch: epoch)
        }
        refocus()
    }

    private func refocus() { focusTick += 1 }

    private func showStrip(width: CGFloat) -> Bool {
        model.phase.isLive && (!studio.hardwareKeyboard || width < 700)
    }

    private var pasteTitle: String { "Paste \(model.pendingPaste?.lines ?? 0) lines?" }

    private func preview(_ text: String) -> String {
        text.components(separatedBy: "\n").prefix(3).map { "› " + $0 }.joined(separator: "\n")
    }

    /// The launch presentation runs only if nothing changed the state since it was planned.
    private func presentOnLaunch() {
        guard !presented else { return }
        presented = true
        let p = studio.config.present
        let m = model
        studio.scheduler.after(0.3) {
            let epoch = m.epoch
            switch p {
            case "session": showSession = true
            case "newSession": m.requestNewSession(epoch: epoch)
            case "paste": paste(epoch)
            case "copied": m.selection = 7; copy()
            default: break
            }
        }
    }
}
