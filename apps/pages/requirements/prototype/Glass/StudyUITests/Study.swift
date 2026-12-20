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
        print("CAPTURE", name)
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

    func enter(_ id: String, _ text: String) {
        hit(id)
        app.typeText(text)
        XCTAssertEqual(find(id).value as? String, text)
    }

    func testBrowse() {
        launch("-alpha")
        shot("root")
        hit("area.sites")
        shot("sites")
        hit("sites.searchButton", -21)
        app.typeText("Atla")
        XCTAssertEqual(find("sites.search").value as? String, "Atla")
        XCTAssertFalse(find("site.row.Garden").exists)
        shot("search")
        hit("site.row.Atlas")
        shot("detail")
        hit("detail.openAddress")
        shot("preview")
        XCTAssertTrue(app.staticTexts["index.html from /srv/atlas"].exists)
        hit("preview.done", 21)
        hit("detail.remove")
        shot("cancel")
        app.buttons["Cancel"].firstMatch.tap()
        XCTAssertTrue(find("detail.openAddress").isHittable)
    }

    func testPad() {
        launch("-alpha")
        shot("start")
        hit("site.row.Garden")
        shot("garden")
        XCTAssertFalse(find("detail.openAddress").isHittable)
        hit("site.row.Atlas")
        XCTAssertTrue(wait("detail.address").label.contains("8801"))
        shot("atlas")
        device.orientation = .landscapeLeft
        sleep(1)
        shot("landscape")
        enter("sites.search", "Garden")
        XCTAssertFalse(find("site.row.Atlas").exists)
        shot("filter")
        hit("area.settings")
        shot("settingsOrigin")
        app.typeKey("n", modifierFlags: .command)
        enter("add.name", "Map")
        enter("add.folder", "/srv/demo")
        // On a landscape mini, Next reveals the port below the software keyboard.
        app.typeText("\n")
        app.typeText("8811")
        XCTAssertEqual(find("add.port").value as? String, "8811")
        shot("settingsPort")
        hit("add.submit")
        XCTAssertTrue(wait("detail.heading").label.contains("Map"))
        XCTAssertTrue(wait("detail.address").label.contains("8811"))
        XCTAssertTrue(wait("site.row.Atlas").isHittable)
        sleep(1) // Allow the sheet and keyboard to finish leaving.
        shot("settingsResult")
        XCTAssertGreaterThan(wait("sites.add").frame.midY, wait("site.row.Map").frame.maxY)
        device.orientation = .portrait
    }

    func testScroll() {
        launch("-alpha", "-sites", "-long")
        shot("top")
        app.swipeUp(velocity: .fast)
        shot("scroll")
        app.swipeUp(velocity: .fast)
        shot("end")
        XCTAssertTrue(find("site.row.Issue 20").isHittable)
        hit("sites.add", -21)
        XCTAssertTrue(wait("add.name").exists)
    }

    func testHome() {
        launch("-alpha", "-detail")
        hit("detail.remove")
        shot("confirm")
        let remove = app.alerts.firstMatch
        XCTAssertTrue(remove.exists)
        device.press(.home)
        sleep(1)
        app.activate()
        shot("return")
        XCTAssertFalse(remove.exists)
        XCTAssertTrue(find("detail.openAddress").isHittable)
    }

    func testReadOnly() {
        launch("-stock", "-sites")
        XCTAssertTrue(wait("sites.unavailable").exists)
        XCTAssertFalse(find("sites.add").exists)
        launch("-alpha", "-detail", "-remote")
        shot("remote")
        XCTAssertTrue(find("detail.address").exists)
        XCTAssertFalse(find("detail.openAddress").isHittable)
        launch("-stale", "-sites")
        shot("known")
        XCTAssertTrue(find("site.row.Atlas").exists)
        XCTAssertFalse(find("sites.add").isHittable)
        let retry = wait("banner.tryAgain")
        let frame = retry.frame
        hit("banner.tryAgain", 21)
        point(frame, y: -21).tap()
        sleep(1)
        shot("refreshed")
        XCTAssertFalse(retry.exists)
        XCTAssertTrue(find("sites.add").isHittable)
        XCTAssertTrue(find("site.row.Atlas").isHittable)
    }

    func replace(_ id: String, _ value: String) {
        hit(id)
        let count = (find(id).value as? String)?.count ?? 0
        app.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: count))
        app.typeText(value)
        XCTAssertEqual(find(id).value as? String, value)
    }

    func testPublish() {
        launch("-alpha", "-sites")
        hit("sites.add", 21)
        enter("add.name", "Map")
        enter("add.folder", "/missing")
        enter("add.port", "8080")
        hit("add.submit")
        XCTAssertTrue(wait("add.error").label.contains("missing"))
        shot("folder")
        hit("add.cancel", -21)
        app.alerts.buttons["Keep Editing"].firstMatch.tap()
        XCTAssertEqual(find("add.name").value as? String, "Map")
        XCTAssertEqual(find("add.port").value as? String, "8080")
        replace("add.folder", "/srv/demo")
        hit("add.submit")
        sleep(1)
        XCTAssertTrue(wait("add.error").label.contains("8080"))
        shot("port")
        replace("add.port", "8811")
        let submit = wait("add.submit")
        point(submit.frame).doubleTap()
        let label = wait("detail.heading").label
        XCTAssertTrue(label.contains("Map"))
        XCTAssertTrue(wait("detail.address").label.contains("8811"))
        shot("published")
        hit("detail.remove")
        XCTAssertTrue(app.alerts.firstMatch.label.contains("Map") || app.alerts.staticTexts.firstMatch.label.contains("Map"))
        app.alerts.buttons["Remove"].firstMatch.tap()
        XCTAssertTrue(wait("site.row.Atlas").isHittable)
        XCTAssertFalse(find("site.row.Map").exists)
        shot("removed")
    }

    func testKeys() {
        launch("-alpha", "-sites", "-events")
        shot("origin")
        app.typeKey("f", modifierFlags: [.command, .shift])
        shot("searchFocus")
        app.typeText("garden")
        XCTAssertEqual(find("sites.search").value as? String, "garden")
        XCTAssertTrue(find("site.row.Garden").isHittable)
        shot("result")
        app.typeKey("u", modifierFlags: [.command, .shift])
        sleep(2)
        XCTAssertFalse(find("site.row.Garden").exists)
        app.typeText("s")
        XCTAssertEqual(find("sites.search").value as? String, "gardens")
        shot("external")
        app.typeKey("n", modifierFlags: .command)
        XCTAssertTrue(wait("add.name").exists)
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
        app.typeText("Maps")
        XCTAssertEqual(find("add.name").value as? String, "Maps")
        usleep(750_000) // Let keyboard predictions settle before moving the insertion point.
        app.typeKey(.leftArrow, modifierFlags: [])
        shot("before")
        device.orientation = .landscapeLeft
        sleep(1)
        shot("rotated")
        app.typeText("9")
        XCTAssertEqual(find("add.name").value as? String, "Map9s")
        device.orientation = .portrait
        device.press(.home)
        sleep(1)
        app.activate()
        shot("resumed")
        XCTAssertEqual(find("add.name").value as? String, "Map9s")
    }

    func testNarrow() {
        launch("-alpha", "-narrow", "-sites")
        shot("small")
        hit("site.row.Atlas")
        shot("smallDetail")
        app.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.6))
            .press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: .init(dx: 0.5, dy: 0.4)))
        shot("smallScroll")
        XCTAssertTrue(find("detail.remove").isHittable)
    }

    func testFirstRead() {
        launch("-failed", "-sites", "-installed")
        hit("window.menu")
        shot("menu")
        app.coordinate(withNormalizedOffset: .init(dx: 0.12, dy: 0.84)).tap()
        let retry = app.buttons["Try Again"].firstMatch
        XCTAssertTrue(retry.waitForExistence(timeout: 3))
        retry.tap()
        XCTAssertTrue(wait("site.row.Atlas").isHittable)
        app.navigationBars.buttons.firstMatch.tap()
        hit("area.sites")
        XCTAssertTrue(wait("site.row.Atlas").isHittable)
        shot("retry")
    }

    func testStock() {
        launch()
        shot("stock")
        hit("area.log")
        shot("log")
        app.navigationBars.buttons.firstMatch.tap()
        hit("area.settings")
        shot("settings")
        app.navigationBars.buttons.firstMatch.tap()
        hit("area.sites")
        XCTAssertFalse(find("sites.add").exists)
        shot("unavailable")
    }
}
