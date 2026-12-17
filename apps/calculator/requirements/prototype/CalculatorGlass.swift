// CalculatorGlass: a single-file iOS/iPadOS 27 SwiftUI design study of Calculator (designs/005-liquid-glass.md).
// One Liquid Glass panel holds the keypad; the keys inside are flat shipping fills; the display stays opaque.
// It follows the *shipping* Framework7 app (src/calculator.js, src/style.css, src/ios.css), not the approved
// slate-and-orange card: white/black surface, shared blue operators, the working without "=" after a result.
//
// Build, install and launch on a simulator: bash CalculatorGlass.sh [launch arguments]
//   swiftc -parse-as-library -swift-version 5 -target arm64-apple-ios27.0-simulator \
//     -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" CalculatorGlass.swift -o CalculatorGlass.app/CalculatorGlass
//
// Launch arguments:
//   --selftest       model, layout and contrast checks; prints PASS/FAIL lines, then ALL PASS or N FAILED; exit 0/1
//   --installed      a frame fixture of the NeoCloud Apps host (shared top bar, window menu, Home Screen); not the launcher
//   --keys '144/12+3='   typed at launch (does not consume --fail-once)
//   --narrow         draw the content, and the installed frame, inside 360 x 420 pt, centred
//   --fail-once      the first evaluation after launch fails like a dropped request; state is kept
//   --latency 400    delay each evaluation by this many ms, to show that inputs keep their order
//   --opaque         draw the fallback (no glass), as Reduce Transparency or Increase Contrast do

import SwiftUI
import UIKit

// MARK: - Engine (modelled on src/calculator.js; + − × ÷ evaluated locally, intended to match app/main.luau, not verified)

enum Op: String, CaseIterable {
    case add = "+", sub = "−", mul = "×", div = "÷"
    var isLow: Bool { self == .add || self == .sub }
    var name: String {
        switch self { case .add: "Plus"; case .sub: "Minus"; case .mul: "Multiply"; case .div: "Divide" }
    }
}

/// A completed term. A number keeps the text it was typed or computed as, so the working shows what was seen.
enum Term: Equatable { case num(Double, String), op(Op) }

enum Outcome: Equatable { case value(Double), divideByZero, tooLarge }

/// A request that did not complete (network, server). Arithmetic failures are outcomes, not errors.
struct TransientFailure: Error {}

/// 12 significant digits, no trailing zeros, exponent without padding (1e-5): the backend's `format`.
func format(_ v: Double) -> String {
    if v == 0 { return "0" }
    var s = String(format: "%.12g", v)
    if let e = s.firstIndex(of: "e") {
        let mantissa = s[..<e]
        var exp = s[s.index(after: e)...]
        let negative = exp.hasPrefix("-")
        exp = exp.drop(while: { $0 == "+" || $0 == "-" || $0 == "0" })
        s = "\(mantissa)e\(negative ? "-" : "")\(exp)"
    }
    return s
}

/// × ÷ before + −, left to right. Local only: no request, no 1000-character bound, no parentheses or powers.
func evaluate(_ terms: [Term]) -> Outcome {
    var nums: [Double] = [], ops: [Op] = []
    for t in terms {
        switch t { case .num(let n, _): nums.append(n); case .op(let o): ops.append(o) }
    }
    guard nums.count == ops.count + 1 else { return .tooLarge }
    var n2 = [nums[0]], o2: [Op] = []
    for (i, o) in ops.enumerated() {
        let rhs = nums[i + 1]
        switch o {
        case .add, .sub: n2.append(rhs); o2.append(o)
        case .mul: n2[n2.count - 1] *= rhs
        case .div:
            if rhs == 0 { return .divideByZero }
            n2[n2.count - 1] /= rhs
        }
    }
    var acc = n2[0]
    for (i, o) in o2.enumerated() { acc = o == .add ? acc + n2[i + 1] : acc - n2[i + 1] }
    return acc.isFinite ? .value(acc) : .tooLarge
}

enum Input: Equatable { case digit(Character), dot, op(Op), equals, clear, allClear, backspace, sign, percent }

struct CalcState: Equatable {
    enum Phase { case entering, result, error }
    static let maxDigits = 12

    var terms: [Term] = []
    var entry = ""
    var computed: Double?
    var phase = Phase.entering
    var value = 0.0
    var message = ""
    var finished = ""

    var entryNumber: Double? { entry.isEmpty || entry == "-" ? nil : (computed ?? Double(entry)) }
    var isEntryClear: Bool { phase == .entering && !entry.isEmpty }

    var display: String {
        switch phase {
        case .error: return message
        case .result: return format(value)
        case .entering:
            if !entry.isEmpty { return entry }
            for case .num(_, let text) in terms.reversed() { return text }
            return "0"
        }
    }

    /// The working: the finished expression without "=", as the shipping app and the approved card draw it.
    var caption: String { phase == .entering ? Self.text(terms) : finished }

    var pendingOp: Op? {
        if phase == .entering, entry.isEmpty, case .op(let o)? = terms.last { return o }
        return nil
    }

    /// After + or −, % is a percentage of the expression on the left (shipping `relativePercent`).
    var relativePercent: Bool {
        guard phase == .entering, entryNumber != nil, terms.count >= 2, case .op(let o)? = terms.last else { return false }
        return o.isLow
    }

    func needsEvaluation(_ i: Input) -> Bool {
        switch i {
        case .equals: return phase == .entering
        case .percent: return relativePercent
        default: return false
        }
    }

    static func text(_ t: [Term]) -> String {
        t.map { term -> String in
            switch term { case .num(_, let s): return s; case .op(let o): return o.rawValue }
        }.joined(separator: " ")
    }

    mutating func apply(_ i: Input, eval: ([Term]) throws -> Outcome) throws {
        switch i {
        case .digit(let d): digit(d)
        case .dot: dot()
        case .op(let o): op(o)
        case .equals: try equals(eval)
        case .clear: if isEntryClear { entry = ""; computed = nil } else { self = CalcState() }
        case .allClear: self = CalcState()
        case .backspace: backspace()
        case .sign: toggleSign()
        case .percent: try percent(eval)
        }
    }

    private mutating func moveResultIntoEntry() {
        let v = value
        self = CalcState(); entry = format(v); computed = v
    }

