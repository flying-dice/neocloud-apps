import SwiftUI

/// Story 014: the live state is "unavailable" with the exact reason. Checking and failed are
/// distinct; no library, counts or credential controls appear, and nothing claims what the store holds.
@MainActor @Observable
final class Availability {
    enum Phase: Equatable { case checking, unavailable, failed }
    static let reason = "An operator-installed host credential adapter and owner authorization are required."
    static let unknown = "The contents of this store are unknown."
    static let failure = "The check timed out."
    static let untouched = "Try again when the node is reachable."

    private(set) var phase: Phase
    /// Retries that actually started a check. Exposed only with -probeRetryCount.
    private(set) var retryCount = 0
    static let probe = ProcessInfo.processInfo.arguments.contains("-probeRetryCount")
    private var script: [(after: Double, phase: Phase)]
    private let retryScript: [(after: Double, phase: Phase)]
    private var started = false
    private var task: Task<Void, Never>?

    /// Nothing runs until `start()`; a model built and discarded by SwiftUI stays inert.
    init(start: Phase, script: [(after: Double, phase: Phase)], retry: [(after: Double, phase: Phase)]) {
        phase = start; self.script = script; retryScript = retry
    }

    static func make(_ launch: Launch) -> Availability {
        let d = launch.delay
        switch launch.mode {
        case .timeout:
            // Unavailable (time to read) → checking → failed; Retry → checking → unavailable.
            return Availability(start: .unavailable,
                                script: [(d * 4, .checking), (d * 2, .failed)],
                                retry: [(d * 2, .unavailable)])
        case .availability(.checking):
            return Availability(start: .checking, script: [(d * 2, .unavailable)], retry: [(d * 2, .unavailable)])
        case .availability(let p):
            return Availability(start: p, script: [], retry: [(d * 2, .unavailable)])
        case .demo:
            return Availability(start: .unavailable, script: [], retry: [])
        }
    }

    var canRetry: Bool { phase == .failed && task == nil }

    func start() {
        guard !started else { return }
        started = true
        run()
    }

    /// One check in flight at a time; repeated taps and Return presses are ignored.
    func retry() {
        guard canRetry else { return }
        retryCount += 1
        phase = .checking
        announce("Checking Keychain")
        script = retryScript
        run()
    }

    private func run() {
        guard !script.isEmpty, task == nil else { return }
        let step = script.removeFirst()
        task = Task { [self] in
            try? await Task.sleep(for: .seconds(step.after))
            guard !Task.isCancelled else { return }
            phase = step.phase
            task = nil
            switch step.phase {
            case .checking: announce("Checking Keychain")
            case .failed: announce("Couldn’t check Keychain. \(Self.failure) Retry is available.")
            case .unavailable: announce("Keychain unavailable. \(Self.reason)")
            }
            run()
        }
    }

    private func announce(_ s: String) { AccessibilityNotification.Announcement(s).post() }
}

struct AvailabilityScreen: View {
    let model: Availability
    @AccessibilityFocusState private var statusFocused: Bool
    @FocusState private var retryFocused: Bool

    var body: some View {
        NavigationStack {
            GeometryReader { geo in
                let short = geo.size.height < 460
                ScrollView {
                    VStack(spacing: short ? 12 : 20) {
                        KeyMark(size: short ? 50 : 80, dimmed: model.phase == .failed)
                        status
                        if model.phase == .failed || model.phase == .checking { retry }
                    }
                    .frame(maxWidth: 520)
                    .padding(.horizontal, 24)
                    .padding(.vertical, short ? 12 : 24)
                    .frame(maxWidth: .infinity, minHeight: geo.size.height)
                }
                .scrollBounceBehavior(.basedOnSize)
            }
            .background(Color(.systemGroupedBackground))
            .navigationTitle("Keychain")
            .navigationBarTitleDisplayMode(.inline)
        }
        .task {
            model.start()
            // Direct failed launch: put keyboard focus on Retry and VoiceOver on the status.
            if model.phase == .failed { retryFocused = true; statusFocused = true }
        }
        .onChange(of: model.phase) { _, p in
            statusFocused = true
            if p == .failed { retryFocused = true }
        }
    }

    @ViewBuilder private var status: some View {
        VStack(spacing: 10) {
            switch model.phase {
            case .checking:
                ProgressView().controlSize(.large).accessibilityHidden(true)
                Text("Checking Keychain…").font(.title2.bold())
                Text("Asking this node whether it can reach its credential store.")
            case .unavailable:
                Text("Keychain unavailable").font(.title2.bold())
                Text(Availability.reason).font(.body.weight(.medium))
                Text(Availability.unknown).font(.callout).padding(.top, 4)
            case .failed:
                Text("Couldn’t check Keychain").font(.title2.bold())
                Text(Availability.failure).font(.body.weight(.medium))
                Text(Availability.untouched).font(.callout).padding(.top, 4)
            }
        }
        .foregroundStyle(.primary)
        .multilineTextAlignment(.center)
        .fixedSize(horizontal: false, vertical: true)
        .padding(24)
        .frame(maxWidth: .infinity)
        .background(Color(.secondarySystemGroupedBackground), in: .rect(cornerRadius: 22))
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier(Availability.probe && model.retryCount > 0
            ? "availability.status.\(id(model.phase)).\(model.retryCount)"
            : "availability.status.\(id(model.phase))")
        .accessibilityFocused($statusFocused)
    }

    /// The one recovery control, directly under the status it recovers.
    private var retry: some View {
        Button {
            model.retry()
        } label: {
            Label(model.phase == .checking ? "Checking…" : "Retry", systemImage: "arrow.clockwise")
                .font(.headline)
                .foregroundStyle(.white)
                .frame(minWidth: 180, minHeight: 50)
                .contentShape(.capsule)
        }
        .buttonStyle(.glassProminent)
        .tint(Palette.action)
        .disabled(!model.canRetry)
        // ⌘R from anywhere; Return while Retry holds focus. retry() ignores presses while a check runs.
        .keyboardShortcut("r", modifiers: .command)
        .focused($retryFocused)
        .onKeyPress(.return) {
            guard retryFocused else { return .ignored }
            model.retry()
            return .handled
        }
        .padding(4)
        .overlay {
            // Subtle ring only while Retry holds keyboard focus.
            if retryFocused && model.canRetry {
                Capsule().strokeBorder(Palette.action, lineWidth: 2).accessibilityHidden(true)
            }
        }
        .accessibilityIdentifier("availability.retry")
    }

    private func id(_ p: Availability.Phase) -> String {
        switch p { case .checking: "checking"; case .unavailable: "unavailable"; case .failed: "failed" }
    }
}
