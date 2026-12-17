import XCTest
@testable import TerminalStudy

/// Identity guards: every late, confirmed or user-originated action hits only the session it was made for.
/// Where relevant, tests assert submissions and the sink's exact bytes and counts before checking what was suppressed.
final class IdentityTests: XCTestCase {
    var clock: ManualScheduler!
    var sink: RecordingSink!
    var provider: SyntheticProvider!
    var model: TerminalModel!

    override func setUp() {
        clock = ManualScheduler()
        sink = RecordingSink()
        provider = SyntheticProvider(scheduler: clock)
        provider.next = .ok
        provider.delay = 1
        model = TerminalModel(provider: provider, sink: sink, scheduler: clock)
    }

    private func running() -> Token { model.open(); clock.advance(by: 1); return model.token! }
    private func press(_ k: Key) { model.press(k, expecting: model.token) }
    private func fresh() -> Token { model.requestNewSession(epoch: model.epoch); clock.advance(by: 1); return model.token! }

    func testDuplicateStartCompletionIsIgnored() {
        provider.duplicateCompletion = true
        let t = running()
        clock.advance(by: 5)
        XCTAssertEqual(sink.sizes.count, 1)
        XCTAssertEqual(sink.writes.count, 0)
        XCTAssertEqual(model.phase, .running)
        XCTAssertEqual(model.token, t)
        XCTAssertEqual(model.ignoredCompletions, 1)
        XCTAssertEqual(model.suppressed, [Suppressed(kind: .start, token: t, bytes: [])])
    }

    func testTypingSendsExactBytesToCurrentSession() {
        let t = running()
        press(.text("ls")); press(.enter)
        XCTAssertEqual(model.submitted, 3)
        XCTAssertEqual(sink.writes.count, 2)
        XCTAssertEqual(sink.bytes(for: t), [0x6C, 0x73, 0x0D])
        XCTAssertEqual(model.sentBytes, 3)
        XCTAssertTrue(model.suppressed.isEmpty)
    }

    func testInputBoundToAnOlderSessionIsRefused() {
        let a = running()
        model.replaced(a)
        let b = fresh()
        model.press(.text("rm"), expecting: a)
        XCTAssertEqual(model.submitted, 2)
        XCTAssertEqual(sink.writes.count, 0)
        XCTAssertEqual(sink.bytes(for: b), [])
        XCTAssertEqual(model.suppressed.last, Suppressed(kind: .input, token: a, bytes: [0x72, 0x6D]))
    }

    func testCtrlLatchAppliesToNextKeyOnly() {
        let t = running()
        model.toggleCtrl(expecting: t)
        press(.text("c")); press(.text("c"))
        XCTAssertEqual(sink.allBytes, [0x03, 0x63])
        XCTAssertFalse(model.ctrlLatched)
    }

    func testStaleKeyDoesNotConsumeAFreshCtrlLatch() {
        provider.reuseID = "pty-SAME"
        let a = running()
        model.replaced(a)
        let b = fresh()
        XCTAssertFalse(model.ctrlLatched)
        model.toggleCtrl(expecting: b)
        model.press(.text("x"), expecting: a)
        XCTAssertTrue(model.ctrlLatched)
        model.press(.text("c"), expecting: b)
        XCTAssertEqual(model.submitted, 2)
        XCTAssertEqual(sink.writes.count, 1)
        XCTAssertEqual(sink.bytes(for: b), [0x03])
        XCTAssertEqual(model.suppressed, [Suppressed(kind: .input, token: a, bytes: [0x78])])
        XCTAssertFalse(model.ctrlLatched)
    }

    func testStaleCtrlToggleAndReplacementLeaveNoLatch() {
        let a = running()
        model.toggleCtrl(expecting: a)
        model.replaced(a)
        XCTAssertFalse(model.ctrlLatched)
        let b = fresh()
        model.toggleCtrl(expecting: a)
        XCTAssertFalse(model.ctrlLatched)
        model.press(.text("c"), expecting: b)
        XCTAssertEqual(sink.bytes(for: b), [0x63])
    }

