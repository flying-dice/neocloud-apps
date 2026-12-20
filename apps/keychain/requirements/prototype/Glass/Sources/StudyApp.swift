import SwiftUI

/// Launch arguments (all optional):
///   -availability unavailable|checking|failed|timeout   (default unavailable)
///   -demo library|empty                                 (labelled mock Library; overrides availability)
///   -selected                                           (demo: open github.com / octo-studio1)
///   -removeOnRefresh                                    (demo: first refresh reply removes github.com / octo-studio1)
///   -frame 360x420|320x568                              (simulated narrow window inside the simulator)
///   -fixtureDelay <seconds>                             (fixture latency unit, default 1.2)
@main
struct StudyApp: App {
    var body: some Scene {
        WindowGroup { RootView() }
    }
}

struct Launch {
    enum Mode: Equatable { case availability(Availability.Phase), timeout, demo(empty: Bool) }
    var mode: Mode = .availability(.unavailable)
    var frame: CGSize?
    var delay: Double = 1.2
    var selected = false
    var removeOnRefresh = false

    static let current = parse(ProcessInfo.processInfo.arguments)

    static func parse(_ args: [String]) -> Launch {
        var l = Launch()
        func value(_ k: String) -> String? {
            guard let i = args.firstIndex(of: k), i + 1 < args.count else { return nil }
            return args[i + 1]
        }
        switch value("-availability") {
        case "checking": l.mode = .availability(.checking)
        case "failed": l.mode = .availability(.failed)
        case "timeout": l.mode = .timeout
        default: break
        }
        if let d = value("-demo") { l.mode = .demo(empty: d == "empty") }
        if let f = value("-frame") {
            let p = f.split(separator: "x").compactMap { Double($0) }
            if p.count == 2 { l.frame = CGSize(width: p[0], height: p[1]) }
        }
        if let d = value("-fixtureDelay"), let s = Double(d), s.isFinite { l.delay = min(max(s, 0), 10) }
        l.selected = args.contains("-selected")
        l.removeOnRefresh = args.contains("-removeOnRefresh")
        return l
    }
}

/// Each launch mode uses one lazy model. Non-demo launches never request the empty fallback store.
@MainActor
final class Session {
    let launch = Launch.current
    lazy var availability = Availability.make(launch)
    lazy var store: DemoStore = {
        if case .demo(let empty) = launch.mode { return DemoStore(launch: launch, empty: empty) }
        return DemoStore(launch: launch, empty: true)
    }()
    var isDemo: Bool { if case .demo = launch.mode { return true }; return false }
}

struct RootView: View {
    @State private var session = Session()
    @Environment(\.scenePhase) private var phase

    var body: some View {
        Group {
            if let size = session.launch.frame {
                ZStack {
                    Color(.systemGray4).ignoresSafeArea()
                    content
                        .frame(width: size.width, height: size.height)
                        .clipShape(.rect(cornerRadius: 12))
                        .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(.separator) }
                }
            } else {
                content
            }
        }
        .tint(.blue)
        .overlay { if phase != .active { PrivacyCover() } }
        .onChange(of: phase) { _, p in if p != .active && session.isDemo { session.store.interrupt() } }
    }

    @ViewBuilder private var content: some View {
        if session.isDemo { LibraryView(store: session.store) }
        else { AvailabilityScreen(model: session.availability) }
    }
}

/// Opaque cover while the scene is inactive (app switcher, Control Centre). Applied in sheets too.
struct PrivacyCover: View {
    var body: some View {
        ZStack {
            Color(.systemBackground).ignoresSafeArea()
            VStack(spacing: 12) {
                KeyMark(size: 64)
                Text("Keychain").font(.title2.bold())
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityIdentifier("study.privacyCover")
    }
}
