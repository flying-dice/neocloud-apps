import SwiftUI
import Observation

// MARK: - Registry

/// How an app is framed: versioned apps join the shared iOS frame; legacy and external apps keep their own bar
/// and the shell's window menu stays separate from it.
enum FrameKind: String, Codable, Sendable { case versioned, legacy }

struct AppEntry: Identifiable, Codable, Hashable, Sendable {
    let id: String
    let title: String
    let detail: String
    /// Nearest SF Symbol to the registry's Framework7 Icons name.
    let symbol: String
    let hex: UInt32
    var frame: FrameKind = .versioned
    var color: Color { Color(hex: hex) }
}

extension Color {
    init(hex: UInt32, opacity: Double = 1) {
        self.init(red: Double((hex >> 16) & 0xff) / 255, green: Double((hex >> 8) & 0xff) / 255,
                  blue: Double(hex & 0xff) / 255, opacity: opacity)
    }
}

enum Fixtures {
    /// The 15 apps of the shipping registry (neocloud-apps main, app/main.luau), title-sorted.
    static let registry: [AppEntry] = [
        .init(id: "agents", title: "Agents", detail: "Register remote agents. Chat requires an approved ACP provider.", symbol: "cube.box", hex: 0x5742ce),
        .init(id: "calculator", title: "Calculator", detail: "Everyday arithmetic on a keypad, and a calculate operation for agents.", symbol: "plus.forwardslash.minus", hex: 0xb85000),
        .init(id: "containers", title: "Containers", detail: "Docker containers and image recipes.", symbol: "cube.box", hex: 0x0a6ea8),
        .init(id: "dns", title: "DNS", detail: "Manage names and settings. DNS service requires a host adapter.", symbol: "globe", hex: 0x007d80),
        .init(id: "keychain", title: "Keychain", detail: "Host credentials require an operator-installed adapter and owner authorization.", symbol: "lock.shield", hex: 0x5742ce),
        .init(id: "notebooks", title: "Notebooks", detail: "Markdown notebooks with tags and backlinks.", symbol: "book.closed", hex: 0x08745f),
        .init(id: "notes", title: "Notes", detail: "Notes in folders, pinned and searchable.", symbol: "square.and.pencil", hex: 0xf5b400),
        .init(id: "pages", title: "Pages", detail: "Publish operator-approved folders of static files.", symbol: "globe", hex: 0x5b5bd6),
        .init(id: "processes", title: "Processes", detail: "Processes and resource use of this machine.", symbol: "gauge.with.dots.needle.67percent", hex: 0x3a7d44),
        .init(id: "projects", title: "Projects", detail: "Boards, issues and pages for your projects.", symbol: "square.grid.2x2", hex: 0x4644ae),
        .init(id: "services", title: "Services", detail: "Status of this machine's approved background services.", symbol: "gearshape", hex: 0x5b5fc7),
        .init(id: "skills", title: "Skills", detail: "Review and maintain the skills agents receive.", symbol: "checkmark.seal", hex: 0x6437a8),
        .init(id: "telemetry", title: "Telemetry", detail: "Read application logs on this NeoCloud node.", symbol: "chart.bar.fill", hex: 0x5553ab),
        .init(id: "terminal", title: "Terminal", detail: "A terminal session on this machine.", symbol: "chevron.left.forwardslash.chevron.right", hex: 0x1c1c1e),
        .init(id: "todos", title: "Todos", detail: "Keep track of tasks with smart lists and lists of your own.", symbol: "checkmark.circle", hex: 0x2671c4),
    ].sorted { $0.title.localizedStandardCompare($1.title) == .orderedAscending }

    /// Test-only legacy app (the browser fixture's Tasks): unknown icon, fallback grey, its own bar.
    /// Added with `-legacy` or `-open tasks`; it is not a product card.
    static let legacy = AppEntry(id: "tasks", title: "Tasks", detail: "Finish work", symbol: "app", hex: 0x8e8e93, frame: .legacy)

    static func registry(includingLegacy: Bool) -> [AppEntry] {
        guard includingLegacy else { return registry }
        return (registry + [legacy]).sorted { $0.title.localizedStandardCompare($1.title) == .orderedAscending }
    }
}