    func testAfterOverflowEveryKeyIsDroppedUntilReconnect() {
        let t = running()
        model.heldLimit = 4
        model.dropped(t)
        press(.text("ab"))
        press(.text("cde"))
        press(.enter)
        XCTAssertEqual(model.submitted, 6)
        XCTAssertEqual(sink.writes.count, 0)
        XCTAssertEqual(model.held, Array("ab".utf8))
        XCTAssertTrue(model.heldFull)
        model.reconnected(t)
        XCTAssertEqual(sink.writes.count, 1)
        XCTAssertEqual(sink.bytes(for: t), Array("ab".utf8), "no Return runs the partial line")
        XCTAssertFalse(model.heldFull)
        XCTAssertEqual(model.suppressed.map(\.bytes), [Array("cde".utf8), [0x0D]])
    }

    func testNoInputWhileStarting() {
        model.open()
        model.press(.text("pwd"), expecting: nil)
        clock.advance(by: 1)
        XCTAssertEqual(model.submitted, 3)
        XCTAssertEqual(sink.writes.count, 0)
        XCTAssertEqual(model.suppressed, [Suppressed(kind: .input, token: nil, bytes: Array("pwd".utf8))])
    }

    func testAwayHoldsInOrderAndSendsLatestSizeOnceOnReconnect() {
        let t = running()
        model.dropped(t)
        press(.text("git")); press(.backspace); press(.esc); press(.enter)
        model.resize(GridSize(cols: 60, rows: 20))
        model.resize(GridSize(cols: 70, rows: 22))
        XCTAssertEqual(sink.writes.count, 0)
        XCTAssertEqual(sink.sizes.count, 1)
        XCTAssertEqual(model.held, [0x67, 0x69, 0x74, 0x7F, 0x1B, 0x0D])
        model.scheduleReconnect(t, after: 2)
        clock.advance(by: 2)
        XCTAssertEqual(sink.writes.count, 1)
        XCTAssertEqual(sink.allBytes, [0x67, 0x69, 0x74, 0x7F, 0x1B, 0x0D])
        XCTAssertEqual(sink.sizes.map(\.size), [GridSize(cols: 80, rows: 24), GridSize(cols: 70, rows: 22)])
        XCTAssertEqual(model.phase, .running)
    }

    func testHeldInputIsBounded() {
        let t = running()
        model.heldLimit = 4
        model.dropped(t)
        press(.text("abc")); press(.text("de"))
        XCTAssertEqual(model.submitted, 5)
        XCTAssertEqual(sink.writes.count, 0)
        XCTAssertEqual(model.held, Array("abc".utf8))
        XCTAssertEqual(model.suppressed, [Suppressed(kind: .input, token: t, bytes: Array("de".utf8))])
    }

    func testStaleReconnectAfterRevocationDoesNothing() {
        let t = running()
        model.dropped(t)
        press(.text("x"))
        model.scheduleReconnect(t, after: 1)
        model.revoked(t)
        clock.advance(by: 3)
        XCTAssertEqual(sink.writes.count, 0)
        XCTAssertEqual(model.phase, .revoked)
        XCTAssertEqual(model.suppressed.map(\.kind), [.input, .reconnect])
        XCTAssertEqual(model.suppressed.first?.bytes, [0x78])
    }

    func testRetryRefusedAfterRevocationAndAfterAnIdenticalFailure() {
        let t = running()
        let seen = model.epoch
        model.revoked(t)
        model.retry(epoch: model.epoch)
        model.retry(epoch: seen)
        XCTAssertEqual(provider.opened, 1)
        XCTAssertEqual(model.phase, .revoked)

        provider.next = .refused("8 open")
        model.requestNewSession(epoch: model.epoch)
        clock.advance(by: 1)
        XCTAssertEqual(model.phase, .failed("8 open"))
        let tap = model.epoch
        model.retry(epoch: tap)
        clock.advance(by: 1)
        XCTAssertEqual(model.phase, .failed("8 open"))
        model.retry(epoch: tap)
        XCTAssertEqual(provider.opened, 3)
        XCTAssertEqual(model.phase, .failed("8 open"))
    }

