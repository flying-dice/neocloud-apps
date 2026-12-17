import XCTest
@testable import TerminalStudy

final class GridTests: XCTestCase {
    func testWrapKeepsColourRunsAndWidth() {
        let line = Line([Span(text: "abcd", tone: .green), Span(text: "efg", tone: .red)])
        let rows = Wrap.rows(line, cols: 3, source: 4)
        XCTAssertEqual(rows.map(\.plain), ["abc", "def", "g"])
        XCTAssertEqual(rows[1].spans.map(\.tone), [.green, .red])
        XCTAssertTrue(rows.allSatisfy { $0.source == 4 && $0.plain.count <= 3 })
    }

    func testEmptyLineIsOneRow() {
        XCTAssertEqual(Wrap.rows(Line(""), cols: 10, source: 0).count, 1)
    }

    func testPromptCursorFollowsInputAndWrapsAtExactFill() {
        let prompt = [Span(text: "$ ", tone: .dim)]
        let a = Wrap.promptRows(prompt: prompt, input: "ls", cols: 10, source: 0, showCursor: true)
        XCTAssertEqual(a.count, 1)
        XCTAssertEqual(a[0].cursorColumn, 4)
        let b = Wrap.promptRows(prompt: prompt, input: "12345678", cols: 10, source: 0, showCursor: true)
        XCTAssertEqual(b.map(\.plain), ["$ 12345678", ""])
        XCTAssertEqual(b.last?.cursorColumn, 0)
        let c = Wrap.promptRows(prompt: prompt, input: "123456789", cols: 10, source: 0, showCursor: true)
        XCTAssertEqual(c.map(\.plain), ["$ 12345678", "9"])
        XCTAssertEqual(c.last?.cursorColumn, 1)
        let hidden = Wrap.promptRows(prompt: prompt, input: "ls", cols: 10, source: 0, showCursor: false)
        XCTAssertNil(hidden[0].cursorColumn)
    }

    func testGridFitClampsToProviderBounds() {
        XCTAssertEqual(GridSize.fit(width: 320, height: 300, cell: 7.8, line: 20, inset: 8),
                       GridSize(cols: 38, rows: 14))
        XCTAssertEqual(GridSize.fit(width: 10, height: 10, cell: 7.8, line: 20, inset: 8), GridSize(cols: 2, rows: 2))
        XCTAssertEqual(GridSize.fit(width: 9000, height: 9000, cell: 7.8, line: 20, inset: 8), GridSize(cols: 500, rows: 200))
    }

    func testMeasuredMetricsGiveAbout38ColumnsAt320() {
        let m = CellMetrics(wide: false, typeSize: .large)
        let s = GridSize.fit(width: 320, height: 400, cell: m.cell, line: m.line, inset: m.inset)
        XCTAssertEqual(s.cols, Int(((320 - 2 * m.inset) / m.cell).rounded(.down)))
        XCTAssertTrue((34...42).contains(s.cols), "\(s.cols) columns at 320 (cell \(m.cell))")
        let ax = CellMetrics(wide: false, typeSize: .accessibility5)
        XCTAssertGreaterThanOrEqual(ax.cell, m.cell)
        XCTAssertLessThanOrEqual(ax.font.pointSize, 13 * 2.4 + 0.01)
        XCTAssertGreaterThanOrEqual(GridSize.fit(width: 320, height: 400, cell: ax.cell, line: ax.line, inset: ax.inset).cols, 2)
    }

    func testKeyBytes() {
        XCTAssertEqual(Key.ctrl("c").bytes, [0x03])
        XCTAssertEqual(Key.ctrl("D").bytes, [0x04])
        XCTAssertEqual(Key.up.bytes, [0x1B, 0x5B, 0x41])
        XCTAssertEqual(Key.left.bytes, [0x1B, 0x5B, 0x44])
        XCTAssertEqual(Key.tab.bytes, [0x09])
        XCTAssertEqual(Key.backspace.bytes, [0x7F])
        XCTAssertEqual(Key.text("é").bytes, [0xC3, 0xA9])
    }

    func testPasteLineCounting() {
        XCTAssertEqual(Paste.lines("one"), 1)
        XCTAssertEqual(Paste.lines("one\n"), 1)
        XCTAssertEqual(Paste.lines("a\r\nb"), 2)
        XCTAssertEqual(Paste.lines("a\nb\nc\n"), 3)
        XCTAssertEqual(Paste.bytes("a\r\nb\n"), Array("a\rb\r".utf8))
    }

    func testStripKeepsFortyFourPointKeysAtNarrowWidths() {
        for w: CGFloat in [320, 360, 393, 430, 699, 1024] {
            XCTAssertGreaterThanOrEqual(AccessoryStrip.keyWidth(for: w), 44, "width \(w)")
            let total = AccessoryStrip.keyWidth(for: w) * 7 + AccessoryStrip.margin(for: w) * 2
            XCTAssertLessThanOrEqual(total, w + 0.01, "width \(w)")
        }
    }

    func testScrollbackHoldsWhileAwayFromBottomThroughTwoBatches() {
        let clock = ManualScheduler()
        let provider = SyntheticProvider(scheduler: clock)
        provider.next = .ok
        provider.delay = 0
        let model = TerminalModel(provider: provider, sink: RecordingSink(), scheduler: clock)
        model.open(); clock.advance(by: 0)
        let t = model.token!
        model.receive(Transcript.batch(1, of: 3), from: t)
        model.scrolledBack()
        model.receive(Transcript.batch(2, of: 3), from: t)
        model.receive(Transcript.batch(3, of: 3), from: t)
        XCTAssertFalse(model.following)
        XCTAssertEqual(model.unseenBatches, 2)
        XCTAssertEqual(model.lines.count, 3 * Transcript.batch(1, of: 3).count)
        model.jumpToLatest()
        XCTAssertTrue(model.following)
        XCTAssertEqual(model.unseenBatches, 0)
    }

    func testScrollbackIsCappedAndSelectionFollows() {
        let clock = ManualScheduler()
        let provider = SyntheticProvider(scheduler: clock)
        provider.next = .ok; provider.delay = 0
        let model = TerminalModel(provider: provider, sink: RecordingSink(), scheduler: clock)
        model.open(); clock.advance(by: 0)
        let t = model.token!
        model.receive((0..<4990).map { Line("\($0)") }, from: t)
        model.selection = 20
        model.receive((0..<20).map { Line("n\($0)") }, from: t)
        XCTAssertEqual(model.lines.count, 5000)
        XCTAssertEqual(model.lines.first?.plain, "10")
        XCTAssertEqual(model.selection, 10)
        XCTAssertEqual(model.selectedText, "20")
    }
}
