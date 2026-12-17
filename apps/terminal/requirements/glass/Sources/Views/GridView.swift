import SwiftUI
import UIKit

/// Measured cell size for the system monospaced face, following Dynamic Type.
struct CellMetrics: Equatable {
    let font: UIFont
    let boldFont: UIFont
    let cell: CGFloat
    let line: CGFloat
    let inset: CGFloat

    init(wide: Bool, typeSize: DynamicTypeSize) {
        let base: CGFloat = wide ? 17 : 13   // the card's sizes (design 005)
        let traits = UITraitCollection(preferredContentSizeCategory: UIContentSizeCategory(typeSize))
        let size = min(UIFontMetrics(forTextStyle: .body).scaledValue(for: base, compatibleWith: traits), base * 2.4)
        font = .monospacedSystemFont(ofSize: size, weight: .regular)
        boldFont = .monospacedSystemFont(ofSize: size, weight: .semibold)
        cell = ("M" as NSString).size(withAttributes: [.font: font]).width
        line = ceil(font.lineHeight * 1.3)
        inset = wide ? 12 : 8
    }
}

struct GridView: View {
    @ObservedObject var model: TerminalModel
    let wide: Bool
    let focusTick: Int
    let scrollToTop: Int
    /// Test probes exist only with -TSFastClock, so VoiceOver never meets them in captures or use.
    let showProbes: Bool
    let commands: KeyCatcher.Commands
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var userScrolling = false
    @State private var localTick = 0
    @Environment(\.studyReduced) private var reduced
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    static let bottom = "terminal.bottom"

    // Explicit because private @State makes the memberwise initializer private.
    init(model: TerminalModel, wide: Bool, focusTick: Int, scrollToTop: Int, showProbes: Bool, commands: KeyCatcher.Commands) {
        self.model = model; self.wide = wide; self.focusTick = focusTick
        self.scrollToTop = scrollToTop; self.showProbes = showProbes; self.commands = commands
    }

    private func atBottom(_ g: ScrollGeometry, _ line: CGFloat) -> Bool {
        g.visibleRect.maxY >= g.contentSize.height - line
    }

    private func follow(bottom: Bool) {
        if bottom { model.jumpToLatest() } else { model.scrolledBack() }
    }

