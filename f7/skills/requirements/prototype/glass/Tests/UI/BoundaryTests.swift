import XCTest

/// Run on iPhone 17 (stack ↔ two) and iPad mini (two ↔ three).
final class BoundaryTests: XCTestCase {
    let app = XCUIApplication()
    var phone: Bool { UIDevice.current.userInterfaceIdiom == .phone }
    override func setUp() {
        continueAfterFailure = false
        if XCUIDevice.shared.orientation != .portrait { XCUIDevice.shared.orientation = .portrait }
    }

    override func tearDown() {
        if XCUIDevice.shared.orientation != .portrait { XCUIDevice.shared.orientation = .portrait }
    }

    func capture(_ name: String) {
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = (phone ? "phone-" : "mini-") + name
        picture.lifetime = .keepAlways
        add(picture)
    }

    func testSearchAcrossPanes() {
        app.launch()
        if phone { app.buttons["library.release"].tap() }
        let query = app.textFields["query"]
        capture("collection")
        query.tap()
        query.typeText("pub")
        XCUIDevice.shared.orientation = .landscapeLeft
        Thread.sleep(forTimeInterval: 0.9)
        capture("typing")
        app.typeText("lish")
        XCTAssertEqual(query.value as? String, "publish")
        XCTAssertTrue(app.buttons["skill.release-check"].exists)
        XCTAssertFalse(app.buttons["skill.release-notes"].exists)
        app.typeText("\n")
        XCTAssertTrue(app.keyboards.firstMatch.waitForNonExistence(timeout: 3))
        if XCUIDevice.shared.orientation != .portrait { XCUIDevice.shared.orientation = .portrait }
        Thread.sleep(forTimeInterval: 0.9)
        capture("dismissed")
        XCTAssertTrue(app.buttons["skill.release-check"].isHittable)
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        XCTAssertEqual(query.value as? String, "publish")
    }

    func testCollectionEdges() {
        app.launch()
        if phone { app.buttons["library.release"].tap() }
        let field = app.textFields["query"]
        for dy in [-21.0, 21.0] {
            field.tap()
            field.typeText("publish\n")
            for id in ["clearQuery", "addSkill"] {
                let b = app.buttons[id]
                print("Hit", id, b.frame, dy)
                b.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
                    .withOffset(CGVector(dx: 0, dy: dy)).tap()
                if id == "clearQuery" { XCTAssertTrue(app.buttons["skill.release-notes"].exists) }
                else { app.buttons["Cancel"].tap() }
            }
        }
    }

    func testRefusalAcrossPanes() {
        app.launchArguments = ["-reader"]
        app.launch()
        app.buttons["file.checks.md"].tap()
        app.buttons["edit"].tap()
        let text = app.textViews["editorText"]
        text.tap()
        text.typeText("verified")
        let draft = text.value as? String
        app.buttons["save"].tap()
        XCTAssertTrue(app.descendants(matching: .any)["saveBanner"].firstMatch.waitForExistence(timeout: 4))
        capture("refused")
        XCUIDevice.shared.orientation = .landscapeLeft
        Thread.sleep(forTimeInterval: 0.9)
        capture("refused-landscape")
        XCTAssertEqual(text.value as? String, draft)
        app.typeText("again")
        XCTAssertTrue((text.value as? String ?? "").contains("again"))
        if XCUIDevice.shared.orientation != .portrait { XCUIDevice.shared.orientation = .portrait }
        XCTAssertTrue((text.value as? String ?? "").contains("verified"))
        app.buttons["cancel"].tap()
        capture("discard")
        app.buttons["Keep Editing"].tap()
        XCTAssertTrue((text.value as? String ?? "").contains("verified"))
    }

    func testSegmentEdges() {
        app.launchArguments = ["-reader"]
        app.launch()
        let tabs = app.segmentedControls["readMode"].buttons
        for dy in [-21.0, 21.0] {
            for name in ["Source", "Preview"] {
                let button = tabs[name]
                print("Hit", name, button.frame, dy)
                button.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
                    .withOffset(CGVector(dx: 0, dy: dy)).tap()
                XCTAssertTrue(button.isSelected)
            }
        }
    }
}