    private mutating func digit(_ d: Character) {
        if phase != .entering { self = CalcState() }
        if computed != nil { entry = ""; computed = nil }
        if entry.filter(\.isNumber).count >= Self.maxDigits { return }
        entry = entry == "0" || entry.isEmpty ? String(d) : entry == "-0" ? "-" + String(d) : entry + String(d)
    }

    private mutating func dot() {
        if phase != .entering { self = CalcState() }
        if computed != nil { entry = ""; computed = nil }
        if entry.contains(".") { return }
        entry = entry.isEmpty ? "0." : entry == "-" ? "-0." : entry + "."
    }

    private mutating func op(_ o: Op) {
        switch phase {
        case .error: return
        case .result:
            let v = value
            self = CalcState(); terms = [.num(v, format(v)), .op(o)]
        case .entering:
            if let n = entryNumber {
                terms += [.num(n, entry), .op(o)]; entry = ""; computed = nil
            } else if case .op? = terms.last {
                terms[terms.count - 1] = .op(o)            // a second operator replaces the first
            } else if terms.isEmpty && entry.isEmpty && o == .sub {
                entry = "-"                                // a leading minus starts a negative number
            } else if terms.isEmpty {
                terms = [.num(0, "0"), .op(o)]; entry = ""
            }
        }
    }

    private mutating func equals(_ eval: ([Term]) throws -> Outcome) throws {
        guard phase == .entering else { return }
        var t = terms
        if let n = entryNumber { t.append(.num(n, entry)) }
        if case .op? = t.last { t.removeLast() }           // a trailing operator is dropped
        guard !t.isEmpty else { return }
        let outcome = try eval(t)                          // throws before anything changes
        let working = Self.text(t)
        self = CalcState(); finished = working
        switch outcome {
        case .value(let v): value = v; phase = .result
        case .divideByZero: message = "Can’t divide by zero"; phase = .error
        case .tooLarge: message = "The result is too large"; phase = .error
        }
    }

    private mutating func backspace() {
        guard phase == .entering, !entry.isEmpty else { return }
        if computed != nil { entry = ""; computed = nil; return }
        entry.removeLast()
        if entry == "-" { entry = "" }
    }

    private mutating func toggleSign() {
        if phase == .result { moveResultIntoEntry() }
        guard phase == .entering, let n = entryNumber, n != 0 else { return }
        if computed != nil { computed = -n; entry = format(-n) }
        else { entry = entry.hasPrefix("-") ? String(entry.dropFirst()) : "-" + entry }
    }

    private mutating func percent(_ eval: ([Term]) throws -> Outcome) throws {
        if phase == .result { moveResultIntoEntry() }
        guard phase == .entering, let n = entryNumber else { return }
        var p = n / 100
        if relativePercent, case .value(let left) = try eval(Array(terms.dropLast())) { p = left * n / 100 }
        computed = p; entry = format(p)
    }
}

// MARK: - Session: one serial queue per window; closing it cancels everything still queued

@MainActor final class Session: ObservableObject {
    /// Announced in full; shown as the short line (proposed fixture wording).
    static let failureText = "Couldn’t calculate. Check the connection and try again."
    static let noticeText = "Connection failed. Try again."
    @Published private(set) var state: CalcState
    @Published private(set) var notice: String?
    private var failNext: Bool
    private let latency: Duration
    private var tail: Task<Void, Never>?
    private var noticeTask: Task<Void, Never>?
    private var closed = false
    /// Self-test signals (read-only): an evaluation is inside its latency sleep; the notice timer was cancelled.
    private(set) var sleepingEvaluations = 0
    var isNoticeTaskCancelled: Bool { noticeTask?.isCancelled ?? false }

    init(keys: String = "", failOnce: Bool = false, latencyMS: Int = 0) {
        var s = CalcState()
        for c in keys { if let i = Keys.input(for: c) { try? s.apply(i, eval: evaluate) } }
        state = s; failNext = failOnce; latency = .milliseconds(latencyMS)
    }

    func press(_ input: Input) {
        guard !closed else { return }
        let previous = tail
        tail = Task { await previous?.value; await self.run(input) }
    }

    func whenIdle() async { await tail?.value }

    /// Reload and Close: nothing queued, sleeping or pending may reach the state or a notice afterwards.
    func close() {
        closed = true
        tail?.cancel(); noticeTask?.cancel()
        notice = nil
    }

    private func run(_ input: Input) async {
        guard !closed else { return }
        if latency > .zero && state.needsEvaluation(input) {
            sleepingEvaluations += 1
            try? await Task.sleep(for: latency)
            sleepingEvaluations -= 1
        }
        guard !closed else { return }
        var next = state
        do {
            try next.apply(input, eval: evaluateRemotely)
            state = next
            if notice != nil { noticeTask?.cancel(); notice = nil }   // the next success dismisses the notice
        } catch {
            showNotice()                                               // keep the last value (story 006)
        }
    }

    private func evaluateRemotely(_ t: [Term]) throws -> Outcome {
        if failNext { failNext = false; throw TransientFailure() }
        return evaluate(t)
    }

    private func showNotice() {
        notice = Self.noticeText
        AccessibilityNotification.Announcement(Self.failureText).post()
        noticeTask?.cancel()
        noticeTask = Task {
            try? await Task.sleep(for: .seconds(3))
            if !Task.isCancelled { self.notice = nil }
        }
    }
}

// MARK: - Keys (shipping order, names and test IDs)

enum Role { case digit, function, op }

struct KeyDef {
    let input: Input, role: Role, glyph: String, symbol: String?, name: String, id: String
}

