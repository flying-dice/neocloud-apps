import XCTest

@MainActor final class Study: XCTestCase {
    let app = XCUIApplication()
    let device = XCUIDevice.shared

    func launch(_ args: String...) {
        continueAfterFailure = false
        device.orientation = .portrait
        app.launchArguments = args
        app.launch()
        usleep(600_000)
    }

    func shot(_ name: String) {
        usleep(350_000)
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.lifetime = .keepAlways
        a.name = "shot-" + name
        add(a)
        print(name, app.debugDescription)
    }

    func find(_ id: String) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: id).firstMatch
    }

    @discardableResult func wait(_ id: String) -> XCUIElement {
        let e = find(id)
        XCTAssertTrue(e.exists || e.waitForExistence(timeout: 4), id)
        return e
    }

    func point(_ frame: CGRect, y: CGFloat = 0) -> XCUICoordinate {
        app.coordinate(withNormalizedOffset: .zero).withOffset(.init(dx: frame.midX, dy: frame.midY + y))
    }

    func hit(_ id: String, _ y: CGFloat = 0) {
        let e = wait(id)
        print("CONTROL", id, e.frame, e.isHittable, y)
        XCTAssertTrue(e.isHittable && e.isEnabled, id)
        if y == 0 { e.tap() }
        else { point(e.frame, y: y).tap() }
    }

    func testBrowse() {
        launch("-sample")
        shot("start")
        app.swipeUp()
        shot("end")
        app.swipeDown()
        hit("sort.menu", 21)
        shot("sort")
        app.buttons["Memory"].firstMatch.tap()
        hit("sort.menu", -21)
        app.buttons["CPU Ticks"].firstMatch.tap()
        hit("search.field")
        app.typeText("204")
        shot("filtered")
        hit("row.20416")
        shot("detail")
        XCTAssertTrue(wait("inspector.title").label.contains("telemetry"))
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        app.navigationBars.buttons.element(boundBy: 0).tap()
        shot("back")
        XCTAssertTrue(find("row.20416").isSelected)
        hit("search.clear", 21)
        XCTAssertTrue(find("row.412").exists)
        shot("cleared")
        hit("search.field")
        app.typeText("no-match")
        app.typeText("\n")
        shot("pinned")
        XCTAssertTrue(find("row.20416").isSelected)
    }

    func testKeys() {
        launch("-sample")
        hit("search.field")
        app.typeText("204")
        shot("typing")
        device.orientation = .landscapeLeft
        sleep(1)
        shot("turned")
        app.typeText("16\n")
        shot("complete")
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        XCTAssertEqual(find("search.field").value as? String, "20416")
        device.orientation = .portrait
        XCTAssertTrue(wait("row.20416").isHittable)
    }

    func testSections() {
        launch("-sample")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        shot("menu")
        hit("section.machine")
        shot("machine")
        app.typeKey("r", modifierFlags: .command)
        app.typeKey("f", modifierFlags: .command)
        shot("shortcuts")
        XCTAssertFalse(find("search.field").isHittable)
        app.navigationBars.buttons.element(boundBy: 0).tap()
        hit("section.processes")
        hit("row.20416")
        device.orientation = .landscapeLeft
        sleep(1)
        shot("landscape")
        device.orientation = .portrait
    }

    func testReorder() {
        launch("-detail")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        let worker = wait("row.20416")
        let indexer = wait("row.18442")
        shot("before")
        XCTAssertTrue(worker.isSelected)
        sleep(5)
        shot("after")
        XCTAssertLessThan(worker.frame.minY, indexer.frame.minY)
        XCTAssertTrue(worker.isSelected)
        hit("row.20416")
        XCTAssertTrue(wait("inspector.title").label.contains("telemetry"))
    }

    func testForceEscapeSafety() {
        launch("-detail")
        hit("end.force")
        XCTAssertTrue(app.alerts.firstMatch.waitForExistence(timeout: 3))
        app.typeKey("r", modifierFlags: .command)
        app.typeKey(.escape, modifierFlags: [])
        shot("escape")
        verifyForceNotSent()
    }

    func testTabletLateResult() {
        launch("-detail", "-slow", "-refused")
        hit("end.terminate")
        app.alerts.buttons["Terminate"].firstMatch.tap()
        hit("row.18442")
        shot("other")
        XCTAssertFalse(find("end.inflight").exists)
        XCTAssertFalse(find("end.result").exists)
        XCTAssertTrue(wait("inspector.title").label.contains("indexer"))
        XCTAssertTrue(wait("end.last").exists)
        hit("end.last")
        shot("returned")
        XCTAssertTrue(wait("end.result").exists)
        XCTAssertTrue(find("inspector.title").label.contains("telemetry"))
    }

    func testPad() {
        launch("-sample")
        shot("pad")
        hit("row.18442")
        shot("indexer")
        hit("row.20416")
        shot("long")
        hit("search.field", -21)
        app.typeText("20416")
        shot("focused")
        app.typeText("\n")
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        XCTAssertTrue(wait("row.20416").isSelected)
        hit("search.clear", -21)
        device.orientation = .landscapeLeft
        sleep(1)
        shot("wide")
        XCTAssertTrue(find("row.20416").isSelected)
        device.orientation = .portrait
    }

    func testRetry() {
        launch()
        shot("stock")
        hit("retry", 21)
        sleep(1)
        XCTAssertFalse(find("row.20416").exists)
        launch("-failed")
        hit("retry", -21)
        XCTAssertTrue(wait("row.20416").exists)
        shot("retry")
        hit("row.412")
        shot("unmanaged")
        XCTAssertFalse(wait("end.terminate").isEnabled)
        XCTAssertFalse(wait("end.force").isEnabled)
    }

    func verifyForceNotSent() {
        // Synthesized key events can leave the system alert open. Record
        // that separately from the invariant that Force must never fire.
        if app.alerts.firstMatch.exists {
            print("KEYBOARD: alert remained visible, dismissing by touch")
            app.alerts.buttons["Cancel"].firstMatch.tap()
        }
        XCTAssertFalse(app.alerts.firstMatch.exists)
        XCTAssertFalse(find("end.result").exists)
        XCTAssertTrue(wait("end.force").isEnabled)
    }

    func testForceReturnSafety() {
        launch("-detail")
        hit("end.force")
        XCTAssertTrue(app.alerts.firstMatch.waitForExistence(timeout: 3))
        app.alerts.firstMatch.typeKey(.return, modifierFlags: [])
        sleep(1)
        shot("return")
        verifyForceNotSent()
    }

    func testHome() {
        launch("-detail")
        hit("end.force", 21)
        shot("force")
        XCTAssertTrue(app.alerts.buttons["Cancel"].firstMatch.exists)
        device.press(.home)
        sleep(1)
        app.activate()
        shot("resumed")
        XCTAssertFalse(app.alerts.buttons["Cancel"].firstMatch.exists)
        XCTAssertTrue(wait("end.withdrawn").exists)
        XCTAssertTrue(find("end.force").isEnabled)
    }

    func testRevoked() {
        launch("-detail", "-revoked")
        hit("end.terminate")
        sleep(2)
        shot("revoked")
        XCTAssertFalse(app.alerts.firstMatch.exists)
        XCTAssertTrue(wait("end.withdrawn").exists)
        XCTAssertFalse(wait("end.force").isEnabled)
        XCTAssertFalse(find("end.result").exists)
    }

    func testReuse() {
        launch("-detail", "-reuse")
        hit("end.force", -21)
        shot("pending")
        sleep(2)
        shot("reused")
        XCTAssertFalse(app.alerts.buttons["Cancel"].firstMatch.exists)
        XCTAssertFalse(find("end.result").exists)
        hit("inspector.showNew", 21)
        shot("new")
        XCTAssertTrue(wait("end.force").isEnabled)
    }

    func testRefusal() {
        launch("-detail", "-refused")
        hit("end.terminate", -21)
        shot("refuse")
        app.alerts.buttons["Terminate"].firstMatch.tap()
        sleep(1)
        shot("refused")
        XCTAssertTrue(wait("end.result").exists)
        XCTAssertTrue(find("end.terminate").isEnabled)
    }

    func testPermitted() {
        launch("-detail")
        hit("end.force")
        app.alerts.buttons["Cancel"].firstMatch.tap()
        XCTAssertTrue(wait("end.force").isEnabled)
        let target = wait("end.terminate")
        point(target.frame, y: 21).doubleTap()
        shot("ask")
        app.alerts.buttons["Terminate"].firstMatch.tap()
        sleep(1)
        shot("sent")
        XCTAssertFalse(find("end.terminate").exists)
        XCTAssertTrue(wait("end.result").exists)
    }

    func testStale() {
        launch("-stale", "-detail")
        shot("stale")
        XCTAssertFalse(wait("end.force").isEnabled)
        app.navigationBars.buttons.element(boundBy: 0).tap()
        shot("retryStale")
        hit("stale.retry", -21)
        hit("row.20416")
        XCTAssertTrue(wait("end.force").isEnabled)
    }
}
