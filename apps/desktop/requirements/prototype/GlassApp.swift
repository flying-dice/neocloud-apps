import SwiftUI

/// Deterministic launch states (see requirements/designs/liquid-glass-brief.md).
///   -reset                 forget the restored desktop
///   -state loading|failed|offline|empty|loaded
///                          loading is held; failed and offline recover on Try Again; empty is a registry with no apps
///   -legacy                add the legacy Tasks fixture (implied by -open containing tasks)
///   -open notes,tasks      open apps in order, the last in front
///   -layout notes:left,tasks:right
///   -query text            start with Search filled
///   -draft text            fill the Notes draft
///   -home                  show Home over the open windows
///   -search opaque         the shipping opaque field instead of the glass proposal
///   -wallpaper light|dark  stress variants of the reference wallpaper
///   -uitest                no registry delay; the dots do not fade (animations are unchanged)
/// The registry state a launch starts in.
enum LaunchState: String { case loading, failed, offline, empty, loaded }

struct LaunchOptions {
    var reset = false, home = false, uitest = false, legacy = false, opaqueSearch = false
    var state = LaunchState.loaded
    var open: [String] = []
    var layouts: [String: Layout] = [:]
    var query: String?
    var draft: String?
    var wallpaper = WallpaperVariant.reference

    static let current = LaunchOptions()

    init(_ args: [String] = ProcessInfo.processInfo.arguments) {
        func value(_ flag: String) -> String? {
            guard let i = args.firstIndex(of: flag), i + 1 < args.count else { return nil }
            return args[i + 1]
        }
        reset = args.contains("-reset"); home = args.contains("-home"); uitest = args.contains("-uitest")
        if let raw = value("-state") {
            // A misspelt state is a broken capture setup: stop in debug instead of loading normally.
            if let parsed = LaunchState(rawValue: raw) {
                state = parsed
            } else {
                assertionFailure("Unknown -state \(raw); expected loading, failed, offline, empty or loaded")
            }
        }
        open = value("-open")?.split(separator: ",").map(String.init) ?? []
        legacy = args.contains("-legacy") || open.contains("tasks")
        opaqueSearch = value("-search") == "opaque"
        wallpaper = value("-wallpaper").flatMap(WallpaperVariant.init(rawValue:)) ?? .reference
        for pair in value("-layout")?.split(separator: ",") ?? [] {
            let p = pair.split(separator: ":")
            if p.count == 2, let l = Layout(rawValue: String(p[1])) { layouts[String(p[0])] = l }
        }
        query = value("-query"); draft = value("-draft")
    }
}

@main
struct GlassApp: App {
    @State private var desktop = Desktop()
    private let options = LaunchOptions.current

    var body: some Scene {
        WindowGroup {
            Shell()
                .environment(desktop)
                .task { await start() }
        }
    }

    private func start() async {
        if options.reset { UserDefaults.standard.removeObject(forKey: Desktop.key) }
        desktop.restore()
        if options.uitest { desktop.registryDelay = .zero }
        desktop.source = options.state == .empty ? [] : Fixtures.registry(includingLegacy: options.legacy)
        switch options.state {
        case .loading: desktop.catalog = .loading; return
        case .offline: desktop.catalog = .offline; return
        case .failed: desktop.failNextLoad = true
        case .empty, .loaded: break
        }
        await desktop.loadRegistry()
        guard desktop.catalog == .loaded else { return }
        for id in options.open { desktop.open(id) }
        for (id, l) in options.layouts { desktop.setLayout(id, l) }
        if let d = options.draft { desktop.frame("notes").wrappedValue.draft = d }
        if options.home { desktop.goHome() }
        if let q = options.query { desktop.query = q }
    }
}

/// Phone: narrower than 700 pt, or shorter than 500 pt. Measured on the window without the keyboard,
/// so an iPad with the keyboard up never turns into a phone.
struct Metrics {
    let size: CGSize
    var isPhone: Bool { size.width < 700 || size.height < 500 }
    var columns: Int { size.width < 500 ? 3 : (size.width < 700 ? 5 : 6) }
    var tile: CGFloat { isPhone ? 64 : 72 }
    let padding: CGFloat = 24
    let rowGap: CGFloat = 18
    let searchGap: CGFloat = 12
    /// The Home group (grid and Search) is centred on tablets and capped like the baseline's grid.
    var groupWidth: CGFloat { min(size.width - padding * 2, isPhone ? .infinity : 720) }
    var searchWidth: CGFloat { min(groupWidth, 420) }
}

struct Shell: View {
    @Environment(Desktop.self) private var desktop
    @State private var windowSize: CGSize = .zero

    var body: some View {
        let m = Metrics(size: windowSize)
        ZStack {
            Wallpaper(variant: LaunchOptions.current.wallpaper)
            if windowSize != .zero {
                if m.isPhone { PhoneStage(metrics: m) } else { TabletStage(metrics: m) }
            }
        }
        .background {
            GeometryReader { p in
                Color.clear
                    .onAppear { windowSize = p.size }
                    .onChange(of: p.size) { _, s in windowSize = s }
            }
            .ignoresSafeArea()
        }
    }
}

// MARK: - Wallpaper

enum WallpaperVariant: String { case reference, light, dark }

/// The launcher's CSS wallpaper, drawn solid: three elliptical radial gradients over a base, painted
/// bottom-up in CSS order (gold, then pink, then purple on top). Each ellipse has the CSS radii
/// (percent of width, percent of height) and fades to transparent at the CSS stop.
struct Wallpaper: View {
    let variant: WallpaperVariant

    private struct Orb { let color: UInt32; let rx, ry, cx, cy, stop: Double }
    private var base: UInt32 { switch variant { case .reference: 0x2a1f5c; case .light: 0xe9e3ff; case .dark: 0x0f0a24 } }
    private var strength: Double { variant == .dark ? 0.55 : 1 }
    private let orbs = [  // bottom to top
        Orb(color: 0xffb057, rx: 1.2, ry: 1.0, cx: 0.60, cy: 1.00, stop: 0.60),
        Orb(color: 0xff7ac6, rx: 0.9, ry: 0.8, cx: 0.85, cy: 0.20, stop: 0.55),
        Orb(color: 0x6d5dfc, rx: 1.2, ry: 0.9, cx: 0.15, cy: 0.10, stop: 0.55),
    ]

    var body: some View {
        Canvas { ctx, size in
            ctx.fill(Path(CGRect(origin: .zero, size: size)), with: .color(Color(hex: base)))
            for o in orbs {
                var layer = ctx
                let rx = o.rx * size.width, ry = o.ry * size.height
                layer.translateBy(x: o.cx * size.width, y: o.cy * size.height)
                layer.scaleBy(x: rx, y: ry)
                let cover = CGRect(x: -o.cx * size.width / rx, y: -o.cy * size.height / ry,
                                   width: size.width / rx, height: size.height / ry)
                let c = Color(hex: o.color, opacity: strength), clear = Color(hex: o.color, opacity: 0)
                layer.fill(Path(cover), with: .radialGradient(
                    Gradient(stops: [.init(color: c, location: 0), .init(color: clear, location: o.stop), .init(color: clear, location: 1)]),
                    center: .zero, startRadius: 0, endRadius: 1))
            }
        }
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }
}