enum Keys {
    static func digit(_ d: Character) -> KeyDef {
        KeyDef(input: .digit(d), role: .digit, glyph: String(d), symbol: nil, name: String(d), id: "calculator-key-digit-\(d)")
    }
    static func op(_ o: Op) -> KeyDef {
        KeyDef(input: .op(o), role: .op, glyph: o.rawValue, symbol: nil, name: o.name, id: "calculator-key-op-\(o.name.lowercased())")
    }
    static let all: [KeyDef] = [
        KeyDef(input: .clear, role: .function, glyph: "AC", symbol: nil, name: "All clear", id: "calculator-key-clear"),
        KeyDef(input: .sign, role: .function, glyph: "±", symbol: nil, name: "Plus or minus", id: "calculator-key-toggleSign"),
        KeyDef(input: .percent, role: .function, glyph: "%", symbol: nil, name: "Percent", id: "calculator-key-percent"),
        op(.div), digit("7"), digit("8"), digit("9"), op(.mul),
        digit("4"), digit("5"), digit("6"), op(.sub), digit("1"), digit("2"), digit("3"), op(.add),
        digit("0"),
        KeyDef(input: .dot, role: .digit, glyph: ".", symbol: nil, name: "Decimal point", id: "calculator-key-dot"),
        KeyDef(input: .backspace, role: .function, glyph: "", symbol: "delete.left", name: "Backspace", id: "calculator-key-backspace"),
        KeyDef(input: .equals, role: .op, glyph: "=", symbol: nil, name: "Equals", id: "calculator-key-equals"),
    ]

    /// Backspace arrives as BS (XCUITest `.delete`), DEL, or UIKit's U+F728 forward delete.
    static let backspaceCharacters: Set<Character> = ["\u{8}", "\u{7F}", "\u{F728}"]

    /// One typed character, as a hardware keyboard sends it (shifted characters included).
    static func input(for c: Character) -> Input? {
        if backspaceCharacters.contains(c) { return .backspace }
        switch c {
        case "0"..."9": return .digit(c)
        case ".", ",": return .dot
        case "+": return .op(.add)
        case "-", "−": return .op(.sub)
        case "*", "x", "X", "×": return .op(.mul)
        case "/", "÷": return .op(.div)
        case "%": return .percent
        case "=", "\r", "\n", "\u{3}": return .equals
        case "n", "N", "_", "±": return .sign
        case "\u{1B}": return .allClear
        default: return nil
        }
    }
}

// MARK: - Look: shipping tokens (src/style.css, src/ios.css)

struct RGB {
    let r, g, b: Double
    init(_ hex: Int) { r = Double(hex >> 16 & 255) / 255; g = Double(hex >> 8 & 255) / 255; b = Double(hex & 255) / 255 }
    var color: Color { Color(red: r, green: g, blue: b) }
    var luminance: Double {
        func lin(_ c: Double) -> Double { c <= 0.03928 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4) }
        return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
    }
    func contrast(_ o: RGB) -> Double { (max(luminance, o.luminance) + 0.05) / (min(luminance, o.luminance) + 0.05) }
}

struct Palette {
    let dark: Bool
    var page: RGB { RGB(dark ? 0x000000 : 0xffffff) }
    var caption: RGB { RGB(dark ? 0xb2b4b8 : 0x64646b) }
    var error: RGB { RGB(dark ? 0xff6961 : 0xd70015) }
    var blue: RGB { RGB(dark ? 0x409cff : 0x0066cc) }
    let pendingFill = RGB(0xffffff), pendingPressed = RGB(0xcccccc), pendingInk = RGB(0x0066cc)
    func fill(_ r: Role) -> RGB {
        switch r {
        case .digit: RGB(dark ? 0x1c1c1e : 0xf2f2f7)
        case .function: RGB(dark ? 0x3a3a3c : 0xd1d1d6)
        case .op: blue
        }
    }
    func pressed(_ r: Role) -> RGB {
        switch r {
        case .digit: RGB(dark ? 0x161618 : 0xc2c2c6)
        case .function: RGB(dark ? 0x2e2e30 : 0xa7a7ab)
        case .op: RGB(dark ? 0x1786ff : 0x0052a3)
        }
    }
    func ink(_ r: Role) -> RGB { r == .op ? RGB(dark ? 0x111111 : 0xffffff) : RGB(dark ? 0xffffff : 0x111111) }
}

// MARK: - Layout
// The views use safe-area content bounds. Model checks supply synthetic sizes without device insets.
// The formula is shared. See design 007 for measured targets.

struct Metrics {
    var side: Bool, pad, gap, inset, titleH, displayH, keyW, keyH, keypadW, keypadH: Double
    var minKey: Double { min(keyW, keyH) }
    /// The panel's corners follow the key arcs: key radius plus the panel's inset.
    var panelRadius: Double { minKey / 2 + inset }
}

enum Layout {
    /// Proposed centring cap for the keypad panel (shipping draws about 450 pt; see design 005).
    static let cap = 520.0, sideCap = 980.0, displayMin = 64.0, barH = 52.0

    static func metrics(_ w: Double, _ h: Double, title: Bool) -> Metrics {
        let short = h <= 480 || w <= 380
        let pad = short ? 12.0 : 20.0, gap = short ? 8.0 : 12.0, inset = short ? 5.0 : 8.0
        let titleH = title ? (h > 560 ? 40.0 : 26.0) : 0
        let titleRow = titleH > 0 ? titleH + gap : 0
        let usableW = min(w - 2 * pad, cap)
        let keyW = (usableW - 2 * inset - 3 * gap) / 4
        let room = h - 2 * pad - titleRow - displayMin - gap
        let keyH = min(keyW, (room - 2 * inset - 4 * gap) / 5)
        if keyH >= 44 || w < h * 1.2 {
            let keypadH = 5 * keyH + 4 * gap + 2 * inset
            return Metrics(side: false, pad: pad, gap: gap, inset: inset, titleH: titleH,
                           displayH: h - 2 * pad - titleRow - gap - keypadH,
                           keyW: keyW, keyH: keyH, keypadW: usableW, keypadH: keypadH)
        }
        // Short landscape: title and display leading, the same 4 × 5 keypad trailing; no key changes position.
        let keypadW = min(min(w - 2 * pad, sideCap) * 0.58, cap)
        return Metrics(side: true, pad: pad, gap: gap, inset: inset, titleH: titleH, displayH: h - 2 * pad,
                       keyW: (keypadW - 2 * inset - 3 * gap) / 4, keyH: (h - 2 * pad - 2 * inset - 4 * gap) / 5,
                       keypadW: keypadW, keypadH: h - 2 * pad)
    }
}

extension DynamicTypeSize {
    var glyphFactor: Double {
        switch self {
        case .xSmall, .small, .medium, .large: 1
        case .xLarge: 1.06
        case .xxLarge: 1.12
        case .xxxLarge: 1.18
        default: 1.3
        }
    }
}

