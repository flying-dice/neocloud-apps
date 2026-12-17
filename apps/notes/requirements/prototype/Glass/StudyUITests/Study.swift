import XCTest

@MainActor final class Study: XCTestCase {
    let app = XCUIApplication()
    let device = XCUIDevice.shared
    var field: XCUIElement { phone ? app.textFields.firstMatch : app.searchFields.firstMatch }
    var body: XCUIElement { app.textViews.firstMatch }
    var draft: String { body.value as? String ?? "" }
    var phone: Bool { min(app.frame.width, app.frame.height) < 500 }

    func launch(_ args: String...) {
        continueAfterFailure = false
        device.orientation = .portrait
        app.launchArguments = args
        app.launch()
        usleep(550000)
    }

    func shot(_ name: String) {
        usleep(350000)
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.lifetime = .keepAlways
        a.name = "shot-" + name
        add(a)
        print(name, app.debugDescription)
    }

    func find(_ id: String) -> XCUIElement {
        app.descendants(matching: .any).matching(identifier: id).firstMatch
    }

    func hit(_ id: String) {
        let e = find(id)
        XCTAssertTrue(e.waitForExistence(timeout: 3), id)
        print("CONTROL", id, e.frame, e.isHittable)
        XCTAssertTrue(e.isHittable, id)
        e.tap()
    }

    func point(_ f: CGRect, y: CGFloat = 0) -> XCUICoordinate {
        app.coordinate(withNormalizedOffset: .zero).withOffset(.init(dx: f.midX, dy: f.midY + y))
    }

    func testRotate() {
        launch()
        shot("start")
        field.tap()
        app.typeText("studio")
        shot("filtered")
        point(find("compose").frame, y: 21).tap()
        shot("new")
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 2))
        app.typeText("Cable")
        app.typeKey(.leftArrow, modifierFlags: [])
        shot("typed")
        device.orientation = .landscapeLeft
        sleep(1)
        shot("landscape")
        let key = app.keyboards.firstMatch
        let control = phone ? app.navigationBars.buttons.firstMatch : find("note.pin")
        print("LANDSCAPE", key.frame, control.frame, control.isHittable)
        XCTAssertLessThanOrEqual(control.frame.maxY, key.frame.minY)
        app.typeText("9")
        XCTAssertEqual(draft, "Cabl9e")
        point(control.frame).tap()
        shot("direct")
        if phone { XCTAssertFalse(body.exists) }
        else { XCTAssertEqual(find("note.pin").label, "Unpin") }
        device.orientation = .portrait
    }

    func testShortcut() {
        for route in ["-editor", "-deleted", "-folders"] {
            launch(route)
            shot("origin" + route)
            app.typeKey("f", modifierFlags: [.command, .shift])
            sleep(1)
            shot("shortcut" + route)
            app.typeText("market")
            XCTAssertEqual(field.value as? String, "market")
            XCTAssertTrue(find("row.Saturday market").isHittable)
            shot("result" + route)
        }
    }

    func testRetry() {
        launch("-failed", "-slow")
        let text = draft
        shot("failed")
        let f = find("save.retry").frame
        hit("save.retry")
        for y in [-21, 21] { point(f, y: CGFloat(y)).tap() }
        sleep(2)
        point(f).tap()
        shot("retried")
        XCTAssertFalse(find("save.retry").exists)
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        XCTAssertEqual(draft, text)
        XCTAssertTrue(text.contains("projector"))
    }

    func testHomeDisarmsDeleteForever() {
        launch("-deleted")
        point(find("note.deleteForever").frame, y: 21).tap()
        shot("confirm")
        XCTAssertTrue(app.alerts.firstMatch.exists)
        device.press(.home)
        sleep(3)
        app.activate()
        shot("disarm")
        XCTAssertFalse(app.alerts.firstMatch.exists)
        point(find("note.recover").frame, y: -21).tap()
        shot("recovered")
        XCTAssertFalse(find("note.recover").exists)
    }

    func testJourney() throws {
        launch()
        try XCTSkipUnless(phone)
        let compose = find("compose")
        point(compose.frame, y: -21).tap()
        XCTAssertTrue(body.waitForExistence(timeout: 2))
        app.typeText("Postcard")
        app.typeKey(.leftArrow, modifierFlags: [])
        hit("BackButton")
        hit("BackButton")
        hit("folderRow.Home")
        hit("BackButton")
        hit("folderRow.Notes")
        hit("row.Postcard")
        shot("remount")
        XCTAssertEqual(draft, "Postcard")
        app.typeText("9")
        XCTAssertEqual(draft, "Postcar9d")
        body.typeText(XCUIKeyboardKey.delete.rawValue)
        usleep(400000)
        XCTAssertEqual(draft, "Postcard")
        point(find("note.pin").frame, y: -21).tap()
        point(find("note.move").frame, y: 21).tap()
        app.buttons["Work"].firstMatch.tap()
        shot("moved")
        XCTAssertEqual(find("note.folder").label, "Folder Work")
        hit("note.delete")
        shot("undo")
        hit("toast.undo")
        hit("BackButton")
        hit("folderRow.Work")
        hit("row.Postcard")
        XCTAssertEqual(find("note.pin").label, "Unpin")
        hit("note.delete")
        hit("BackButton")
        hit("folder.deleted")
        hit("row.Postcard")
        hit("note.recover")
        shot("restored")
        hit("BackButton")
        hit("folderRow.Work")
        XCTAssertTrue(find("row.Postcard").waitForExistence(timeout: 3))
    }

    func testTyping() {
        launch("-slow")
        hit("compose")
        app.typeText("\nCable")
        let original = draft
        shot("heading")
        body.typeKey("z", modifierFlags: .command)
        usleep(500000)
        if draft == original {
            print("Testing the visible Undo Typing command")
            find(phone ? "note.simulate" : "list.more").tap()
            app.buttons["Undo Typing"].firstMatch.tap()
        }
        XCTAssertNotEqual(draft, original)
        app.typeText("Signal")
        find(phone ? "note.simulate" : "list.more").tap()
        app.buttons["Agent Adds to Open Note"].firstMatch.tap()
        XCTAssertTrue(find("agent.review").exists)
        app.typeText("9")
        XCTAssertTrue(draft.hasSuffix("Signal9"))
        shot("continued")
    }

    func testAgent() {
        launch("-failed")
        let before = draft
        device.press(.home)
        sleep(4)
        app.activate()
        XCTAssertEqual(draft, before)
        find(phone ? "note.simulate" : "list.more").tap()
        app.buttons["Agent Adds to Open Note"].firstMatch.tap()
        shot("held")
        XCTAssertEqual(draft, before)
        hit("agent.review")
        shot("kept")
        hit("save.retry")
        sleep(1)
        XCTAssertEqual(draft, before)
    }
}