// MARK: - Search

enum Search {
    static func filter(_ apps: [AppEntry], _ query: String) -> [AppEntry] {
        let q = query.trimmingCharacters(in: .whitespaces)
        guard !q.isEmpty else { return apps }
        return apps.filter { $0.title.localizedStandardContains(q) || $0.detail.localizedStandardContains(q) }
    }
}

// MARK: - Calculator (bounded; never traps)

enum Calc {
    static let maxDigits = 15

    static func press(_ key: String, on display: String) -> String {
        switch key {
        case "C": return "0"
        case "=": return evaluate(display)
        default:
            if display == "Error" || display == "0", Int(key) != nil { return key }
            if Int(key) == nil, display == "Error" { return display }
            let operand = display.split(whereSeparator: { "+−×".contains($0) }).last.map(String.init) ?? ""
            if Int(key) != nil, operand.count >= maxDigits, display.last.map({ $0.isNumber }) == true { return display }
            if Int(key) == nil, let last = display.last, "+−×".contains(last) { return String(display.dropLast()) + key }
            return display + key
        }
    }

    /// Left to right over digits and + − ×; "Error" on overflow or bad input.
    /// A leading "−" (or "-") is the first operand's sign, so a negative result can be calculated on.
    /// A trailing operator is ignored: "7×" evaluates to 7, not 7 × 0. Results use "−" for negatives.
    static func evaluate(_ entry: String) -> String {
        var s = Substring(entry)
        if let last = s.last, "+−×".contains(last) { s = s.dropLast() }
        var negative = false
        if let first = s.first, first == "−" || first == "-" { negative = true; s = s.dropFirst() }
        guard !s.isEmpty else { return "0" }
        var total = 0, current = 0, op: Character = "+"
        for c in s + "=" {
            if let d = c.wholeNumberValue {
                let (m, o1) = current.multipliedReportingOverflow(by: 10)
                let (a, o2) = m.addingReportingOverflow(d)
                if o1 || o2 { return "Error" }
                current = a
                continue
            }
            if negative { current = -current; negative = false }   // current ≥ 0, so negating cannot overflow
            let r: (Int, Bool)
            switch op {
            case "+": r = total.addingReportingOverflow(current)
            case "−": r = total.subtractingReportingOverflow(current)
            case "×": r = total.multipliedReportingOverflow(by: current)
            default: return "Error"
            }
            if r.1 { return "Error" }
            total = r.0; op = c; current = 0
        }
        return total < 0 ? "−" + String(total.magnitude) : String(total)
    }
}

// MARK: - Window layout

enum Layout: String, Codable, CaseIterable, Sendable {
    case float, full, left, right, topLeft, topRight, bottomLeft, bottomRight
    static let menuChoices: [Layout] = [.float, .full, .left, .right]
    var label: String {
        switch self {
        case .float: "Float"; case .full: "Full Screen"; case .left: "Left"; case .right: "Right"
        case .topLeft: "Top Left"; case .topRight: "Top Right"; case .bottomLeft: "Bottom Left"; case .bottomRight: "Bottom Right"
        }
    }
    var symbol: String {
        switch self {
        case .float: "macwindow"; case .full: "rectangle.inset.filled"; case .left: "rectangle.lefthalf.inset.filled"
        case .right: "rectangle.righthalf.inset.filled"; default: "rectangle.split.2x2"
        }
    }
}

struct WindowState: Codable, Equatable, Sendable {
    var appID: String
    var layout: Layout = .float
    /// Floating frame as fractions of the stage, so it survives rotation and resize.
    var unit = CGRect(x: 0.12, y: 0.1, width: 0.55, height: 0.7)
    var loads = 1
}

enum Geometry {
    static let minimumSize = CGSize(width: 320, height: 260)
    /// Space between snapped neighbours, so they never touch. Each window is inset by gap / 2,
    /// so the space at the stage edge is gap / 2.
    static let gap: CGFloat = 8