// MARK: - Flat key inside the panel: shipping fills, pressed, pending, focus, Increase Contrast rim

struct KeyStyle: ButtonStyle {
    let role: Role, pending: Bool, ring: Bool, rim: Bool, glyph: Double, palette: Palette, motion: Bool

    func makeBody(configuration: Configuration) -> some View {
        let shape = Capsule(style: .continuous)
        let fill = pending ? (configuration.isPressed ? palette.pendingPressed : palette.pendingFill)
                           : (configuration.isPressed ? palette.pressed(role) : palette.fill(role))
        return configuration.label
            .font(.system(size: glyph, weight: role == .op ? .semibold : .medium))
            .foregroundStyle((pending ? palette.pendingInk : palette.ink(role)).color)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(shape.fill(fill.color))
            .overlay { if pending { shape.strokeBorder(palette.blue.color, lineWidth: 3) } }
            .overlay { if rim && !pending { shape.strokeBorder(palette.ink(role).color.opacity(0.6), lineWidth: 1) } }
            .overlay {
                if ring {   // two-tone focus ring, white outside, black inside: reads on every key and on the panel
                    ZStack { shape.strokeBorder(.white, lineWidth: 4); shape.inset(by: 2).strokeBorder(.black, lineWidth: 2) }
                }
            }
            .contentShape(Rectangle())   // the whole rectangular cell is the target, corners included
            .animation(motion ? .snappy(duration: 0.15) : nil, value: pending)
    }
}

// MARK: - Calculator screen

struct CalculatorScreen: View {
    @ObservedObject var session: Session
    let showsTitle: Bool
    let keysEnabled: Bool
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Environment(\.colorSchemeContrast) private var contrast
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.scenePhase) private var scenePhase
    @State private var focusIndex = 0
    @State private var showRing = false

    private var palette: Palette { Palette(dark: scheme == .dark) }
    private var state: CalcState { session.state }
    private var glass: Bool { !reduceTransparency && contrast != .increased && !flag("--opaque") }

    var body: some View {
        GeometryReader { geo in
            let m = Layout.metrics(geo.size.width, geo.size.height, title: showsTitle)
            Group {
                if m.side {
                    HStack(alignment: .bottom, spacing: 2 * m.gap) {
                        VStack(spacing: m.gap) {
                            if m.titleH > 0 { title(m) }
                            display(m).frame(maxHeight: .infinity)
                        }
                        keypad(m)
                    }
                    .frame(maxWidth: Layout.sideCap)
                } else {
                    VStack(spacing: m.gap) {
                        if m.titleH > 0 { title(m) }
                        display(m).frame(height: m.displayH)
                        keypad(m)
                    }
                    .frame(width: m.keypadW)
                }
            }
            .padding(m.pad)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .background(palette.page.color.ignoresSafeArea())
        .background(KeyCapture(enabled: keysEnabled && scenePhase == .active, onKey: handle).frame(width: 0, height: 0))
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("calculator")
        .onChange(of: state.phase) { _, phase in
            if phase != .entering { AccessibilityNotification.Announcement(state.display).post() }
        }
    }

    /// The window title, with a ceiling so the largest text sizes keep the keypad whole.
    private func title(_ m: Metrics) -> some View {
        Text("Calculator")
            .font(m.titleH > 30 ? .title2.weight(.semibold) : .headline)
            .dynamicTypeSize(...DynamicTypeSize.xxLarge)
            .lineLimit(1).minimumScaleFactor(0.8)
            .frame(maxWidth: .infinity, minHeight: m.titleH, maxHeight: m.titleH, alignment: .leading)
            .accessibilityAddTraits(.isHeader)
            .accessibilityIdentifier("calculator-title")
    }

    /// Opaque, on the page. The result never truncates: it shrinks to its line (decision 003).
    private func display(_ m: Metrics) -> some View {
        let roomy = m.side || m.displayH >= 120
        return VStack(alignment: .trailing, spacing: 2) {
            Spacer(minLength: 0)
            if let notice = session.notice { noticeLine(notice) }
            Text(state.caption.isEmpty ? " " : state.caption)
                .font(roomy ? .title3 : .body)   // short displays leave the result about 20 pt with a notice
                .dynamicTypeSize(...(roomy ? DynamicTypeSize.accessibility1 : .large))
                .foregroundStyle(palette.caption.color)
                .lineLimit(1).minimumScaleFactor(0.6).truncationMode(.head)
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityLabel("Calculation").accessibilityValue(state.caption)
                .accessibilityIdentifier("calculator-caption")
            Text(state.display)
                .font(.system(size: 84, weight: state.phase == .error ? .regular : .light))
                .foregroundStyle(state.phase == .error ? palette.error.color : Color.primary)
                .lineLimit(1).minimumScaleFactor(0.2).allowsTightening(true)
                // takes what the notice and the working leave, and shrinks to it (never truncates)
                .frame(maxWidth: .infinity, maxHeight: roomy ? 100 : .infinity, alignment: .bottomTrailing)
                .accessibilityLabel(state.phase == .error ? "Error" : "Result").accessibilityValue(state.display)
                .accessibilityAddTraits(.updatesFrequently)
                .accessibilityIdentifier("calculator-result")
        }
        .frame(maxWidth: .infinity, alignment: .trailing)
        .animation(reduceMotion ? nil : .easeOut(duration: 0.2), value: session.notice)
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("calculator-display")
    }

    /// The single Liquid Glass surface: snug around the keys, corners concentric with the key arcs.
    private func keypad(_ m: Metrics) -> some View {
        let glyph = min(min(34, max(24, m.minKey * 0.42)) * typeSize.glyphFactor, m.minKey * 0.62)
        let panel = RoundedRectangle(cornerRadius: m.panelRadius, style: .continuous)
        return Grid(horizontalSpacing: m.gap, verticalSpacing: m.gap) {
            ForEach(0..<5, id: \.self) { row in
                GridRow { ForEach(0..<4, id: \.self) { col in key(row * 4 + col, m: m, glyph: glyph) } }
            }
        }
        .padding(m.inset)
        .modifier(PanelSurface(glass: glass, shape: panel))
        .frame(width: m.keypadW, height: m.keypadH)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Keypad")
        .accessibilityIdentifier("calculator-keypad")
    }

    private func key(_ i: Int, m: Metrics, glyph: Double) -> some View {
        let def = Keys.all[i]
        let isClear = def.input == .clear
        let glyphText = isClear ? (state.isEntryClear ? "C" : "AC") : def.glyph
        let name = isClear ? (state.isEntryClear ? "Clear entry" : "All clear") : def.name
        let pending: Bool = { if case .op(let o) = def.input { return state.pendingOp == o } else { return false } }()
        return Button { session.press(def.input) } label: {
            if let symbol = def.symbol { Image(systemName: symbol) } else { Text(glyphText) }
        }
        .buttonStyle(KeyStyle(role: def.role, pending: pending, ring: showRing && keysEnabled && focusIndex == i,
                              rim: contrast == .increased, glyph: glyph, palette: palette, motion: !reduceMotion))
        .frame(width: m.keyW, height: m.keyH)
        .contentShape(Rectangle())
        .accessibilityLabel(name)
        .accessibilityInputLabels([Text(name), Text(glyphText)])
        .accessibilityAddTraits(pending ? .isSelected : [])
        .accessibilityIdentifier(def.id)
    }

    /// One short line in the display stack, above the working: it overlaps nothing; the result shrinks to make room.
    private func noticeLine(_ text: String) -> some View {
        Label(text, systemImage: "exclamationmark.triangle")
            .font(.footnote.weight(.medium))
            .dynamicTypeSize(...DynamicTypeSize.large)
            .foregroundStyle(palette.caption.color)
            .lineLimit(1).minimumScaleFactor(0.8)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityElement(children: .combine)
            .accessibilityLabel(Session.failureText)
            .accessibilityIdentifier("calculator-network-error")
            .transition(reduceMotion ? .identity : .opacity)
    }

    /// A hardware key, already mapped by KeyCapture. Tab / Shift-Tab move the ring, Space presses the ringed key.
    /// Returns false to let the press continue up the responder chain.
    private func handle(_ action: KeyAction) -> Bool {
        switch action {
        case .focus(let backward):
            // The first Tab rings AC, the first Shift-Tab rings =; then one key at a time in reading order, wrapping.
            if showRing { focusIndex = (focusIndex + (backward ? 19 : 1)) % 20 } else { focusIndex = backward ? 19 : 0 }
            showRing = true
        case .activate:
            guard showRing else { return false }
            session.press(Keys.all[focusIndex].input)
        case .input(let input):
            session.press(input)
        }
        return true
    }
}

