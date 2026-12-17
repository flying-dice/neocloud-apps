import XCTest
@testable import TerminalStudy

final class ShellTests: XCTestCase {
    var clock: ManualScheduler!
    var sink: RecordingSink!
    var provider: SyntheticProvider!
    var model: TerminalModel!
    var shell: SyntheticShell!

    override func setUp() {
        clock = ManualScheduler()
        sink = RecordingSink()
        provider = SyntheticProvider(scheduler: clock)
        provider.next = .ok; provider.delay = 0
        model = TerminalModel(provider: provider, sink: sink, scheduler: clock)
        shell = SyntheticShell(model: model, sink: sink)
        model.open(); clock.advance(by: 0)
    }

    private func type(_ k: Key) { model.press(k, expecting: model.token) }

    func testReplacementWithReusedIDStartsWithEmptyBufferAndHistory() {
        provider.reuseID = model.token!.id
        type(.text("ls")); type(.enter); type(.text("secret"))
        XCTAssertEqual(shell.line, "secret")
        XCTAssertEqual(shell.historyCount, 1)
        model.replaced(model.token!)
        model.requestNewSession(epoch: model.epoch); clock.advance(by: 0)
        type(.text("p"))
        XCTAssertEqual(shell.line, "p")
        XCTAssertEqual(shell.historyCount, 0)
        XCTAssertEqual(model.echo, "p")
        type(.up)
        XCTAssertEqual(shell.line, "p", "no history from the old generation")
    }

    func testLoneEscapeDoesNotEatTheNextLetter() {
        type(.esc); type(.text("ab"))
        XCTAssertEqual(shell.line, "ab")
        XCTAssertEqual(model.echo, "ab")
    }

    func testArrowStillRecallsHistory() {
        type(.text("ls")); type(.enter); type(.up)
        XCTAssertEqual(shell.line, "ls")
    }

    func testUTF8EchoIsValidAndBackspaceRemovesAWholeCharacter() {
        type(.text("café"))
        XCTAssertEqual(model.echo, "café")
        type(.backspace)
        XCTAssertEqual(model.echo, "caf")
        XCTAssertEqual(sink.allBytes, Array("café".utf8) + [0x7F])
    }
}