    var body: some View {
        let m = CellMetrics(wide: wide, typeSize: typeSize)
        GeometryReader { geo in
            let size = GridSize.fit(width: geo.size.width, height: geo.size.height,
                                    cell: m.cell, line: m.line, inset: m.inset)
            let rows = buildRows(cols: size.cols)
            ScrollViewReader { proxy in
                ScrollView(.vertical) {
                    LazyVStack(alignment: .leading, spacing: 0) {
                        ForEach(Array(rows.enumerated()), id: \.offset) { i, row in
                            let prompt = model.phase.isLive && i == rows.count - 1
                            RowView(row: row, metrics: m, selected: model.selection == row.source && row.source < model.lines.count)
                                .id(i)
                                .accessibilityIdentifier(prompt ? "terminal.prompt" : "terminal.row.\(i)")
                                .onLongPressGesture(minimumDuration: 0.4) { select(row) }
                        }
                        // A fixed anchor under the last row: following always scrolls to it, whatever the row count.
                        Color.clear.frame(height: 1).id(Self.bottom)
                    }
                    .padding(m.inset)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .scrollIndicators(.visible)
                .defaultScrollAnchor(.bottom, for: .initialOffset)
                // Only a person's scroll changes following. The decision is made from the geometry while they
                // drag and again when the scroll comes to rest, so a fling that ends away from the bottom counts.
                .onScrollPhaseChange { _, new, context in
                    let person = new == .interacting || new == .decelerating
                    if userScrolling || person { follow(bottom: atBottom(context.geometry, m.line)) }
                    userScrolling = person
                }
                .onScrollGeometryChange(for: Bool.self) { g in atBottom(g, m.line) } action: { _, bottom in
                    if userScrolling { follow(bottom: bottom) }
                }
                .onChange(of: rows.count) { _, _ in if model.following { proxy.scrollTo(Self.bottom, anchor: .bottom) } }
                .onChange(of: model.following) { _, following in
                    guard following else { return }
                    if reduced || reduceMotion { proxy.scrollTo(Self.bottom, anchor: .bottom) }
                    else { withAnimation(.snappy) { proxy.scrollTo(Self.bottom, anchor: .bottom) } }
                }
                .onChange(of: scrollToTop) { _, _ in proxy.scrollTo(0, anchor: .top) }
                // Rotation, a window resize or the software keyboard: keep the prompt and cursor in view. Size
                // changes arrive in steps during rotation and keyboard animation, so the anchor is re-applied as they settle.
                .onChange(of: geo.size) { _, _ in
                    guard model.following else { return }
                    proxy.scrollTo(Self.bottom, anchor: .bottom)
                    for delay in [0.0, 0.15, 0.4] {
                        DispatchQueue.main.asyncAfter(deadline: .now() + delay) {
                            if model.following { proxy.scrollTo(Self.bottom, anchor: .bottom) }
                        }
                    }
                }
                .simultaneousGesture(TapGesture().onEnded { localTick += 1 })
                .accessibilityLabel("Terminal")
                .accessibilityIdentifier("terminal.grid")
            }
            .background(Color(hex: Tone.canvas).ignoresSafeArea(edges: .horizontal))
            .background(KeyInput(model: model, live: model.phase.isLive, focusTick: focusTick + localTick, commands: commands))
            .overlay(alignment: .topLeading) { if showProbes { probes(size) } }
            .onAppear { model.resize(size) }
            .onChange(of: size) { _, s in model.resize(s) }
        }
    }

    /// Output rows, then the prompt while a shell is live. Held input is never echoed: it may be a password.
    private func buildRows(cols: Int) -> [Row] {
        var rows: [Row] = []
        for (i, line) in model.lines.enumerated() { rows += Wrap.rows(line, cols: cols, source: i) }
        guard model.phase.isLive else { return rows }
        rows += Wrap.promptRows(prompt: model.prompt, input: model.echo, cols: cols, source: model.lines.count,
                                showCursor: model.phase == .running)
        return rows
    }

    private func select(_ row: Row) {
        guard row.source < model.lines.count else { return }
        model.selection = model.selection == row.source ? nil : row.source
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
    }

    /// Invisible test probes: grid size, bytes delivered and state. They take no space and no touches.
    private func probes(_ size: GridSize) -> some View {
        VStack(spacing: 0) {
            probe("terminal.size", size.description)
            probe("terminal.sent", "\(model.sentBytes)")
            probe("terminal.state", model.phase.name)
            probe("terminal.held", "\(model.held.count)")
        }
        .allowsHitTesting(false)
    }

    private func probe(_ id: String, _ value: String) -> some View {
        Color.clear.frame(width: 1, height: 1)
            .accessibilityElement()
            .accessibilityLabel(id)
            .accessibilityValue(value)
            .accessibilityIdentifier(id)
    }
}

struct RowView: View {
    let row: Row
    let metrics: CellMetrics
    let selected: Bool

    var body: some View {
        Text(attributed)
            .font(Font(metrics.font as CTFont))
            .lineLimit(1)
            .fixedSize(horizontal: true, vertical: false)
            .frame(height: metrics.line, alignment: .leading)
            .background(selected ? Color(hex: Tone.fg.hex) : .clear)
            .accessibilityLabel(row.plain.isEmpty ? "blank" : row.plain)
            .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private var attributed: AttributedString {
        var out = AttributedString()
        var col = 0
        for span in row.spans {
            for ch in span.text {
                var a = AttributedString(String(ch))
                if row.cursorColumn == col {
                    a.foregroundColor = Color(hex: Tone.canvas)
                    a.backgroundColor = Color(hex: Tone.cursor)
                } else {
                    a.foregroundColor = selected ? Color(hex: Tone.canvas) : Color(hex: span.tone.hex)
                }
                if span.bold { a.font = Font(metrics.boldFont as CTFont) }
                out += a
                col += 1
            }
        }
        if let c = row.cursorColumn, c >= col {
            var cur = AttributedString(" ")
            cur.backgroundColor = Color(hex: Tone.cursor)
            out += cur
        }
        return out
    }
}

extension Color {
    init(hex: UInt32) {
        self.init(red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)
    }
}
