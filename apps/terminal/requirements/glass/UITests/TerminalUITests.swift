import XCTest

/// Real interactions against the synthetic host. Checks read the bytes the sink received (terminal.sent).
final class TerminalUITests: XCTestCase {
    var app: XCUIApplication!

    override func setUp() {
        continueAfterFailure = false
        XCUIDevice.shared.orientation = .portrait
    }

    override func tearDown() { XCUIDevice.shared.orientation = .portrait }

    func launch(_ scenario: String?, _ extra: [String] = []) {
        app = XCUIApplication()
        var args = ["-TSFastClock", "1", "-TSHardwareKeyboard", "0", "-TSFixtures", "1"] + extra
        if let scenario { args += ["-TSScenario", scenario] }
        app.launchArguments = args
        app.launch()
    }

    var grid: XCUIElement { app.scrollViews["terminal.grid"] }
    func el(_ id: String) -> XCUIElement { app.descendants(matching: .any)[id].firstMatch }
    func probe(_ id: String) -> String { el(id).value as? String ?? "" }
    func sent() -> Int { Int(probe("terminal.sent")) ?? -1 }
    func text(_ s: String) -> XCUIElement { app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", s)).firstMatch }

    func waitFor(_ id: String, value: String, timeout: Double = 5) {
        wait(for: [expectation(for: NSPredicate(format: "value == %@", value), evaluatedWith: el(id))], timeout: timeout)
    }

    func shot(_ name: String) {
        // The whole screen: app.screenshot() crops in landscape.
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }

    func focusGrid() {
        grid.tap()
        waitFor("terminal.input", value: "focused")
    }

    func fixture(_ item: String) {
        app.buttons["bar.fixture"].tap()
        app.buttons[item].tap()
    }

    func testBarControlsAreFortyFourPoints() {
        launch("running")
        waitFor("terminal.state", value: "running")
        for id in ["bar.session", "bar.new", "bar.more", "bar.fixture", "key.ctrl"] {
            let f = app.buttons[id].frame
            XCTAssertGreaterThanOrEqual(f.width, 44, id)
            XCTAssertGreaterThanOrEqual(f.height, 44, id)
        }
    }

    func testPromptTypingReachesTheShell() {
        launch("running")
        waitFor("terminal.state", value: "running")
        focusGrid()
        XCTAssertEqual(sent(), 0)
        app.typeText("ls\n")
        waitFor("terminal.sent", value: "3")
        XCTAssertTrue(text("rollout.sh").waitForExistence(timeout: 3))
        app.typeText("echo hi")
        waitFor("terminal.sent", value: "10")
        shot("typing-prompt")
        assertPromptVisible(containing: "$ echo hi")
    }

    func testAccessoryKeysAcceptTapsTwentyOnePointsOffCentre() {
        launch("running")
        waitFor("terminal.state", value: "running")
        let expected: [(String, Int)] = [("key.esc", 1), ("key.tab", 1), ("key.left", 3), ("key.up", 3), ("key.down", 3), ("key.right", 3)]
        var total = 0
        for (id, bytes) in expected {
            for d in [CGVector(dx: -21, dy: 0), CGVector(dx: 21, dy: 0), CGVector(dx: 0, dy: -21), CGVector(dx: 0, dy: 21)] {
                app.buttons[id].coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).withOffset(d).tap()
                total += bytes
                waitFor("terminal.sent", value: "\(total)")
            }
        }
        let ctrl = app.buttons["key.ctrl"]
        ctrl.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).withOffset(CGVector(dx: 21, dy: 0)).tap()
        XCTAssertEqual(ctrl.value as? String, "on")
        shot("ctrl-latched")
        focusGrid()
        app.typeText("c")
        total += 1
        waitFor("terminal.sent", value: "\(total)")
        XCTAssertEqual(ctrl.value as? String, "off")
    }

    func testScrollbackHoldsThroughTwoBatchesAfterSwipe() {
        launch("running")
        waitFor("terminal.state", value: "running")
        fixture("Deliver output batch")
        for _ in 0..<4 { grid.swipeDown() }
        let top = app.staticTexts["terminal.row.0"]
        XCTAssertTrue(top.waitForExistence(timeout: 3) && top.isHittable)
        let y = top.frame.minY
        let latest = app.buttons["terminal.latest"]
        XCTAssertTrue(latest.waitForExistence(timeout: 3))
        for n in 1...2 {
            fixture("Deliver output batch")
            let label = NSPredicate(format: "label CONTAINS %@", "\(n) new batch")
            wait(for: [expectation(for: label, evaluatedWith: el("terminal.status"))], timeout: 3)
            XCTAssertEqual(top.frame.minY, y, accuracy: 0.5, "row held after batch \(n)")
            XCTAssertTrue(latest.exists)
        }
        shot("scrolled-two-batches")
        latest.tap()
        XCTAssertTrue(latest.waitForNonExistence(timeout: 3))
        shot("latest")
        XCTAssertTrue(!top.exists || top.frame.minY != y, "the view moved to the latest output")
        assertPromptVisible()
        app.buttons["bar.session"].tap()
        app.buttons["sheet.done"].tap()
        waitFor("terminal.input", value: "focused")
        shot("latest-after-sheet")
    }

    func testFocusAndPromptSurviveRotationWithAPartialLine() {
        launch("running")
        waitFor("terminal.state", value: "running")
        focusGrid()
        app.typeText("ech")
        waitFor("terminal.sent", value: "3")
        let portrait = probe("terminal.size")
        XCUIDevice.shared.orientation = .landscapeLeft
        wait(for: [expectation(for: NSPredicate(format: "value != %@", portrait), evaluatedWith: el("terminal.size"))], timeout: 5)
        waitFor("terminal.input", value: "focused")
        shot("landscape-keyboard")
        assertPromptVisible(containing: "$ ech")
        XCTAssertTrue(app.buttons["key.esc"].isHittable)
        XCTAssertTrue(app.buttons["bar.session"].isEnabled)
        app.typeText("o")
        waitFor("terminal.sent", value: "4")
        XCUIDevice.shared.orientation = .portrait
        waitFor("terminal.size", value: portrait)
        waitFor("terminal.input", value: "focused")
        shot("portrait-after-rotation")
        assertPromptVisible(containing: "$ echo")
    }

    /// The live prompt row (its own identifier, never an older transcript line) lies inside the grid's visible frame.
    func assertPromptVisible(containing fragment: String? = nil, file: StaticString = #filePath, line: UInt = #line) {
        let prompt = app.staticTexts["terminal.prompt"]
        let inside = NSPredicate { _, _ in
            guard prompt.exists else { return false }
            let p = prompt.frame, g = self.grid.frame
            return p.height > 0 && p.minY >= g.minY - 0.5 && p.maxY <= g.maxY + 0.5
        }
        wait(for: [expectation(for: inside, evaluatedWith: NSNull())], timeout: 3)
        if let fragment { XCTAssertTrue(prompt.label.contains(fragment), "prompt reads \(prompt.label)", file: file, line: line) }
    }

    func testBarNewSessionAfterExitFocusesTheNewShell() {
        launch("exited")
        waitFor("terminal.state", value: "exited 2")
        waitFor("terminal.input", value: "unfocused")
        app.buttons["bar.new"].tap()
        waitFor("terminal.state", value: "running")
        waitFor("terminal.input", value: "focused")
        app.typeText("x")
        waitFor("terminal.sent", value: "1")
    }

    func testMoreNewSessionAfterRevocationFocusesTheNewShell() {
        launch("revoked")
        waitFor("terminal.state", value: "revoked")
        app.buttons["bar.more"].tap()
        app.buttons["menu.new"].tap()
        waitFor("terminal.state", value: "running")
        waitFor("terminal.input", value: "focused")
        app.typeText("x")
        waitFor("terminal.sent", value: "1")
    }

    func testCopiedShowsWhileScrolledBackAndKeepsLatest() {
        launch("running", ["-TSSelect", "1"])
        waitFor("terminal.state", value: "running")
        fixture("Deliver output batch")
        for _ in 0..<4 { grid.swipeDown() }
        let latest = app.buttons["terminal.latest"]
        XCTAssertTrue(latest.waitForExistence(timeout: 3))
        app.buttons["bar.more"].tap()
        app.buttons["Copy"].tap()
        let copied = NSPredicate(format: "label CONTAINS 'Copied. Scrolled back'")
        wait(for: [expectation(for: copied, evaluatedWith: el("terminal.status"))], timeout: 2)
        XCTAssertTrue(latest.exists, "Latest stays with the notice")
        shot("copied-scrolled")
    }

    func testMultilinePasteAsksWithCancelFirst() {
        launch("running")
        waitFor("terminal.state", value: "running")
        app.buttons["bar.more"].tap()
        app.buttons["Paste"].tap()
        let alert = app.alerts["Paste 2 lines?"]
        XCTAssertTrue(alert.waitForExistence(timeout: 3))
        shot("paste-confirm")
        alert.buttons["Cancel"].tap()
        XCTAssertTrue(alert.waitForNonExistence(timeout: 3))
        XCTAssertEqual(sent(), 0)
        app.buttons["bar.more"].tap()
        app.buttons["Paste"].tap()
        XCTAssertTrue(alert.waitForExistence(timeout: 3))
        alert.buttons["Paste"].tap()
        waitFor("terminal.sent", value: "\("git status\rls -la".utf8.count)")
    }

    func testNewSessionAsksAndCancelKeepsTheShell() {
        launch("running")
        waitFor("terminal.state", value: "running")
        app.buttons["bar.new"].tap()
        let alert = app.alerts["Start a new session?"]
        XCTAssertTrue(alert.waitForExistence(timeout: 3))
        shot("new-session-confirm")
        alert.buttons["Cancel"].tap()
        waitFor("terminal.state", value: "running")
        XCTAssertTrue(text("Last login").exists)
        app.buttons["bar.new"].tap()
        alert.buttons["New Session"].tap()
        waitFor("terminal.state", value: "running")
        XCTAssertFalse(text("Last login").exists)
    }

    func testUnavailableByDefaultThenRetryWithProvider() {
        launch(nil)
        waitFor("terminal.state", value: "unavailable")
        XCTAssertFalse(app.buttons["key.esc"].exists, "no keys without a shell")
        shot("unavailable")
        app.buttons["terminal.status.action"].tap()
        waitFor("terminal.state", value: "unavailable")
        fixture("Provider installed")
        app.buttons["terminal.status.action"].tap()
        waitFor("terminal.state", value: "running")
        shot("retry-running")
    }

    func testRevokedKeepsOutputRefusesInputAndStartsFresh() {
        launch("revoked")
        waitFor("terminal.state", value: "revoked")
        XCTAssertTrue(text("Last login").exists)
        XCTAssertFalse(app.buttons["key.esc"].exists, "no keys for a session the host no longer knows")
        shot("revoked")
        app.buttons["terminal.status.action"].tap()
        waitFor("terminal.state", value: "running")
        XCTAssertEqual(sent(), 0)
    }
}
