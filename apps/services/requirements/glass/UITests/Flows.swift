import XCTest

@MainActor final class Flows: XCTestCase {
    let app = XCUIApplication()
    let device = XCUIDevice.shared

    func start(_ args: String...) {
        continueAfterFailure = false
        if device.orientation != .portrait { device.orientation = .portrait }
        app.launchArguments = args
        app.launch()
        usleep(850_000)
    }

    func find(_ id: String) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: id).firstMatch
    }

    @discardableResult func see(_ id: String) -> XCUIElement {
        let el = find(id)
        XCTAssertTrue(el.exists || el.waitForExistence(timeout: 5), id)
        return el
    }

    func tap(_ id: String, _ dy: CGFloat = 0) {
        let el = see(id)
        print("HIT", id, el.frame, dy)
        XCTAssertTrue(el.isHittable && el.isEnabled, id)
        if dy == 0 { el.tap() }
        else {
            el.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.5))
                .withOffset(.init(dx: 0, dy: dy)).tap()
        }
    }

    func shot(_ name: String) {
        usleep(300_000)
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = "svc-" + name
        a.lifetime = .keepAlways
        add(a)
        print("SHOT", name, app.debugDescription)
    }

    func testPhoneTask() throws {
        start()
        try XCTSkipUnless(app.frame.width < 700, "Run on iPhone 17")
        tap("BackButton")
        shot("filters")
        XCTAssertTrue(see("filter.running").label.contains("4"))
        tap("filter.running", -21)
        XCTAssertTrue(see("service.row.cache-relay").label.contains("Starting"))
        tap("search.field", 21)
        app.typeText("BUILD")
        shot("search")
        XCTAssertFalse(find("service.row.disk-watch").exists)
        tap("service.row.cache-relay")
        shot("detail")
        XCTAssertEqual(see("detail.state").label, "Starting")
        see("detail.refresh").doubleTap()
        usleep(850_000)
        XCTAssertEqual(see("detail.state").label, "Running")
        shot("updated")
        tap("BackButton")
        XCTAssertEqual(see("search.field").value as? String, "BUILD")
        XCTAssertTrue(see("service.row.cache-relay").isSelected)
        tap("search.clear", -21)
        tap("search.field")
        app.typeText("none")
        shot("miss")
        XCTAssertFalse(find("service.row.cache-relay").exists)
        tap("search.clear", 21)
        see("service.row.disk-watch")
        tap("BackButton")
        XCTAssertTrue(see("filter.running").label.contains("4"))
    }

    func testNarrow() throws {
        start("-width", "360", "-height", "420")
        try XCTSkipUnless(app.frame.width < 700, "Run on iPhone 17")
        shot("narrow")
        tap("service.row.archive-sync")
        shot("smallDetail")
        app.swipeUp()
        shot("smallFields")
        tap("BackButton")
        see("search.field")
    }

    func testUnknown() throws {
        start()
        try XCTSkipUnless(app.frame.width < 700, "Run on iPhone 17")
        tap("service.row.cert-renewer", 21)
        shot("unknown")
        XCTAssertEqual(see("detail.state").label, "Unknown")
        XCTAssertTrue(see("detail.reason").label.localizedCaseInsensitiveContains("access denied"))
        XCTAssertEqual(app.switches.count, 0)
    }

    func testDismissedSearchStaysDismissed() throws {
        start()
        try XCTSkipUnless(app.frame.width < 700, "Run on iPhone 17")
        tap("search.field")
        app.typeText("a")
        let keyboard = app.keyboards.firstMatch
        XCTAssertTrue(keyboard.waitForExistence(timeout: 3))
        app.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.43))
            .press(forDuration: 0.1, thenDragTo: app.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.96)))
        XCTAssertTrue(keyboard.waitForNonExistence(timeout: 4))
        tap("BackButton")
        tap("filter.running")
        XCTAssertEqual(see("search.field").value as? String, "a")
        shot("dismissed")
        XCTAssertFalse(keyboard.exists)
    }

    func testKeyboard() throws {
        start()
        try XCTSkipUnless(app.frame.width < 700, "Run on iPhone 17")
        app.typeKey("2", modifierFlags: .command)
        see("service.row.cache-relay")
        XCTAssertFalse(find("service.row.cert-renewer").exists)
        app.typeKey("f", modifierFlags: .command)
        app.typeText("build")
        XCTAssertEqual(see("search.field").value as? String, "build")
        XCTAssertTrue(see("service.row.cache-relay").label.contains("Starting"))
        app.typeKey("r", modifierFlags: .command)
        sleep(1)
        shot("keyboard")
        XCTAssertTrue(see("service.row.cache-relay").label.contains("Running"))
    }

    func testRotate() throws {
        start()
        try XCTSkipUnless(app.frame.width < 700, "Run on iPhone 17")
        tap("search.field")
        app.typeText("bui")
        device.orientation = .landscapeLeft
        defer { if device.orientation != .portrait { device.orientation = .portrait } }
        shot("turn")
        app.typeText("ld")
        XCTAssertEqual(see("search.field").value as? String, "build")
        tap("service.row.cache-relay")
        shot("landscape")
        if device.orientation != .portrait { device.orientation = .portrait }
        shot("rotated")
        XCTAssertEqual(see("detail.title").label, "cache-relay")
    }

    func testScroll() throws {
        start("-long")
        try XCTSkipUnless(app.frame.width < 700, "Run on iPhone 17")
        app.swipeUp()
        shot("edge")
        app.swipeDown()
        tap("refresh.button", 21)
        sleep(1)
        XCTAssertTrue(see("service.row.cache-relay").label.contains("Running"))
    }

    func testRecover() throws {
        start("-failed")
        try XCTSkipUnless(app.frame.width < 700, "Run on iPhone 17")
        shot("failed")
        app.buttons["Try Again"].doubleTap()
        see("service.row.disk-watch")
        shot("recovered")
        start("-unavailable")
        let retry = app.buttons["Try Again"]
        XCTAssertTrue(retry.waitForExistence(timeout: 3))
        print("HIT retry", retry.frame, -21)
        retry.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.5))
            .withOffset(.init(dx: 0, dy: -21)).tap()
        sleep(1)
        shot("unavailable")
        XCTAssertTrue(retry.exists && retry.isEnabled)
        XCTAssertFalse(find("search.field").exists)
    }

    func testInstalled() throws {
        start("-installed")
        try XCTSkipUnless(app.frame.width < 700, "Run on iPhone 17")
        shot("frame")
        tap("window.menu")
        shot("menu")
        app.buttons["About Services"].tap()
        XCTAssertTrue(app.alerts["Services"].waitForExistence(timeout: 2))
        app.alerts.buttons["OK"].tap()
    }

    func testStale() throws {
        start("-stale")
        try XCTSkipUnless(app.frame.width < 700, "Run on iPhone 17")
        tap("refresh.button", -21)
        see("notice.retry")
        shot("stale")
        tap("notice.retry", 21)
        sleep(1)
        XCTAssertFalse(find("notice.retry").exists)
        XCTAssertTrue(see("service.row.cache-relay").label.contains("Running"))
    }

    func testTabletSearchRotation() throws {
        start()
        try XCTSkipUnless((700..<900).contains(app.frame.width), "Run on iPad mini")
        tap("search.field")
        app.typeText("bui")
        device.orientation = .landscapeLeft
        defer { if device.orientation != .portrait { device.orientation = .portrait } }
        see("filter.running")
        app.typeText("ld")
        XCTAssertEqual(see("search.field").value as? String, "build")
        XCTAssertTrue(see("service.row.cache-relay").label.contains("Starting"))
        shot("tabletFocus")
    }

    func testMini() throws {
        start()
        try XCTSkipUnless((700..<900).contains(app.frame.width), "Run on iPad mini")
        tap("filters.button")
        shot("drawer")
        tap("filters.done")
        tap("filters.button")
        tap("filter.running", 21)
        XCTAssertFalse(find("service.row.cert-renewer").exists)
        tap("service.row.cache-relay")
        shot("medium")
        tap("refresh.button", -21)
        sleep(1)
        XCTAssertEqual(see("detail.state").label, "Running")
        tap("filters.button")
        tap("filter.failed")
        XCTAssertFalse(find("detail.title").exists)
        tap("service.row.index-worker")
        shot("filtered")
        tap("filters.button")
        device.orientation = .landscapeLeft
        defer { if device.orientation != .portrait { device.orientation = .portrait } }
        shot("miniWide")
        XCTAssertEqual(see("detail.title").label, "index-worker")
        if device.orientation != .portrait { device.orientation = .portrait }
        XCTAssertFalse(find("filters.done").exists)
    }

    func testRemoval() throws {
        start("-removed")
        try XCTSkipUnless(app.frame.width >= 900, "Run on iPad Pro 13")
        see("refresh.button").doubleTap()
        sleep(1)
        shot("removed")
        XCTAssertFalse(find("service.row.index-worker").exists)
        tap("refresh.button")
        sleep(1)
        shot("replaced")
        let replacement = see("service.row.index-worker")
        XCTAssertTrue(replacement.label.contains("Stopped"))
        XCTAssertFalse(replacement.isSelected)
        XCTAssertFalse(find("detail.title").exists)
        replacement.tap()
        XCTAssertEqual(see("detail.state").label, "Stopped")
    }

    func testSlow() throws {
        start("-slow")
        try XCTSkipUnless(app.frame.width >= 900, "Run on iPad Pro 13")
        tap("service.row.cache-relay")
        tap("service.row.cert-renewer")
        tap("service.row.archive-sync")
        sleep(3)
        XCTAssertEqual(see("detail.title").label, "archive-sync")
        tap("refresh.button")
        tap("service.row.cache-relay")
        device.press(.home)
        app.activate()
        sleep(4)
        shot("resumed")
        XCTAssertEqual(see("detail.title").label, "cache-relay")
        XCTAssertEqual(see("detail.state").label, "Running")
    }

    func testAuditInventory() throws {
        start()
        try app.performAccessibilityAudit(for: [.contrast, .hitRegion, .textClipped, .sufficientElementDescription]) { issue in
            print("AUDIT", issue.compactDescription, issue.element?.identifier ?? "", issue.element?.frame ?? .zero)
            return true
        }
    }
}
