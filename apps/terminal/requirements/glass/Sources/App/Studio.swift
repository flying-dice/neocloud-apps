import SwiftUI
import GameController

/// Launch arguments (listed in the study's handover, design 006). Nothing here is product UI.
struct LaunchConfig {
    var scenario = "unavailable"
    var appearance: ColorScheme?
    var launcher = false
    var fixtures = false
    var hardwareKeyboard: Bool?
    var present = "none"
    var ctrl = false
    var select = false
    var fast = false
    var reduced = false
    var width: CGFloat?
    var height: CGFloat?
    var paste = "git status\nls -la"

    static func current(_ d: UserDefaults = .standard) -> LaunchConfig {
        var c = LaunchConfig()
        if let s = d.string(forKey: "TSScenario") { c.scenario = s }
        switch d.string(forKey: "TSAppearance") { case "light": c.appearance = .light; case "dark": c.appearance = .dark; default: break }
        c.launcher = d.bool(forKey: "TSLauncher")
        c.fixtures = d.bool(forKey: "TSFixtures")
        if d.object(forKey: "TSHardwareKeyboard") != nil { c.hardwareKeyboard = d.bool(forKey: "TSHardwareKeyboard") }
        c.present = d.string(forKey: "TSPresent") ?? "none"
        c.ctrl = d.bool(forKey: "TSCtrl")
        c.select = d.bool(forKey: "TSSelect")
        c.fast = d.bool(forKey: "TSFastClock")
        c.reduced = d.bool(forKey: "TSReduced")
        if d.double(forKey: "TSWidth") > 0 { c.width = d.double(forKey: "TSWidth") }
        if d.double(forKey: "TSHeight") > 0 { c.height = d.double(forKey: "TSHeight") }
        if let p = d.string(forKey: "TSPaste") { c.paste = p.replacingOccurrences(of: "\\n", with: "\n") }
        return c
    }
}

final class Studio: ObservableObject {
    let config: LaunchConfig
    let scheduler: MainScheduler
    let sink = RecordingSink()
    let provider: SyntheticProvider
    let model: TerminalModel
    private(set) var shell: SyntheticShell!
    @Published var hardwareKeyboard: Bool
    @Published var scrollToTop = 0
    private var batchCount = 0
    private var previousToken: Token?

    init(config: LaunchConfig = .current()) {
        self.config = config
        scheduler = MainScheduler(scale: config.fast ? 0.06 : 1)
        provider = SyntheticProvider(scheduler: scheduler)
        model = TerminalModel(provider: provider, sink: sink, scheduler: scheduler)
        hardwareKeyboard = config.hardwareKeyboard ?? (GCKeyboard.coalesced != nil)
        shell = SyntheticShell(model: model, sink: sink)
        if config.hardwareKeyboard == nil {
            NotificationCenter.default.addObserver(forName: .GCKeyboardDidConnect, object: nil, queue: .main) { [weak self] _ in self?.hardwareKeyboard = true }
            NotificationCenter.default.addObserver(forName: .GCKeyboardDidDisconnect, object: nil, queue: .main) { [weak self] _ in self?.hardwareKeyboard = false }
        }
        bootstrap()
    }

    /// Puts the window into the launch scenario through the real start path.
    private func bootstrap() {
        let s = config.scenario
        provider.delay = 0
        switch s {
        case "unavailable": provider.next = .unavailable
        case "failed": provider.next = .refused("8 terminals are open already. Close one first.")
        case "starting": provider.next = .ok; provider.delay = 3600
        default: provider.next = .ok
        }
        model.open()
        guard !["unavailable", "failed", "starting"].contains(s) else { return }
        scheduler.after(0.02) { [weak self] in
            guard let self, let t = self.model.token else { return }
            self.populate(s, t)
        }
    }

    /// Every step, including the delayed batches, is bound to the session it was planned for.
    private func populate(_ s: String, _ t: Token) {
        model.receive(Transcript.demo, from: t)
        if config.ctrl { model.ctrlLatched = true }
        if config.select { model.selection = 7 }
        switch s {
        case "flood": deliverBatch(to: t); deliverBatch(to: t)
        case "scrolled":
            deliverBatch(to: t)
            model.scrolledBack(); scrollToTop += 1
            scheduler.after(0.3) { [weak self] in self?.deliverBatch(to: t) }
            scheduler.after(0.6) { [weak self] in self?.deliverBatch(to: t) }
        case "away": model.send(Key.text("git pull").bytes, expecting: t); model.dropped(t)
        case "exited": model.receive([Transcript.prompt("exit 2")], from: t); model.exited(t, code: 2)
        case "signal": model.signalled(t, "SIGKILL")
        case "ended": model.leaseEnded(t)
        case "replaced": model.replaced(t)
        case "revoked": model.revoked(t)
        default: break
        }
    }

    // MARK: Fixture controls

    func deliverBatch(to t: Token) {
        batchCount += 1
        model.receive([Transcript.prompt("make -j8")] + Transcript.batch(batchCount, of: max(2, batchCount)), from: t)
    }
    func deliverBatch() { if let t = model.token { deliverBatch(to: t) } }
    func setProvider(_ o: SyntheticProvider.Outcome) { provider.next = o; provider.delay = 0.8; model.providerWentAway() }
    func drop() { if let t = model.token { model.dropped(t) } }
    func reconnect() { if let t = model.token { model.scheduleReconnect(t, after: 1.2) } }
    func exit(_ code: Int) { if let t = model.token { model.exited(t, code: code) } }
    func kill() { if let t = model.token { model.signalled(t, "SIGKILL") } }
    func lease() { if let t = model.token { model.leaseEnded(t) } }
    func revoke() { if let t = model.token { previousToken = t; model.revoked(t) } }

    /// Revocation lands while a reconnect for the same session is still pending.
    func staleRetryAfterRevoke() {
        guard let t = model.token else { return }
        if model.phase == .running { model.dropped(t) }
        model.scheduleReconnect(t, after: 1.0)
        previousToken = t
        model.revoked(t)
    }

    /// The host replaces the session reusing its id. The old generation's late output is refused.
    func replaceSameID() {
        guard let t = model.token else { return }
        previousToken = t
        provider.reuseID = t.id
        model.replaced(t)
    }

    func lateOutputFromOld() {
        guard let old = previousToken else { return }
        model.receive([Line("late output from \(old)", .red)], from: old)
    }

    func duplicateCompletion(_ on: Bool) { provider.duplicateCompletion = on }
}