// MARK: - Hardware keyboard through UIKit (SwiftUI onKeyPress missed Return, Backspace, Escape and shifted keys)

enum KeyAction: Equatable { case input(Input), focus(backward: Bool), activate }

enum KeyMap {
    /// Shift held but the simulator reports the base character: normalise the US-layout operators.
    static let shiftedBase: [String: String] = ["5": "%", "8": "*", "=": "+"]

    /// Pure, so the self-test can check it without a UIKey.
    static func action(code: UIKeyboardHIDUsage, characters: String, base: String,
                       modifiers: UIKeyModifierFlags) -> KeyAction? {
        if !modifiers.isDisjoint(with: [.command, .control, .alternate]) { return nil }   // shortcuts pass through
        switch code {
        case .keyboardReturnOrEnter, .keypadEnter: return .input(.equals)
        case .keyboardDeleteOrBackspace, .keyboardDeleteForward: return .input(.backspace)
        case .keyboardEscape: return .input(.allClear)
        case .keyboardTab: return .focus(backward: modifiers.contains(.shift))
        case .keyboardSpacebar: return .activate
        default: break
        }
        var typed = characters
        if modifiers.contains(.shift), let shifted = shiftedBase[base], typed.isEmpty || typed == base { typed = shifted }
        guard typed.count == 1, let c = typed.first, let input = Keys.input(for: c) else { return nil }
        return .input(input)
    }
}

/// A zero-size first responder. It takes hardware presses only while enabled (calculator shown, menu closed,
/// scene active); everything it does not map goes to the next responder.
struct KeyCapture: UIViewRepresentable {
    let enabled: Bool
    let onKey: (KeyAction) -> Bool

    func makeUIView(context: Context) -> KeyCaptureView { KeyCaptureView() }
    func updateUIView(_ view: KeyCaptureView, context: Context) {
        view.onKey = onKey
        view.enabled = enabled
    }
}

final class KeyCaptureView: UIView {
    var onKey: (KeyAction) -> Bool = { _ in false }
    var enabled = false { didSet { claim() } }
    private var handled = Set<UIPress>()

    override init(frame: CGRect) {
        super.init(frame: frame)
        isAccessibilityElement = false
        accessibilityElementsHidden = true
    }
    required init?(coder: NSCoder) { fatalError() }

    override var canBecomeFirstResponder: Bool { enabled }
    override func didMoveToWindow() { super.didMoveToWindow(); claim() }

    /// Reclaim after rotation, a popover or a return from Home; give up while disabled.
    private func claim() {
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            if self.enabled && self.window != nil { if !self.isFirstResponder { self.becomeFirstResponder() } }
            else if self.isFirstResponder { self.resignFirstResponder() }
        }
    }

    override func pressesBegan(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
        var rest = Set<UIPress>()
        for press in presses {
            if enabled, let key = press.key,
               let action = KeyMap.action(code: key.keyCode, characters: key.characters,
                                          base: key.charactersIgnoringModifiers, modifiers: key.modifierFlags),
               onKey(action) {
                handled.insert(press)
            } else {
                rest.insert(press)
            }
        }
        if !rest.isEmpty { super.pressesBegan(rest, with: event) }
    }
    override func pressesChanged(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
        let rest = presses.subtracting(handled)
        if !rest.isEmpty { super.pressesChanged(rest, with: event) }
    }
    override func pressesEnded(_ presses: Set<UIPress>, with event: UIPressesEvent?) { finish(presses, event, cancelled: false) }
    override func pressesCancelled(_ presses: Set<UIPress>, with event: UIPressesEvent?) { finish(presses, event, cancelled: true) }
    private func finish(_ presses: Set<UIPress>, _ event: UIPressesEvent?, cancelled: Bool) {
        let rest = presses.subtracting(handled)
        handled.subtract(presses)
        if rest.isEmpty { return }
        if cancelled { super.pressesCancelled(rest, with: event) } else { super.pressesEnded(rest, with: event) }
    }
}