    func testSameIDReplacementRefusesOldGeneration() {
        provider.reuseID = "pty-SAME"
        let a = running()
        model.replaced(a)
        let b = fresh()
        XCTAssertEqual(a.id, b.id)
        XCTAssertNotEqual(a, b)
        model.receive([Line("late")], from: a)
        model.dropped(a)
        model.exited(a, code: 9)
        press(.text("ok"))
        XCTAssertEqual(sink.writes.count, 1)
        XCTAssertEqual(sink.bytes(for: b), [0x6F, 0x6B])
        XCTAssertEqual(sink.bytes(for: a), [])
        XCTAssertTrue(model.lines.isEmpty)
        XCTAssertEqual(model.suppressed.map(\.kind), [.output, .drop, .exit])
        XCTAssertEqual(model.suppressed.first?.bytes, Array("late".utf8))
    }

    func testPasteIsConsumedExactlyOnce() {
        let t = running()
        model.requestPaste("git status\nls -la\n", epoch: model.epoch)
        let ask = model.pendingPaste!
        XCTAssertEqual(ask.lines, 2)
        model.confirmPaste(ask)
        model.confirmPaste(ask)
        XCTAssertEqual(sink.writes.count, 1)
        XCTAssertEqual(sink.bytes(for: t), Array("git status\rls -la\r".utf8))
        XCTAssertEqual(model.suppressed.map(\.kind), [.paste])
    }

    func testPasteConfirmedAfterReplacementIsSuppressed() {
        let a = running()
        model.requestPaste("rm -rf build\nmake", epoch: model.epoch)
        let ask = model.pendingPaste!
        model.replaced(a)
        let b = fresh()
        model.confirmPaste(ask)
        XCTAssertEqual(sink.writes.count, 0)
        XCTAssertEqual(sink.bytes(for: b), [])
        XCTAssertEqual(model.suppressed.last, Suppressed(kind: .paste, token: a, bytes: Array("rm -rf build\rmake".utf8)))
    }

    func testNewSessionConfirmedAfterRevocationDoesNotOpen() {
        let a = running()
        model.requestNewSession(epoch: model.epoch)
        let ask = model.pendingNew!
        model.revoked(a)
        model.confirmNewSession(ask)
        model.confirmNewSession(ask)
        XCTAssertEqual(sink.closed, [])
        XCTAssertEqual(provider.opened, 1)
        XCTAssertEqual(model.phase, .revoked)
        XCTAssertEqual(model.suppressed.map(\.kind), [.newSession, .newSession])
    }

    func testAnOldAnswerCannotClearOrConfirmANewAsk() {
        _ = running()
        model.requestNewSession(epoch: model.epoch)
        let first = model.pendingNew!
        model.cancel(first)
        model.requestNewSession(epoch: model.epoch)
        let second = model.pendingNew!
        XCTAssertNotEqual(first, second)
        model.cancel(first)
        model.confirmNewSession(first)
        XCTAssertEqual(model.pendingNew, second)
        XCTAssertEqual(sink.closed, [])
    }

    func testNewSessionConfirmedClosesExactlyTheAskedSession() {
        let a = running()
        model.requestNewSession(epoch: model.epoch)
        model.confirmNewSession(model.pendingNew!)
        XCTAssertEqual(sink.closed, [a])
        XCTAssertEqual(model.phase, .starting)
        clock.advance(by: 1)
        XCTAssertNotEqual(model.token, a)
    }

    func testEndedSessionRefusesInputButKeepsOutput() {
        let t = running()
        model.receive([Line("kept")], from: t)
        model.exited(t, code: 2)
        press(.text("q"))
        XCTAssertEqual(model.submitted, 1)
        XCTAssertEqual(sink.writes.count, 0)
        XCTAssertEqual(model.lines.map(\.plain), ["kept"])
        XCTAssertEqual(model.suppressed, [Suppressed(kind: .input, token: t, bytes: [0x71])])
    }

    func testCopyUsesTheLocalClipboardWithTheExactLine() {
        let t = running()
        model.receive([Line([Span(text: "On branch "), Span(text: "main", tone: .cyan)])], from: t)
        model.selection = 0
        XCTAssertEqual(model.copySelection(), "On branch main")
        XCTAssertEqual(model.clipboard, "On branch main")
        XCTAssertNil(model.selection)
        XCTAssertEqual(sink.writes.count, 0)
    }
}