    static func rect(for w: WindowState, in s: CGRect) -> CGRect {
        let hw = s.width / 2, hh = s.height / 2, g = gap / 2
        let r: CGRect
        switch w.layout {
        case .float: return fit(denormal(w.unit, s), in: s)
        case .full: r = s
        case .left: r = CGRect(x: s.minX, y: s.minY, width: hw, height: s.height)
        case .right: r = CGRect(x: s.midX, y: s.minY, width: hw, height: s.height)
        case .topLeft: r = CGRect(x: s.minX, y: s.minY, width: hw, height: hh)
        case .topRight: r = CGRect(x: s.midX, y: s.minY, width: hw, height: hh)
        case .bottomLeft: r = CGRect(x: s.minX, y: s.midY, width: hw, height: hh)
        case .bottomRight: r = CGRect(x: s.midX, y: s.midY, width: hw, height: hh)
        }
        return r.insetBy(dx: g, dy: g)
    }

    static func fit(_ r: CGRect, in s: CGRect) -> CGRect {
        var r = r
        r.size.width = min(max(r.width, min(minimumSize.width, s.width)), s.width)
        r.size.height = min(max(r.height, min(minimumSize.height, s.height)), s.height)
        r.origin.x = min(max(r.minX, s.minX), s.maxX - r.width)
        r.origin.y = min(max(r.minY, s.minY), s.maxY - r.height)
        return r
    }

    static func normal(_ r: CGRect, _ s: CGRect) -> CGRect {
        CGRect(x: (r.minX - s.minX) / s.width, y: (r.minY - s.minY) / s.height, width: r.width / s.width, height: r.height / s.height)
    }

    static func denormal(_ u: CGRect, _ s: CGRect) -> CGRect {
        CGRect(x: s.minX + u.minX * s.width, y: s.minY + u.minY * s.height, width: u.width * s.width, height: u.height * s.height)
    }

    static func snap(for p: CGPoint, in s: CGRect, edge: CGFloat = 28) -> Layout? {
        let l = p.x < s.minX + edge, r = p.x > s.maxX - edge, t = p.y < s.minY + edge, b = p.y > s.maxY - edge
        switch (l, r, t, b) {
        case (true, _, true, _): return .topLeft
        case (_, true, true, _): return .topRight
        case (true, _, _, true): return .bottomLeft
        case (_, true, _, true): return .bottomRight
        case (_, _, true, _): return .full
        case (true, _, _, _): return .left
        case (_, true, _, _): return .right
        default: return nil
        }
    }
}

// MARK: - Motion

/// The dots' timing, kept pure so Reduce Motion is checkable: no fade animation and a longer hold.
enum DotsTiming {
    static func hold(reduceMotion: Bool) -> Duration { reduceMotion ? .seconds(4) : .seconds(2.5) }
    static func fade(reduceMotion: Bool) -> Animation? { reduceMotion ? nil : .easeOut(duration: 0.6) }
    static func shell(reduceMotion: Bool) -> Animation? { reduceMotion ? nil : .smooth(duration: 0.25) }
}

// MARK: - Frame content kept per app (stands in for each iframe)

struct FrameState: Codable, Equatable, Sendable {
    var draft = ""
    var calculator = "0"
    var hasUnsavedWork: Bool { !draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty }
}

// MARK: - Desktop

enum CatalogState: String, Codable, Sendable { case loading, loaded, failed, offline }

struct Snapshot: Codable, Equatable, Sendable {
    var windows: [WindowState] = []
    var showingHome = true
    var frames: [String: FrameState] = [:]
}

@MainActor @Observable
final class Desktop {
    var catalog: CatalogState = .loading
    var apps: [AppEntry] = []
    var query = ""
    var snapshot = Snapshot() { didSet { persist() } }
    /// Change token observed by PhoneDots: bump it whenever the front app opens, reloads or comes forward,
    /// so the dots reappear and their fade restarts.
    var revealToken = 0
    var store: UserDefaults? = .standard
    var registryDelay: Duration = .milliseconds(700)
    /// What the next successful load returns: the real registry, with the legacy fixture or empty.
    var source: [AppEntry] = Fixtures.registry
    var failNextLoad = false
    private var generation = 0
    static let key = "glass4.snapshot.v2"