struct PanelSurface<S: Shape>: ViewModifier {
    let glass: Bool, shape: S
    @ViewBuilder func body(content: Content) -> some View {
        if glass { content.glassEffect(.regular, in: shape) }
        else { content }   // fallback: the shipping keypad, flat keys straight on the opaque page
    }
}

// MARK: - Host frame fixture (NeoCloud Apps main 040e263): models the shared top bar, not the full launcher

@MainActor final class Host: ObservableObject {
    @Published private(set) var session: Session
    init() {
        session = Session(keys: argument("--keys") ?? "", failOnce: flag("--fail-once"),
                          latencyMS: Int(argument("--latency") ?? "") ?? 0)
    }
    /// Reload and Close: a new Session; the old one is closed so none of its work can leak.
    func fresh() {
        session.close()
        session = Session(latencyMS: Int(argument("--latency") ?? "") ?? 0)
    }
}

struct RootView: View {
    @StateObject private var host = Host()
    @State private var atHome = false
    @State private var menuOpen = false
    @State private var generation = 0   // reopen and reload restart the window glyph's fade
    @Environment(\.colorScheme) private var scheme
    private let installed = flag("--installed"), narrow = flag("--narrow")

    var body: some View {
        if narrow {
            ZStack {
                Color(uiColor: .secondarySystemBackground).ignoresSafeArea()
                content
                    .frame(width: 360, height: 420)
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).strokeBorder(.separator))
                    .accessibilityIdentifier("calculator-narrow")
            }
        } else {
            content
        }
    }

    @ViewBuilder private var content: some View {
        if installed {
            GeometryReader { geo in
                // Phone: narrower than 700 pt. Title in the bar unless a phone is tall enough for its own title row.
                let phonePortrait = geo.size.width < 700 && geo.size.height >= 500
                VStack(spacing: 0) {
                    FrameBar(titleInBar: !phonePortrait, menuOpen: $menuOpen, atHome: atHome, generation: generation,
                             home: { atHome = true },
                             reload: { host.fresh(); atHome = false; generation += 1 },
                             close: { host.fresh(); atHome = true })
                    if atHome { home } else {
                        CalculatorScreen(session: host.session, showsTitle: phonePortrait, keysEnabled: !menuOpen)
                            .id(ObjectIdentifier(host.session))
                    }
                }
            }
            .background(Palette(dark: scheme == .dark).page.color.ignoresSafeArea())
            .accessibilityElement(children: .contain)
            .accessibilityIdentifier("nc-frame")
        } else {
            CalculatorScreen(session: host.session, showsTitle: true, keysEnabled: true)
        }
    }

    private var home: some View {
        Button { atHome = false; generation += 1 } label: {
            VStack(spacing: 6) {
                Image(systemName: "plus.forwardslash.minus").font(.title).foregroundStyle(.white)
                    .frame(width: 64, height: 64)
                    .background(RGB(0xb85000).color, in: RoundedRectangle(cornerRadius: 15, style: .continuous))
                Text("Calculator").font(.caption).foregroundStyle(.primary)
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Calculator")
        .accessibilityIdentifier("nc-home-calculator")
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("nc-home")
    }
}

/// The shared top bar: a flat, centred 56 × 44 window button; the title leading when it lives in the bar.
struct FrameBar: View {
    let titleInBar: Bool
    @Binding var menuOpen: Bool
    let atHome: Bool
    let generation: Int
    let home: () -> Void, reload: () -> Void, close: () -> Void
    /// Pending host decision: the faded glyph's opacity (proposed 60 %, which keeps the dots visible).
    static let fadedOpacity = 0.6
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @AccessibilityFocusState private var voiceOverOnMenu: Bool
    @State private var faded = false

    var body: some View {
        ZStack {
            HStack {
                if titleInBar && !atHome {
                    Text("Calculator").font(.headline)
                        .dynamicTypeSize(...DynamicTypeSize.xxLarge).lineLimit(1)
                        .accessibilityAddTraits(.isHeader).accessibilityIdentifier("calculator-title")
                }
                Spacer(minLength: 0)
            }
            .padding(.trailing, 64)   // the title never runs under the centred button
            if !atHome { menuButton }   // hidden at Home: Reload or Close there could lose a kept draft
        }
        .padding(.horizontal, 12)
        .frame(height: Layout.barH)
        .task(id: generation) {       // restarts on reopen and reload
            faded = false
            try? await Task.sleep(for: .seconds(2))
            guard !Task.isCancelled else { return }
            withAnimation(reduceMotion ? nil : .easeOut(duration: 0.6)) { faded = true }
        }
    }

    private var menuButton: some View {
        Button { menuOpen = true } label: {
            Image(systemName: "ellipsis")
                .font(.body.weight(.semibold))
                .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
                // Only the glyph fades, never to 0: the 56 × 44 target and its VoiceOver element stay.
                .opacity(faded && !menuOpen && !voiceOverOnMenu ? Self.fadedOpacity : 1)
                .frame(width: 56, height: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(.primary)
        .accessibilityLabel("Window menu")
        .accessibilityIdentifier("nc-frame-menu")
        .accessibilityFocused($voiceOverOnMenu)
        .popover(isPresented: $menuOpen, arrowEdge: .top) {
            VStack(spacing: 0) {
                row("Home Screen", "house", "nc-frame-home", action: home)
                Divider()
                row("Reload", "arrow.clockwise", "nc-frame-reload", action: reload)
                Divider()
                row("Close", "xmark", "nc-frame-close", role: .destructive, action: close)
            }
            .frame(minWidth: 220)
            .presentationCompactAdaptation(.popover)   // a popover on phones too, not a sheet
        }
    }

    private func row(_ title: String, _ symbol: String, _ id: String, role: ButtonRole? = nil,
                     action: @escaping () -> Void) -> some View {
        Button(role: role) { menuOpen = false; action() } label: {
            Label(title, systemImage: symbol)
                .frame(maxWidth: .infinity, minHeight: 48, alignment: .leading)   // 48, so rounding never drops a row below 44
                .padding(.horizontal, 16)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(role == .destructive ? Color.red : Color.primary)
        .accessibilityIdentifier(id)
    }
}

func argument(_ name: String) -> String? {
    let a = CommandLine.arguments
    guard let i = a.firstIndex(of: name), i + 1 < a.count else { return nil }
    return a[i + 1]
}
func flag(_ name: String) -> Bool { CommandLine.arguments.contains(name) }

// MARK: - Self-test (model, layout and token checks only; not interaction evidence)

@MainActor func selfTest() -> Bool {
    final class Report { var passed = 0, failed = 0 }
    let report = Report()
    func check(_ name: String, _ ok: Bool, _ got: @autoclosure () -> String = "") {
        print((ok ? "PASS" : "FAIL") + " | " + name + (ok ? "" : " | got " + got()))
        if ok { report.passed += 1 } else { report.failed += 1 }
    }
    func run(_ keys: String) -> CalcState { Session(keys: keys).state }
    func drain(_ s: Session) {
        final class Box { var done = false }
        let box = Box()
        Task { await s.whenIdle(); box.done = true }
        while !box.done { RunLoop.main.run(until: Date().addingTimeInterval(0.01)) }
    }

    var s = run("144/12+3=")
    check("approved card: 144 ÷ 12 + 3 = 15", s.display == "15", s.display)
    check("shipping: the working has no '=' after a result", s.caption == "144 ÷ 12 + 3", s.caption)
    s = run("12.6\u{8}5")
    check("keyboard Backspace (BS) corrects 12.6 to 12.5", s.display == "12.5", s.display)
    s = run("12.6\u{7F}5")
    check("keyboard Backspace (DEL) corrects 12.6 to 12.5", s.display == "12.5", s.display)
    check("U+F728 is Backspace, Escape is All clear", Keys.input(for: "\u{F728}") == .backspace && Keys.input(for: "\u{1B}") == .allClear)
    func key(_ code: UIKeyboardHIDUsage, _ chars: String, _ base: String, _ mods: UIKeyModifierFlags = []) -> KeyAction? {
        KeyMap.action(code: code, characters: chars, base: base, modifiers: mods)
    }
    check("UIKit: Backspace key code", key(.keyboardDeleteOrBackspace, "\u{8}", "\u{8}") == .input(.backspace))
    check("UIKit: forward delete key code", key(.keyboardDeleteForward, "\u{F728}", "\u{F728}") == .input(.backspace))
    check("UIKit: Return and keypad Enter", key(.keyboardReturnOrEnter, "\r", "\r") == .input(.equals)
          && key(.keypadEnter, "\u{3}", "\u{3}") == .input(.equals))
    check("UIKit: Escape is All clear", key(.keyboardEscape, "\u{1B}", "\u{1B}") == .input(.allClear))
    check("UIKit: Tab and Shift-Tab", key(.keyboardTab, "\t", "\t") == .focus(backward: false)
          && key(.keyboardTab, "\t", "\t", .shift) == .focus(backward: true))
    check("UIKit: Space presses the ringed key", key(.keyboardSpacebar, " ", " ") == .activate)
    check("UIKit: Shift-5/8/= reported as base give % × +",
          key(.keyboard5, "5", "5", .shift) == .input(.percent) && key(.keyboard8, "8", "8", .shift) == .input(.op(.mul))
          && key(.keyboardEqualSign, "=", "=", .shift) == .input(.op(.add)))
    check("UIKit: correctly shifted characters are kept", key(.keyboard8, "*", "8", .shift) == .input(.op(.mul)))
    check("UIKit: unshifted 5 and = stay a digit and equals",
          key(.keyboard5, "5", "5") == .input(.digit("5")) && key(.keyboardEqualSign, "=", "=") == .input(.equals))
    check("UIKit: Command shortcuts pass through", key(.keyboardR, "r", "r", .command) == nil
          && key(.keyboardDeleteOrBackspace, "\u{8}", "\u{8}", .command) == nil)
    check("UIKit: unmapped letters pass through", key(.keyboardQ, "q", "q") == nil)

    s = run("12.6\u{8}5n")
    check("scenario: sign gives -12.5", s.display == "-12.5", s.display)
    s = run("12.6\u{8}5n%")
    check("scenario: % gives -0.125", s.display == "-0.125", s.display)
    s = run("12.6\u{8}5n%=")
    check("scenario: = gives -0.125", s.display == "-0.125", s.display)
    s = run("12.6\u{8}5n%=*4=")
    check("scenario: × 4 = continues from the result: -0.5", s.display == "-0.5" && s.caption == "-0.125 × 4", s.caption)
    s = run("12.6\u{8}5n%=*4=/0=")
    check("scenario: ÷ 0 = explains the failure", s.display == "Can’t divide by zero" && s.caption == "-0.5 ÷ 0", s.display)
    s = run("12.6\u{8}5n%=*4=/0=7*6=")
    check("scenario: 7 × 6 = 42 recovers", s.display == "42" && s.caption == "7 × 6", s.display)
    s = run("2+3*4=+")
    check("story 002: an operator continues from the result", s.caption == "14 +", s.caption)
    s = run("2+3"); try? s.apply(.clear, eval: evaluate)
    check("story 003: C clears the entry, keeps 2 +", s.entry.isEmpty && s.caption == "2 +", s.caption)
    try? s.apply(.clear, eval: evaluate)
    check("story 003: AC resets", s.display == "0" && s.caption.isEmpty, s.display)
    s = run("200+10%")
    check("relative percent: 200 + 10% shows 20", s.display == "20", s.display)
    s = run("200+10%=")
    check("relative percent: and = gives 220", s.display == "220", s.display)
    s = run("200*10%")
    check("percent after × converts: 0.1", s.display == "0.1", s.display)
    s = run("-5+3=")
    check("leading minus: -5 + 3 = -2", s.display == "-2", s.display)
    s = run("-0.5*-")
    check("a second operator replaces the first", s.caption == "-0.5 −", s.caption)
    s = run("3-5=-4=")
    check("negative results chain: -2 − 4 = -6", s.display == "-6", s.display)
    s = run("7+=")
    check("a trailing operator is dropped: 7 + = 7", s.display == "7" && s.caption == "7", s.caption)
    s = run("8/0=+")
    check("story 006: an operator after an error is ignored", s.phase == .error)
    s = run("0.1+0.2=")
    check("decision 001: 0.1 + 0.2 = 0.3", s.display == "0.3", s.display)
    s = run("1/3=")
    check("12 significant digits: 1 ÷ 3", s.display == "0.333333333333", s.display)
    s = run(String(repeating: "9", count: 13))
    check("entry is capped at 12 digits", s.entry.count == 12, s.entry)

    let failing = Session(keys: "2+3", failOnce: true)
    let before = failing.state
    failing.press(.equals); drain(failing)
    check("--fail-once: the failed evaluation keeps the state", failing.state == before, failing.state.display)
    check("--fail-once: a notice is shown", failing.notice == Session.noticeText)
    failing.press(.equals); drain(failing)
    check("--fail-once: the next = recovers with 5", failing.state.display == "5", failing.state.display)
    check("--fail-once: success dismisses the notice", failing.notice == nil)
    let pct = Session(keys: "200+10", failOnce: true)
    pct.press(.percent); drain(pct)
    check("--fail-once: a failed relative % keeps the entry 10", pct.state.display == "10", pct.state.display)

    let slow = Session(latencyMS: 60)
    for c in "1+2=*3=" { if let i = Keys.input(for: c) { slow.press(i) } }
    drain(slow)
    check("delayed evaluations keep input order: (1 + 2) × 3 = 9", slow.state.display == "9", slow.state.display)
    func spin(until done: () -> Bool, timeout: TimeInterval = 2) -> Bool {
        let end = Date().addingTimeInterval(timeout)
        while !done() && Date() < end { RunLoop.main.run(until: Date().addingTimeInterval(0.005)) }
        return done()
    }
    // Close while an evaluation is asleep: it must not fail, notify or apply when it wakes, nor may the queued digit.
    let closing = Session(keys: "2+3", failOnce: true, latencyMS: 300)
    closing.press(.equals)
    check("close: the evaluation reached its latency sleep before Close",
          spin(until: { closing.sleepingEvaluations == 1 }))
    closing.press(.digit("9"))
    closing.close(); drain(closing)
    check("close: a sleeping evaluation and a queued digit do not reach the state after Close",
          closing.state.display == "3" && closing.state.caption == "2 +", closing.state.display)
    check("close: the sleeping evaluation raises no notice after Close", closing.notice == nil)
    // Close while a notice is showing: it goes at once, its timer task is cancelled, and nothing brings it back.
    let noticed = Session(keys: "2+3", failOnce: true)
    noticed.press(.equals); drain(noticed)
    check("close: a notice is live before Close", noticed.notice == Session.noticeText && !noticed.isNoticeTaskCancelled)
    noticed.close()
    check("close: the live notice is cleared and its task cancelled", noticed.notice == nil && noticed.isNoticeTaskCancelled)
    noticed.press(.equals); drain(noticed)
    check("close: presses after Close are ignored and the notice stays gone",
          noticed.notice == nil && noticed.state.display == "3", noticed.state.display)

    let bar = Layout.barH
    for (name, w, h, title) in [("standalone 360x420", 360.0, 420.0, true), ("installed 360x420", 360.0, 420.0 - bar, false),
                                ("standalone 320x568", 320.0, 568.0, true), ("installed 402x874", 402.0, 874.0 - bar, true),
                                ("standalone short landscape 874x360", 874.0, 360.0, true),
                                ("installed landscape 874x402", 874.0, 402.0 - bar, false),
                                ("long landscape 852x393", 852.0, 393.0, true), ("700x420", 700.0, 420.0, true),
                                ("iPad mini 744x1133", 744.0, 1133.0 - bar, false), ("iPad 13 1032x1376", 1032.0, 1376.0, true),
                                ("desktop 1280x900", 1280.0, 900.0 - bar, false), ("iPad landscape 1376x1032", 1376.0, 1032.0, true)] {
        let m = Layout.metrics(w, h, title: title)
        check("layout \(name): key cells \(Int(m.keyW))x\(Int(m.keyH)) pt, at least 44", m.minKey >= 44)
        check("layout \(name): panel within \(Int(Layout.cap)) pt and the window", m.keypadW <= Layout.cap && m.keypadW <= w, "\(m.keypadW)")
        check("layout \(name): display at least \(Int(Layout.displayMin)) pt", m.displayH >= Layout.displayMin - 0.01, "\(m.displayH)")
        check("layout \(name): title row kept", !title || m.titleH > 0)
    }

    for dark in [false, true] {
        let p = Palette(dark: dark), mode = dark ? "dark" : "light"
        for (name, role) in [("digit", Role.digit), ("function", .function), ("operator", .op)] {
            check("contrast \(mode) \(name) glyph on its flat fill", p.ink(role).contrast(p.fill(role)) >= 4.5)
            check("contrast \(mode) pressed \(name) glyph", p.ink(role).contrast(p.pressed(role)) >= 4.5)
        }
        check("contrast \(mode) pending glyph", p.pendingInk.contrast(p.pendingFill) >= 4.5)
        check("contrast \(mode) caption on the opaque page", p.caption.contrast(p.page) >= 4.5)
        check("contrast \(mode) error on the opaque page", p.error.contrast(p.page) >= 4.5)
        check("contrast \(mode) pending ring on the page", p.blue.contrast(p.page) >= 3)
        for (name, role) in [("digit", Role.digit), ("function", .function)] {
            print("INFO | \(mode) \(name) key edge against the page \(String(format: "%.1f", p.fill(role).contrast(p.page))):1 (3:1 is the non-text minimum; the glass panel is not measured here)")
        }
    }

    print(report.failed == 0 ? "ALL PASS (\(report.passed) checks)" : "\(report.failed) FAILED, \(report.passed) passed")
    return report.failed == 0
}

@main
struct CalculatorGlassApp: App {
    init() {
        if flag("--selftest") { exit(selfTest() ? 0 : 1) }
    }
    var body: some Scene {
        WindowGroup("Calculator") { RootView() }   // each window owns its own Host and Session
    }
}