    var results: [AppEntry] { Search.filter(apps, query) }
    var front: WindowState? { snapshot.windows.last }
    func isOpen(_ id: String) -> Bool { snapshot.windows.contains { $0.appID == id } }
    func app(_ id: String) -> AppEntry? {
        apps.first { $0.id == id } ?? Fixtures.registry(includingLegacy: true).first { $0.id == id }
    }

    func restore() {
        guard let data = store?.data(forKey: Self.key),
              let s = try? JSONDecoder().decode(Snapshot.self, from: data) else { return }
        snapshot = s
    }

    private func persist() {
        guard let store, let data = try? JSONEncoder().encode(snapshot) else { return }
        store.set(data, forKey: Self.key)
    }

    /// One load at a time; a newer request wins. Open windows are never closed by a refresh, even when their
    /// app has left the registry: closing silently would lose work. Only the person closes a window.
    func loadRegistry() async {
        generation += 1
        let mine = generation
        catalog = .loading
        try? await Task.sleep(for: registryDelay)
        guard mine == generation else { return }
        if failNextLoad { failNextLoad = false; catalog = .failed; return }
        apps = source
        catalog = .loaded
    }

    /// What Enter in Search opens. The Home Screen's submit and openFirstMatch both use it.
    var firstMatch: AppEntry? { results.first }

    @discardableResult func openFirstMatch() -> AppEntry? {
        guard let first = firstMatch else { return nil }
        open(first.id)
        return first
    }

    func open(_ id: String) {
        guard app(id) != nil else { return }
        query = ""
        var s = snapshot
        if let i = s.windows.firstIndex(where: { $0.appID == id }) {
            s.windows.append(s.windows.remove(at: i))
        } else {
            var w = WindowState(appID: id)
            let n = CGFloat(s.windows.count % 5) * 0.04
            w.unit.origin = CGPoint(x: 0.1 + n, y: 0.08 + n)
            s.windows.append(w)
            if s.frames[id] == nil { s.frames[id] = FrameState() }
        }
        s.showingHome = false
        snapshot = s
        revealToken += 1
    }

    func bringToFront(_ id: String) {
        guard let i = snapshot.windows.firstIndex(where: { $0.appID == id }), i != snapshot.windows.count - 1 else { return }
        snapshot.windows.append(snapshot.windows.remove(at: i))
        revealToken += 1
    }

    func goHome() { snapshot.showingHome = true }

    func hasUnsavedWork(_ id: String) -> Bool { snapshot.frames[id]?.hasUnsavedWork ?? false }

    /// Every action names its window; a stale action for a closed window does nothing.
    func close(_ id: String) {
        guard isOpen(id) else { return }
        snapshot.windows.removeAll { $0.appID == id }
        snapshot.frames[id] = nil
        if snapshot.windows.isEmpty { snapshot.showingHome = true }
    }

    func reload(_ id: String) {
        guard let i = snapshot.windows.firstIndex(where: { $0.appID == id }) else { return }
        snapshot.windows[i].loads += 1
        snapshot.frames[id] = FrameState()
        if i == snapshot.windows.count - 1 { revealToken += 1 }
    }

    func setLayout(_ id: String, _ layout: Layout) {
        guard let i = snapshot.windows.firstIndex(where: { $0.appID == id }) else { return }
        snapshot.windows[i].layout = layout
    }

    func setFloating(_ id: String, rect: CGRect, stage: CGRect) {
        guard let i = snapshot.windows.firstIndex(where: { $0.appID == id }) else { return }
        snapshot.windows[i].layout = .float
        snapshot.windows[i].unit = Geometry.normal(Geometry.fit(rect, in: stage), stage)
    }

    /// Writes from a frame that has since closed are dropped instead of resurrecting its state.
    func frame(_ id: String) -> Binding<FrameState> {
        Binding(get: { self.snapshot.frames[id] ?? FrameState() },
                set: { value in if self.isOpen(id) { self.snapshot.frames[id] = value } })
    }
}
